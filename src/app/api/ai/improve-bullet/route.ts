import crypto from 'crypto'
import { NextRequest, NextResponse } from 'next/server'
import { aiService } from '@/lib/ai-service'
import { checkDistributedRateLimit, getClientIp } from '@/lib/rate-limit'
import { aiBulletSchema, parseAndValidate } from '@/lib/validation'
import { detectPromptInjection, recordSecurityEvent } from '@/lib/security-engine'
import { getOrSetWithSWR } from '@/lib/resilience/cache'
import { recordHttpRequest } from '@/lib/resilience/metrics'

export async function POST(request: NextRequest) {
  const startedAt = performance.now()
  try {
    const clientIp = getClientIp(request)
    const rateCheck = await checkDistributedRateLimit(`ai:bullet:${clientIp}`, 20, 60)
    if (!rateCheck.allowed) {
      recordHttpRequest('/api/ai/improve-bullet', 429, performance.now() - startedAt)
      return NextResponse.json(
        { error: 'AI request limit reached. Please wait a moment before sending more requests.' },
        { status: 429, headers: { 'Retry-After': String(rateCheck.resetInSeconds) } }
      )
    }

    const parsed = await parseAndValidate(request, aiBulletSchema, {
      checkInjectionOnFields: ['bulletPoint', 'context'],
    })
    if (!parsed.ok) {
      if (parsed.response.status === 400) {
        recordSecurityEvent('PROMPT_INJECTION_BLOCKED', { ip: clientIp, detail: 'ai/improve-bullet' })
      }
      recordHttpRequest('/api/ai/improve-bullet', parsed.response.status, performance.now() - startedAt)
      return parsed.response
    }

    const { bulletPoint, context, bulletStyle } = parsed.data
    if (detectPromptInjection(bulletPoint).isSuspicious) {
      recordSecurityEvent('PROMPT_INJECTION_BLOCKED', { ip: clientIp, detail: 'ai/improve-bullet' })
      recordHttpRequest('/api/ai/improve-bullet', 400, performance.now() - startedAt)
      return NextResponse.json({ error: 'Unsafe prompt detected.' }, { status: 400 })
    }

    const digest = crypto
      .createHash('sha256')
      .update(`${bulletPoint}|${context || ''}|${bulletStyle || 'dot'}`)
      .digest('hex')
      .slice(0, 24)

    const { data: improvedBullet, cached } = await getOrSetWithSWR(
      `ai:bullet:${digest}`,
      () => aiService.improveBulletPoint(bulletPoint, context || '', bulletStyle || 'dot'),
      { ttlSeconds: 300, staleSeconds: 900 }
    )

    recordHttpRequest('/api/ai/improve-bullet', 200, performance.now() - startedAt)
    return NextResponse.json({
      improvedBullet,
      provider: aiService.getProvider(),
      cached,
    })
  } catch (error) {
    console.error('Error improving bullet point:', error)
    recordHttpRequest('/api/ai/improve-bullet', 500, performance.now() - startedAt)
    const message = error instanceof Error ? error.message : 'Failed to improve bullet point'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
