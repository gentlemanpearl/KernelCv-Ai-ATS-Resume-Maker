import { NextResponse } from 'next/server'
import { sendWelcomeEmail } from '@/lib/notifications/email'
import { sendWelcomeWhatsApp } from '@/lib/notifications/whatsapp'
import { checkDistributedRateLimit, getClientIp } from '@/lib/rate-limit'
import { welcomeNotifySchema, parseAndValidate } from '@/lib/validation'
import { enqueueJob } from '@/lib/resilience/queue'
import { ensureBackgroundJobHandlersRegistered } from '@/lib/resilience/jobs'
import { recordHttpRequest } from '@/lib/resilience/metrics'

export async function POST(req: Request) {
  const startedAt = performance.now()
  try {
    ensureBackgroundJobHandlersRegistered()

    const clientIp = getClientIp(req)
    const rateCheck = await checkDistributedRateLimit(`notify:welcome:${clientIp}`, 5, 60)
    if (!rateCheck.allowed) {
      recordHttpRequest('/api/notifications/welcome', 429, performance.now() - startedAt)
      return NextResponse.json(
        { error: 'Rate limit exceeded. Please wait a moment.' },
        { status: 429, headers: { 'Retry-After': String(rateCheck.resetInSeconds) } }
      )
    }

    const parsed = await parseAndValidate(req, welcomeNotifySchema)
    if (!parsed.ok) {
      recordHttpRequest('/api/notifications/welcome', parsed.response.status, performance.now() - startedAt)
      return parsed.response
    }

    const { email, phone, name } = parsed.data
    const { searchParams } = new URL(req.url)
    const isAsyncMode =
      searchParams.get('async') === 'true' ||
      req.headers.get('x-async-queue') === 'true' ||
      process.env.FORCE_ASYNC_NOTIFICATIONS === 'true'

    if (isAsyncMode) {
      const queued = await enqueueJob('welcome_notification', { email, phone, name })
      recordHttpRequest('/api/notifications/welcome', 202, performance.now() - startedAt)
      return NextResponse.json(
        {
          success: true,
          queued: true,
          jobId: queued.jobId,
          transport: queued.transport,
          message: 'Welcome notification queued for background delivery',
        },
        { status: 202 }
      )
    }

    const tasks: Promise<unknown>[] = []
    if (email) tasks.push(sendWelcomeEmail({ email, name }))
    if (phone) tasks.push(sendWelcomeWhatsApp({ phone, name }))

    const results = await Promise.allSettled(tasks)
    recordHttpRequest('/api/notifications/welcome', 200, performance.now() - startedAt)

    return NextResponse.json({
      success: true,
      message: 'Welcome notifications dispatched successfully',
      results,
    })
  } catch (err: any) {
    console.error('Welcome notification failed:', err?.message)
    recordHttpRequest('/api/notifications/welcome', 500, performance.now() - startedAt)
    return NextResponse.json(
      { error: 'Failed to dispatch welcome notification' },
      { status: 500 }
    )
  }
}
