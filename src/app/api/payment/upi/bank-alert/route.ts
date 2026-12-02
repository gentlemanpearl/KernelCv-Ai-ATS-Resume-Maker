import crypto from 'crypto'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { checkRateLimit, getClientIp } from '@/lib/rate-limit'
import { timingSafeCompare } from '@/lib/password-security'
import { ingestBankAlert } from '@/lib/upi-gateway'
import { recordSecurityEvent } from '@/lib/security-engine'

const bankAlertSchema = z
  .object({
    alertText: z.string().trim().min(10).max(16384).optional(),
    text: z.string().trim().min(10).max(16384).optional(),
    message: z.string().trim().min(10).max(16384).optional(),
    body: z.string().trim().min(10).max(16384).optional(),
    sms: z.string().trim().min(10).max(16384).optional(),
    channel: z.enum(['SMS', 'EMAIL']).default('SMS'),
    sender: z.string().trim().max(254).optional(),
    from: z.string().trim().max(254).optional(),
    orderId: z.string().trim().max(80).regex(/^[\w-]+$/).optional(),
  })
  .refine(
    (d) => Boolean(d.alertText || d.text || d.message || d.body || d.sms),
    { message: 'alertText (or text / message / body / sms) is required.' }
  )

/**
 * POST /api/payment/upi/bank-alert
 * Receives bank SMS / email credit alerts.
 * Supports either:
 *   1) X-Bank-Observer-Signature: sha256=<hex_hmac_of_raw_body>
 *   2) X-Bank-Observer-Token: <BANK_OBSERVER_SECRET> (or Authorization: Bearer <BANK_OBSERVER_SECRET>)
 *      for standard Android SMS Forwarder / MacroDroid webhooks.
 */
export async function POST(req: Request) {
  try {
    const clientIp = getClientIp(req)
    const rateCheck = checkRateLimit(`upi:bank-alert:${clientIp}`, 30, 60)
    if (!rateCheck.allowed) {
      return NextResponse.json(
        { error: 'Rate limit exceeded' },
        { status: 429, headers: { 'Retry-After': String(rateCheck.resetInSeconds) } }
      )
    }

    // 1. Read exact raw bytes before JSON parsing for HMAC integrity verification
    const rawBody = await req.text()
    if (!rawBody || Buffer.byteLength(rawBody, 'utf8') > 32768) {
      return NextResponse.json({ error: 'Invalid alert payload size' }, { status: 400 })
    }

    const observerSecret = process.env.BANK_OBSERVER_SECRET?.trim()
    if (!observerSecret) {
      return NextResponse.json({ error: 'Bank observer secret not configured' }, { status: 500 })
    }

    const providedSig = (req.headers.get('x-bank-observer-signature') || '').trim()
    const expectedSig =
      'sha256=' + crypto.createHmac('sha256', observerSecret).update(rawBody, 'utf8').digest('hex')

    const tokenHeader = (req.headers.get('x-bank-observer-token') || '').trim()
    const authHeader = (req.headers.get('authorization') || '').trim()
    const bearerToken = authHeader.toLowerCase().startsWith('bearer ') ? authHeader.slice(7).trim() : ''

    const sigValid = Boolean(providedSig && timingSafeCompare(providedSig, expectedSig))
    const tokenValid = Boolean(
      (tokenHeader && timingSafeCompare(tokenHeader, observerSecret)) ||
      (bearerToken && timingSafeCompare(bearerToken, observerSecret))
    )

    if (!sigValid && !tokenValid) {
      recordSecurityEvent('PAYMENT_SIGNATURE_FAILED', {
        ip: clientIp,
        detail: 'Invalid X-Bank-Observer-Signature or X-Bank-Observer-Token on /api/payment/upi/bank-alert',
      })
      return NextResponse.json({ error: 'Unauthorized: Invalid observer signature or token' }, { status: 401 })
    }

    let jsonBody: unknown
    try {
      jsonBody = JSON.parse(rawBody)
    } catch {
      return NextResponse.json({ error: 'Malformed JSON body' }, { status: 400 })
    }

    const parsed = bankAlertSchema.safeParse(jsonBody)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid bank alert schema' },
        { status: 400 }
      )
    }

    const combinedAlertText =
      parsed.data.alertText ||
      parsed.data.message ||
      parsed.data.text ||
      parsed.data.body ||
      parsed.data.sms ||
      ''
    const resolvedSender = parsed.data.sender || parsed.data.from

    const result = await ingestBankAlert({
      alertText: combinedAlertText,
      channel: parsed.data.channel,
      sender: resolvedSender,
      explicitOrderId: parsed.data.orderId,
    })

    return NextResponse.json(
      {
        success: result.ok,
        matched: result.matched,
        reason: result.reason,
        observationId: result.observationId,
        orderId: result.order?.orderId,
        status: result.order?.status,
        invoiceNumber: result.order?.invoiceNumber,
      },
      { status: result.ok ? 200 : 400 }
    )
  } catch (err: any) {
    console.error('Bank alert webhook error:', err?.message)
    return NextResponse.json({ error: 'Failed to process bank alert' }, { status: 500 })
  }
}
