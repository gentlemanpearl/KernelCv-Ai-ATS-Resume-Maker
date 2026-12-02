import { NextRequest, NextResponse } from 'next/server'
import { aiService } from '@/lib/ai-service'
import { checkDistributedRateLimit, getClientIp } from '@/lib/rate-limit'
import { aiGenerateResumeSchema, parseAndValidate } from '@/lib/validation'
import { recordSecurityEvent } from '@/lib/security-engine'
import { shouldShedNonCriticalAi } from '@/lib/resilience/load-shedding'
import { recordHttpRequest } from '@/lib/resilience/metrics'

export async function POST(request: NextRequest) {
  const startedAt = performance.now()
  try {
    const clientIp = getClientIp(request)
    const rateCheck = await checkDistributedRateLimit(`ai:gen-resume:${clientIp}`, 10, 60)
    if (!rateCheck.allowed) {
      recordHttpRequest('/api/ai/generate-resume', 429, performance.now() - startedAt)
      return NextResponse.json(
        { error: 'AI generation rate limit exceeded. Please wait a moment.' },
        { status: 429, headers: { 'Retry-After': String(rateCheck.resetInSeconds) } }
      )
    }

    if (shouldShedNonCriticalAi()) {
      recordHttpRequest('/api/ai/generate-resume', 503, performance.now() - startedAt)
      return NextResponse.json(
        {
          error: 'High traffic protection active: full AI resume generation is temporarily paused while manual builder remains available.',
        },
        { status: 503, headers: { 'Retry-After': '20' } }
      )
    }

    const parsed = await parseAndValidate(request, aiGenerateResumeSchema, {
      checkInjectionOnFields: ['jobDescription'],
    })
    if (!parsed.ok) {
      if (parsed.response.status === 400) {
        recordSecurityEvent('PROMPT_INJECTION_BLOCKED', { ip: clientIp, detail: 'ai/generate-resume' })
      }
      recordHttpRequest('/api/ai/generate-resume', parsed.response.status, performance.now() - startedAt)
      return parsed.response
    }

    const { userData, jobDescription } = parsed.data
    const generatedResume = await aiService.generateATSResume(userData, jobDescription)

    recordHttpRequest('/api/ai/generate-resume', 200, performance.now() - startedAt)
    return NextResponse.json({
      success: true,
      resume: generatedResume,
      provider: aiService.getProvider(),
      message: 'ATS-optimized resume generated successfully',
    })
  } catch (error) {
    console.error('Error generating resume:', error)
    recordHttpRequest('/api/ai/generate-resume', 500, performance.now() - startedAt)
    const message = error instanceof Error ? error.message : 'Failed to generate resume'
    return NextResponse.json(
      { error: message, message },
      { status: 500 }
    )
  }
}
