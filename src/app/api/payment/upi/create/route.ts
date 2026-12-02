import { NextResponse } from 'next/server'
import { z } from 'zod'
import { getSafeServerSession } from '@/lib/auth'
import { checkRateLimit, getClientIp } from '@/lib/rate-limit'
import { parseAndValidate, safeEmailSchema, safePhoneSchema, safeNameSchema } from '@/lib/validation'
import {
  createUpiOrder,
  generateUpiQrCode,
  getMerchantPgConfig,
  getYoupiGatewayConfig,
  persistUpiOrderDistributed,
} from '@/lib/upi-gateway'

const upiCreateSchema = z
  .object({
    email: safeEmailSchema.optional().or(z.literal('')),
    phone: safePhoneSchema.optional().or(z.literal('')),
    name: safeNameSchema.optional(),
  })

/**
 * POST /api/payment/upi/create
 * Creates a ₹9.00 Pro Subscription UPI payment session targeting 9508887325@ybl (Mr PEARL KUMAR CHOUDHARY).
 * Bridges cleanly to YouPI-PG (localhost:6100) when reachable, and always returns an authentic scannable UPI QR.
 */
export async function POST(req: Request) {
  try {
    const clientIp = getClientIp(req)
    const rateCheck = checkRateLimit(`upi:create:${clientIp}`, 12, 60)
    if (!rateCheck.allowed) {
      return NextResponse.json(
        { error: `Too many payment sessions initiated. Please wait ${rateCheck.resetInSeconds}s.` },
        { status: 429, headers: { 'Retry-After': String(rateCheck.resetInSeconds) } }
      )
    }

    const parsed = await parseAndValidate(req, upiCreateSchema)
    if (!parsed.ok) {
      return parsed.response
    }

    const session = await getSafeServerSession()
    const email = parsed.data.email || session?.user?.email || undefined
    const phone = parsed.data.phone || (session?.user as any)?.phone || undefined
    const name = parsed.data.name || session?.user?.name || 'Professional'
    const userId = (session?.user as any)?.id || undefined

    if (!email && !phone) {
      return NextResponse.json(
        { error: 'Please provide an Email or WhatsApp Mobile Number so we can send your Pro receipt.' },
        { status: 400 }
      )
    }

    const pgCfg = getMerchantPgConfig()
    let gatewayMode: 'DIRECT_UPI' | 'YOUPI_PG' = 'DIRECT_UPI'
    let youpiCheckoutUrl: string | undefined
    let youpiPaymentId: string | undefined
    const orderIdCandidate = `ORD_${Date.now()}_${Math.random().toString(36).slice(2, 6).toUpperCase()}`

    // Optional Bridge: Attempt YouPI-PG server session creation if configured & reachable
    const youpiCfg = getYoupiGatewayConfig()
    if (youpiCfg) {
      try {
        const baseOrigin = (process.env.NEXTAUTH_URL || 'http://localhost:3000').replace(/\/+$/, '')
        const returnUrl = `${baseOrigin}/builder?youpi_order=${encodeURIComponent(orderIdCandidate)}`
        const basePayload = {
          orderId: orderIdCandidate,
          amount: pgCfg.amount.toFixed(2), // Locked strictly on server to 9.00 INR
          currency: 'INR',
          customer: phone ? { phoneNumber: phone, fullName: name } : undefined,
          metadata: { product: 'KernelCV_Pro_Lifetime', vpa: pgCfg.vpa, email: email || '' },
        }
        const youpiHeaders = {
          'Content-Type': 'application/json',
          'X-Merchant-Id': youpiCfg.merchantId,
          'X-Merchant-Key': youpiCfg.merchantKey,
          'Idempotency-Key': orderIdCandidate,
        }

        let youpiRes = await fetch(`${youpiCfg.apiUrl}/api/v1/payments`, {
          method: 'POST',
          headers: youpiHeaders,
          body: JSON.stringify({ ...basePayload, returnUrl }),
          signal: AbortSignal.timeout(2500),
        })

        // YouPI-PG rejects returnUrl with 400 when YOUPI_ALLOWED_RETURN_ORIGINS omits localhost/domain; retry without returnUrl
        if (youpiRes.status === 400) {
          const errText = await youpiRes.text().catch(() => '')
          if (errText.toLowerCase().includes('returnurl') || errText.toLowerCase().includes('allowlist')) {
            youpiRes = await fetch(`${youpiCfg.apiUrl}/api/v1/payments`, {
              method: 'POST',
              headers: youpiHeaders,
              body: JSON.stringify(basePayload),
              signal: AbortSignal.timeout(2500),
            })
          }
        }

        if (youpiRes.ok) {
          const yp = await youpiRes.json()
          if (yp?.checkoutUrl || yp?.paymentId) {
            gatewayMode = 'YOUPI_PG'
            youpiCheckoutUrl = yp.checkoutUrl
            youpiPaymentId = yp.paymentId
          }
        } else {
          console.warn(`[YouPI-PG create skipped HTTP ${youpiRes.status}] falling back to Direct UPI`)
        }
      } catch {
        // YouPI-PG unreachable or queue slot busy -> seamlessly proceed with Built-In Direct UPI PG (9508887325@ybl)
      }
    }

    const order = createUpiOrder({
      email,
      phone,
      name,
      userId,
      gatewayMode,
      externalOrderId: orderIdCandidate,
      youpiPaymentId,
      youpiCheckoutUrl,
    })

    await persistUpiOrderDistributed(order)

    const qr = generateUpiQrCode(order.upiUri)

    return NextResponse.json({
      success: true,
      orderId: order.orderId,
      paymentId: order.paymentId,
      gatewayMode: order.gatewayMode,
      vpa: order.vpa,
      payeeName: order.payeeName,
      amount: order.amount,
      amountPaise: order.amountPaise,
      currency: order.currency,
      status: order.status,
      upiUri: order.upiUri,
      qrSvgDataUrl: qr.dataUrl,
      youpiCheckoutUrl: order.youpiCheckoutUrl,
      expiresAt: order.expiresAt,
    })
  } catch (err: any) {
    console.error('UPI create order error:', err?.message)
    return NextResponse.json(
      { error: 'Unable to initialize UPI payment session.' },
      { status: 500 }
    )
  }
}
