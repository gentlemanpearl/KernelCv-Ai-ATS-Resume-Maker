import { NextRequest, NextResponse } from 'next/server'
import { aiService } from '@/lib/ai-service'
import { checkDistributedRateLimit, getClientIp } from '@/lib/rate-limit'
import { aiSummarySchema, parseAndValidate } from '@/lib/validation'
import { detectPromptInjection, recordSecurityEvent } from '@/lib/security-engine'
import { shouldShedNonCriticalAi } from '@/lib/resilience/load-shedding'
import { recordHttpRequest } from '@/lib/resilience/metrics'

export async function POST(request: NextRequest) {
  const startedAt = performance.now()
  try {
    const clientIp = getClientIp(request)
    const rateCheck = await checkDistributedRateLimit(`ai:summary:${clientIp}`, 15, 60)
    if (!rateCheck.allowed) {
      recordHttpRequest('/api/ai/summary', 429, performance.now() - startedAt)
      return NextResponse.json(
        { error: 'AI rate limit exceeded. Please wait a moment.' },
        { status: 429, headers: { 'Retry-After': String(rateCheck.resetInSeconds) } }
      )
    }

    const parsed = await parseAndValidate(request, aiSummarySchema, {
      checkInjectionOnFields: ['existingSummary'],
    })
    if (!parsed.ok) {
      if (parsed.response.status === 400) {
        recordSecurityEvent('PROMPT_INJECTION_BLOCKED', { ip: clientIp, detail: 'ai/summary' })
      }
      recordHttpRequest('/api/ai/summary', parsed.response.status, performance.now() - startedAt)
      return parsed.response
    }

    if (shouldShedNonCriticalAi()) {
      recordHttpRequest('/api/ai/summary', 503, performance.now() - startedAt)
      return NextResponse.json(
        { error: 'High traffic mode active. AI summary generation is temporarily throttled; please retry shortly.' },
        { status: 503, headers: { 'Retry-After': '15' } }
      )
    }

    const { personalInfo, experiences, existingSummary } = parsed.data
    if (existingSummary && detectPromptInjection(existingSummary).isSuspicious) {
      recordSecurityEvent('PROMPT_INJECTION_BLOCKED', { ip: clientIp, detail: 'ai/summary' })
      recordHttpRequest('/api/ai/summary', 400, performance.now() - startedAt)
      return NextResponse.json({ error: 'Unsafe prompt detected.' }, { status: 400 })
    }

    const summary = await aiService.generateSummary(
      personalInfo as any,
      experiences as any[],
      existingSummary
    )

    recordHttpRequest('/api/ai/summary', 200, performance.now() - startedAt)
    return NextResponse.json({
      summary,
      provider: aiService.getProvider(),
    })
  } catch (error) {
    console.error('Error generating summary:', error)
    recordHttpRequest('/api/ai/summary', 500, performance.now() - startedAt)
    const message = error instanceof Error ? error.message : 'Failed to generate summary'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
