import { NextResponse } from 'next/server'
import { sendSubscriptionReceiptEmail } from '@/lib/notifications/email'
import { sendSubscriptionReceiptWhatsApp } from '@/lib/notifications/whatsapp'
import { checkDistributedRateLimit, getClientIp } from '@/lib/rate-limit'
import { paymentConfirmSchema, parseAndValidate } from '@/lib/validation'
import { enqueueJob } from '@/lib/resilience/queue'
import { ensureBackgroundJobHandlersRegistered } from '@/lib/resilience/jobs'
import { recordHttpRequest } from '@/lib/resilience/metrics'

export async function POST(req: Request) {
  const startedAt = performance.now()
  try {
    ensureBackgroundJobHandlersRegistered()

    const clientIp = getClientIp(req)
    const rateCheck = await checkDistributedRateLimit(`notify:payment:${clientIp}`, 5, 60)
    if (!rateCheck.allowed) {
      recordHttpRequest('/api/notifications/payment-success', 429, performance.now() - startedAt)
      return NextResponse.json(
        { error: 'Rate limit exceeded. Please wait a moment.' },
        { status: 429, headers: { 'Retry-After': String(rateCheck.resetInSeconds) } }
      )
    }

    const parsed = await parseAndValidate(req, paymentConfirmSchema)
    if (!parsed.ok) {
      recordHttpRequest('/api/notifications/payment-success', parsed.response.status, performance.now() - startedAt)
      return parsed.response
    }

    const { email, phone, name, paymentId, currency } = parsed.data
    const safePaymentId = (paymentId || `pay_${Date.now()}`).replace(/[^\w-]/g, '')
    const invoiceNumber = `INV-${Date.now().toString().slice(-6)}`
    const verifiedAmount = 9

    const { searchParams } = new URL(req.url)
    const isAsyncMode =
      searchParams.get('async') === 'true' ||
      req.headers.get('x-async-queue') === 'true' ||
      process.env.FORCE_ASYNC_NOTIFICATIONS === 'true'

    if (isAsyncMode) {
      const queued = await enqueueJob('payment_receipt', {
        email,
        phone,
        name,
        amount: verifiedAmount,
        currency,
        paymentId: safePaymentId,
        invoiceNumber,
      })
      recordHttpRequest('/api/notifications/payment-success', 202, performance.now() - startedAt)
      return NextResponse.json(
        {
          success: true,
          queued: true,
          jobId: queued.jobId,
          transport: queued.transport,
          invoiceNumber,
          paymentId: safePaymentId,
          message: 'Payment receipt queued for background delivery',
        },
        { status: 202 }
      )
    }

    const tasks: Promise<unknown>[] = []
    if (email) {
      tasks.push(
        sendSubscriptionReceiptEmail({
          email,
          name,
          amount: verifiedAmount,
          currency,
          paymentId: safePaymentId,
          invoiceNumber,
        })
      )
    }

    if (phone) {
      tasks.push(
        sendSubscriptionReceiptWhatsApp({
          phone,
          name,
          amount: verifiedAmount,
          paymentId: safePaymentId,
          invoiceNumber,
        })
      )
    }

    const results = await Promise.allSettled(tasks)
    recordHttpRequest('/api/notifications/payment-success', 200, performance.now() - startedAt)

    return NextResponse.json({
      success: true,
      message: 'Subscription receipt and billing notifications dispatched successfully',
      invoiceNumber,
      paymentId: safePaymentId,
      results,
    })
  } catch (err: any) {
    console.error('Payment receipt notification failed:', err?.message)
    recordHttpRequest('/api/notifications/payment-success', 500, performance.now() - startedAt)
    return NextResponse.json(
      { error: 'Failed to dispatch payment receipt notification' },
      { status: 500 }
    )
  }
}
