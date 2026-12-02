import { NextResponse } from 'next/server'
import { sendResumePdfEmail } from '@/lib/notifications/email'
import { sendResumeWhatsApp } from '@/lib/notifications/whatsapp'
import { checkDistributedRateLimit, getClientIp } from '@/lib/rate-limit'
import { sendResumeNotifySchema, parseAndValidate } from '@/lib/validation'
import { enqueueJob } from '@/lib/resilience/queue'
import { ensureBackgroundJobHandlersRegistered } from '@/lib/resilience/jobs'
import { recordHttpRequest } from '@/lib/resilience/metrics'

export async function POST(req: Request) {
  const startedAt = performance.now()
  try {
    ensureBackgroundJobHandlersRegistered()

    const clientIp = getClientIp(req)
    const rateCheck = await checkDistributedRateLimit(`notify:send-resume:${clientIp}`, 5, 60)
    if (!rateCheck.allowed) {
      recordHttpRequest('/api/notifications/send-resume', 429, performance.now() - startedAt)
      return NextResponse.json(
        { error: 'Rate limit exceeded. Please wait a moment.' },
        { status: 429, headers: { 'Retry-After': String(rateCheck.resetInSeconds) } }
      )
    }

    const parsed = await parseAndValidate(req, sendResumeNotifySchema, { maxBytes: 8_000_000 })
    if (!parsed.ok) {
      recordHttpRequest('/api/notifications/send-resume', parsed.response.status, performance.now() - startedAt)
      return parsed.response
    }

    const { email, phone, name, pdfBase64, filename } = parsed.data
    const { searchParams } = new URL(req.url)
    const isAsyncMode =
      searchParams.get('async') === 'true' ||
      req.headers.get('x-async-queue') === 'true' ||
      process.env.FORCE_ASYNC_NOTIFICATIONS === 'true'

    if (isAsyncMode) {
      const queued = await enqueueJob('send_resume', { email, phone, name, pdfBase64, filename })
      recordHttpRequest('/api/notifications/send-resume', 202, performance.now() - startedAt)
      return NextResponse.json(
        {
          success: true,
          queued: true,
          jobId: queued.jobId,
          transport: queued.transport,
          message: 'Resume delivery queued asynchronously',
        },
        { status: 202 }
      )
    }

    const tasks: Promise<unknown>[] = []
    if (email) {
      tasks.push(
        sendResumePdfEmail({
          email,
          name,
          pdfBase64,
          filename: filename || 'My_ATS_Resume.pdf',
        })
      )
    }

    if (phone) {
      tasks.push(
        sendResumeWhatsApp({
          phone,
          name,
          downloadUrl: 'https://kernelcv.com/builder',
        })
      )
    }

    const results = await Promise.allSettled(tasks)
    recordHttpRequest('/api/notifications/send-resume', 200, performance.now() - startedAt)

    return NextResponse.json({
      success: true,
      message: 'Resume delivered to email & whatsapp successfully',
      results,
    })
  } catch (err: any) {
    console.error('Resume dispatch failed:', err?.message)
    recordHttpRequest('/api/notifications/send-resume', 500, performance.now() - startedAt)
    return NextResponse.json(
      { error: 'Failed to deliver resume' },
      { status: 500 }
    )
  }
}
