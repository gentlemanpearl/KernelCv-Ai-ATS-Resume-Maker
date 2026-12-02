import crypto from 'crypto'
import { NextRequest, NextResponse } from 'next/server'
import { aiService } from '@/lib/ai-service'
import { checkDistributedRateLimit, getClientIp } from '@/lib/rate-limit'
import { aiTailorSchema, parseAndValidate } from '@/lib/validation'
import { recordSecurityEvent } from '@/lib/security-engine'
import { getOrSetWithSWR } from '@/lib/resilience/cache'
import { shouldShedNonCriticalAi } from '@/lib/resilience/load-shedding'
import { recordHttpRequest } from '@/lib/resilience/metrics'

export async function POST(request: NextRequest) {
  const startedAt = performance.now()
  try {
    const clientIp = getClientIp(request)
    const rateCheck = await checkDistributedRateLimit(`ai:tailor:${clientIp}`, 10, 60)
    if (!rateCheck.allowed) {
      recordHttpRequest('/api/ai/tailor', 429, performance.now() - startedAt)
      return NextResponse.json(
        { error: 'AI tailoring rate limit exceeded. Please wait a moment.' },
        { status: 429, headers: { 'Retry-After': String(rateCheck.resetInSeconds) } }
      )
    }

    if (shouldShedNonCriticalAi()) {
      recordHttpRequest('/api/ai/tailor', 503, performance.now() - startedAt)
      return NextResponse.json(
        { error: 'High traffic mode active. Please retry JD tailoring in 15 seconds.' },
        { status: 503, headers: { 'Retry-After': '15' } }
      )
    }

    const parsed = await parseAndValidate(request, aiTailorSchema, {
      checkInjectionOnFields: ['jobDescription'],
    })
    if (!parsed.ok) {
      if (parsed.response.status === 400) {
        recordSecurityEvent('PROMPT_INJECTION_BLOCKED', { ip: clientIp, detail: 'ai/tailor' })
      }
      recordHttpRequest('/api/ai/tailor', parsed.response.status, performance.now() - startedAt)
      return parsed.response
    }

    const { resume, jobDescription } = parsed.data
    const digest = crypto
      .createHash('sha256')
      .update(`${JSON.stringify(resume)}|${jobDescription}`)
      .digest('hex')
      .slice(0, 24)

    const { data: suggestions, cached } = await getOrSetWithSWR(
      `ai:tailor:${digest}`,
      () => aiService.tailorResume(resume as any, jobDescription),
      { ttlSeconds: 300, staleSeconds: 900 }
    )

    recordHttpRequest('/api/ai/tailor', 200, performance.now() - startedAt)
    return NextResponse.json({
      suggestions,
      provider: aiService.getProvider(),
      cached,
    })
  } catch (error) {
    console.error('Error tailoring resume:', error)
    recordHttpRequest('/api/ai/tailor', 500, performance.now() - startedAt)
    const message = error instanceof Error ? error.message : 'Failed to tailor resume'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
