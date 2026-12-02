import crypto from 'crypto'
import { NextResponse } from 'next/server'
import { checkRateLimit, getClientIp } from '@/lib/rate-limit'
import { timingSafeCompare } from '@/lib/password-security'
import {
  PRO_PRICE_PAISE,
  getYoupiGatewayConfig,
  isDeliveryProcessedAsync,
  markDeliveryProcessedAsync,
  getUpiOrderAsync,
  isUtrAlreadyUsedAsync,
  fulfillPaidOrder,
  markOrderOutcome,
} from '@/lib/upi-gateway'
import { recordSecurityEvent } from '@/lib/security-engine'

const WEBHOOK_TIMESTAMP_TOLERANCE_MS = 2 * 60 * 60 * 1000 // 2 hours per YouPI-PG webhook retry contract

function parseWebhookTimestampMs(raw: string | undefined | null): number | null {
  if (!raw) return null
  const trimmed = String(raw).trim()
  if (!trimmed) return null
  if (/^\d{10,16}$/.test(trimmed)) {
    const n = Number(trimmed)
    return n < 1e12 ? n * 1000 : n
  }
  const parsed = Date.parse(trimmed)
  return Number.isFinite(parsed) ? parsed : null
}

/**
 * POST /api/payment/youpi-webhook
 * Implements YouPI-PG v2 official webhook verification & state mapping:
 *  1. Read raw body before parsing JSON
 *  2. Verify HMAC-SHA256 X-Gateway-Signature & V2 timestamped signature + 2h freshness window
 *  3. Check deliveryId replay idempotency (local + distributed Redis cache)
 *  4. Validate order existence, exact paise (900 = ₹9.00), and global UTR uniqueness
 *  5. Fulfill OBSERVED_SUCCESS (unless YOUPI_REQUIRE_RECONCILED=true), RECONCILED, and UPI SUCCESS
 *  6. Handle MANUAL_REVIEW, FAILED, EXPIRED, CANCELLED outcomes cleanly without granting Pro
 */
export async function POST(req: Request) {
  try {
    const clientIp = getClientIp(req)
    const rateCheck = checkRateLimit(`youpi:webhook:${clientIp}`, 60, 60)
    if (!rateCheck.allowed) {
      return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 })
    }

    // 1. Read exact raw bytes before parsing
    const rawBody = await req.text()
    if (!rawBody || Buffer.byteLength(rawBody, 'utf8') > 65536) {
      return NextResponse.json({ error: 'Invalid webhook payload' }, { status: 400 })
    }

    // 2. Cryptographic HMAC Signature + Timestamp Check
    const webhookSecret = process.env.YOUPI_WEBHOOK_SECRET?.trim()
    if (!webhookSecret) {
      return NextResponse.json({ error: 'Webhook secret not configured' }, { status: 500 })
    }

    const sig = (req.headers.get('x-gateway-signature') || '').trim()
    const expectedSig =
      'sha256=' + crypto.createHmac('sha256', webhookSecret).update(rawBody, 'utf8').digest('hex')

    const sigV2 = (req.headers.get('x-gateway-signature-v2') || '').trim()
    const tsHeader = (req.headers.get('x-gateway-timestamp') || '').trim()
    const expectedV2 = tsHeader
      ? 'sha256=' + crypto.createHmac('sha256', webhookSecret).update(`${tsHeader}.${rawBody}`, 'utf8').digest('hex')
      : ''

    // Enforce timestamp freshness whenever X-Gateway-Timestamp header is supplied
    let headerTsMs: number | null = null
    if (tsHeader) {
      headerTsMs = parseWebhookTimestampMs(tsHeader)
      if (headerTsMs === null || Math.abs(Date.now() - headerTsMs) > WEBHOOK_TIMESTAMP_TOLERANCE_MS) {
        recordSecurityEvent('PAYMENT_SIGNATURE_FAILED', {
          ip: clientIp,
          detail: 'Expired or invalid X-Gateway-Timestamp on /api/payment/youpi-webhook',
        })
        return NextResponse.json({ error: 'Webhook timestamp expired or invalid' }, { status: 401 })
      }
    }

    const v1Valid = Boolean(sig && timingSafeCompare(sig, expectedSig))
    const v2Valid = Boolean(sigV2 && expectedV2 && timingSafeCompare(sigV2, expectedV2))

    if ((sigV2 && !v2Valid) || (!v1Valid && !v2Valid)) {
      recordSecurityEvent('PAYMENT_SIGNATURE_FAILED', {
        ip: clientIp,
        detail: 'Invalid X-Gateway-Signature on /api/payment/youpi-webhook',
      })
      return NextResponse.json({ error: 'Invalid signature' }, { status: 401 })
    }

    let event: any
    try {
      event = JSON.parse(rawBody)
    } catch {
      return NextResponse.json({ error: 'Malformed JSON body' }, { status: 400 })
    }

    if (event.timestamp !== undefined && event.timestamp !== null) {
      const bodyTsMs = parseWebhookTimestampMs(String(event.timestamp))
      if (bodyTsMs === null || Math.abs(Date.now() - bodyTsMs) > WEBHOOK_TIMESTAMP_TOLERANCE_MS) {
        recordSecurityEvent('PAYMENT_SIGNATURE_FAILED', {
          ip: clientIp,
          detail: 'Expired payload timestamp on /api/payment/youpi-webhook',
        })
        return NextResponse.json({ error: 'Webhook payload timestamp expired or invalid' }, { status: 401 })
      }
      if (headerTsMs !== null && Math.abs(headerTsMs - bodyTsMs) > 60_000) {
        recordSecurityEvent('PAYMENT_SIGNATURE_FAILED', {
          ip: clientIp,
          detail: 'Mismatched X-Gateway-Timestamp header vs payload timestamp',
        })
        return NextResponse.json({ error: 'Timestamp header mismatch' }, { status: 401 })
      }
    }

    const headerDeliveryId = (req.headers.get('x-gateway-delivery-id') || '').trim()
    const bodyDeliveryId = event.deliveryId ? String(event.deliveryId).trim() : ''
    if (headerDeliveryId && bodyDeliveryId && headerDeliveryId !== bodyDeliveryId) {
      return NextResponse.json({ error: 'Delivery ID header mismatch' }, { status: 400 })
    }

    const headerEvent = (req.headers.get('x-gateway-event') || '').trim().toUpperCase()
    const bodyEvent = event.event ? String(event.event).trim().toUpperCase() : ''
    if (headerEvent && bodyEvent && headerEvent !== bodyEvent) {
      return NextResponse.json({ error: 'Event header mismatch' }, { status: 400 })
    }

    const deliveryId = headerDeliveryId || bodyDeliveryId
    const eventName = headerEvent || bodyEvent
    const orderId = String(event.orderId || '').trim()
    const utr = String(event.utr || '').trim()
    const settlementState = event.settlementState ? String(event.settlementState).trim().toUpperCase() : undefined
    const verificationLevel = event.verificationLevel ? String(event.verificationLevel).trim() : undefined

    // 3. Idempotency check on deliveryId
    if (deliveryId && (await isDeliveryProcessedAsync(deliveryId))) {
      return NextResponse.json({ ok: true, deduplicated: true })
    }

    const youpiCfg = getYoupiGatewayConfig()
    const requireReconciled = youpiCfg?.requireReconciled ?? process.env.YOUPI_REQUIRE_RECONCILED === 'true'

    // Handle held / terminal negative YouPI-PG events explicitly
    if (orderId && eventName === 'MANUAL_REVIEW') {
      await markOrderOutcome(orderId, 'MANUAL_REVIEW', {
        failureReason: event.reason || event.failureReason || 'Payment flagged for manual merchant review by YouPI-PG.',
        utr: utr || undefined,
        settlementState,
        verificationLevel,
        deliveryId: deliveryId || undefined,
      })
      return NextResponse.json({ received: true, status: 'MANUAL_REVIEW', orderId })
    }

    if (orderId && (eventName === 'FAILED' || eventName === 'EXPIRED' || eventName === 'CANCELLED')) {
      await markOrderOutcome(orderId, eventName as 'FAILED' | 'EXPIRED' | 'CANCELLED', {
        failureReason: event.reason || event.failureReason || `Payment ${eventName.toLowerCase()} via YouPI-PG.`,
        utr: utr || undefined,
        settlementState,
        verificationLevel,
        deliveryId: deliveryId || undefined,
      })
      return NextResponse.json({ received: true, status: eventName, orderId })
    }

    // YouPI-PG v2 emits OBSERVED_SUCCESS (UPI observer), RECONCILED (CSV bank statement), and SUCCESS (UPI/counter)
    const isPaidOutcome =
      eventName === 'OBSERVED_SUCCESS' ||
      eventName === 'RECONCILED' ||
      eventName === 'SUCCESS'

    if (isPaidOutcome && orderId) {
      // 4. Find order across local/Redis/DB store and verify unpaid status
      const order = await getUpiOrderAsync(orderId)
      if (!order) {
        if (deliveryId) await markDeliveryProcessedAsync(deliveryId)
        return NextResponse.json({ ok: true, ignored: 'ORDER_NOT_FOUND' })
      }
      if (order.status === 'PAID') {
        if (deliveryId) await markDeliveryProcessedAsync(deliveryId)
        return NextResponse.json({ ok: true, deduplicated: true })
      }

      // Reject cash/COD spoof if method explicitly non-UPI
      if (eventName === 'SUCCESS' && event.method) {
        const cleanMethod = String(event.method).trim().toUpperCase()
        if (cleanMethod && !cleanMethod.includes('UPI') && cleanMethod !== 'YOUPI_PG') {
          await markOrderOutcome(orderId, 'MANUAL_REVIEW', {
            failureReason: `Unexpected payment method (${cleanMethod}) on ₹9 UPI order.`,
            deliveryId: deliveryId || undefined,
          })
          return NextResponse.json({ ok: true, flagged: 'UNEXPECTED_METHOD' })
        }
      }

      // 5. Verify exact amount in paise (900 paise = ₹9.00)
      const receivedPaise = Number(event.amountPaise ?? Math.round(Number(event.amount || 0) * 100))
      if (!Number.isFinite(receivedPaise) || receivedPaise !== PRO_PRICE_PAISE || receivedPaise !== order.amountPaise) {
        recordSecurityEvent('PAYMENT_SIGNATURE_FAILED', {
          ip: clientIp,
          detail: `Webhook amount mismatch on ${orderId}: got ${receivedPaise} paise`,
        })
        await markOrderOutcome(orderId, 'MANUAL_REVIEW', {
          failureReason: `Amount mismatch: expected ${order.amountPaise} paise, got ${receivedPaise} paise.`,
          deliveryId: deliveryId || undefined,
        })
        return NextResponse.json({ ok: true, flagged: 'AMOUNT_MISMATCH' })
      }

      // 6. Verify UTR has never been used on another order
      if (utr && (await isUtrAlreadyUsedAsync(utr, orderId))) {
        recordSecurityEvent('PAYMENT_SIGNATURE_FAILED', {
          ip: clientIp,
          detail: `Duplicate UTR ${utr} rejected on webhook for ${orderId}`,
        })
        if (deliveryId) await markDeliveryProcessedAsync(deliveryId)
        return NextResponse.json({ ok: true, flagged: 'DUPLICATE_UTR' })
      }

      // Enforce strict bank-statement reconciliation if YOUPI_REQUIRE_RECONCILED=true
      if (eventName === 'OBSERVED_SUCCESS' && requireReconciled && settlementState !== 'RECONCILED') {
        await markOrderOutcome(orderId, 'PROCESSING', {
          utr: utr || undefined,
          settlementState: settlementState || 'NOT_RECONCILED',
          verificationLevel,
          deliveryId: deliveryId || undefined,
        })
        return NextResponse.json({
          received: true,
          status: 'PROCESSING',
          awaitingReconciliation: true,
          orderId,
        })
      }

      await fulfillPaidOrder(orderId, {
        utr: utr || undefined,
        paymentId: event.paymentId ? String(event.paymentId) : undefined,
        source: 'YOUPI_WEBHOOK',
        deliveryId: deliveryId || undefined,
        settlementState,
        verificationLevel,
      })

      return NextResponse.json({ received: true, fulfilled: true, orderId })
    }

    if (deliveryId) {
      await markDeliveryProcessedAsync(deliveryId)
    }

    return NextResponse.json({ received: true, event: eventName })
  } catch (err: any) {
    console.error('YouPI webhook processing error:', err?.message)
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 })
  }
}
