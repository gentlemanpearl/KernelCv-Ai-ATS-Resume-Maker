import crypto from 'crypto'
import { NextResponse } from 'next/server'
import { getSafeServerSession } from '@/lib/auth'
import {
  saveUser,
  recordPaymentToDb,
  toSafeUser,
  getUserByEmail,
  getPaymentByOrderId,
  getLatestPaidPaymentForUser,
} from '@/lib/db'
import { getUpiOrderAsync } from '@/lib/upi-gateway'
import { sendSubscriptionReceiptEmail } from '@/lib/notifications/email'
import { sendSubscriptionReceiptWhatsApp } from '@/lib/notifications/whatsapp'
import { checkRateLimit, getClientIp } from '@/lib/rate-limit'
import { paymentConfirmSchema, parseAndValidate } from '@/lib/validation'
import { timingSafeCompare } from '@/lib/password-security'
import { recordSecurityEvent } from '@/lib/security-engine'

const CHECKOUT_TTL_MS = 10 * 60 * 1000 // 10 minutes
const SERVER_PRO_PRICE_INR = 9

function getCheckoutHmacSecret(): string {
  return (
    process.env.RAZORPAY_KEY_SECRET ||
    process.env.NEXTAUTH_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    'kernelcv-local-checkout-hmac-secret'
  ).trim()
}

function signCheckoutIntent(timestamp: number, nonce: string): string {
  const hmac = crypto
    .createHmac('sha256', getCheckoutHmacSecret())
    .update(`kernelcv:checkout:${timestamp}:${nonce}:${SERVER_PRO_PRICE_INR}`)
    .digest('base64url')
  return `${timestamp}.${nonce}.${hmac}`
}

function verifyCheckoutToken(token: string | undefined): boolean {
  if (!token) return false
  const parts = token.split('.')
  if (parts.length !== 3) return false
  const [tsStr, nonce, providedMac] = parts
  const timestamp = Number(tsStr)
  if (!Number.isFinite(timestamp) || !nonce || !providedMac) return false

  // Prevent expired or future-dated replay tokens
  const age = Date.now() - timestamp
  if (age < 0 || age > CHECKOUT_TTL_MS) return false

  const expectedToken = signCheckoutIntent(timestamp, nonce)
  const expectedMac = expectedToken.split('.')[2]
  return timingSafeCompare(providedMac, expectedMac)
}

/**
 * GET /api/payment/confirm
 * Issues a short-lived cryptographic checkout intent token bound to server pricing (₹9 INR).
 */
export async function GET(req: Request) {
  const clientIp = getClientIp(req)
  const rateCheck = checkRateLimit(`payment:intent:${clientIp}`, 20, 60)
  if (!rateCheck.allowed) {
    return NextResponse.json(
      { error: 'Rate limit exceeded. Please wait a moment.' },
      { status: 429, headers: { 'Retry-After': String(rateCheck.resetInSeconds) } }
    )
  }

  const timestamp = Date.now()
  const nonce = crypto.randomBytes(16).toString('base64url')
  const checkoutToken = signCheckoutIntent(timestamp, nonce)

  return NextResponse.json({
    checkoutToken,
    amount: SERVER_PRO_PRICE_INR,
    currency: 'INR',
    expiresAt: timestamp + CHECKOUT_TTL_MS,
  })
}

/**
 * POST /api/payment/confirm
 * Payment Verification & Pro Activation Endpoint
 * 1. Validates payload via strict Zod schema & rate-limit
 * 2. Verifies cryptographic Razorpay signature OR server-signed checkout intent token
 * 3. Enforces session ownership when signed in (no cross-account hijacking)
 * 4. Upgrades User plan to 'pro' in Supabase/DB and dispatches Email & WhatsApp receipts
 */
export async function POST(req: Request) {
  try {
    const clientIp = getClientIp(req)
    const rateCheck = checkRateLimit(`payment:confirm:${clientIp}`, 10, 60)
    if (!rateCheck.allowed) {
      return NextResponse.json(
        { error: 'Rate limit exceeded. Please wait a moment.' },
        { status: 429, headers: { 'Retry-After': String(rateCheck.resetInSeconds) } }
      )
    }

    const parsed = await parseAndValidate(req, paymentConfirmSchema)
    if (!parsed.ok) {
      return parsed.response
    }

    const { paymentId, orderId, email, phone, name, currency, signature, checkoutToken } = parsed.data
    const session = await getSafeServerSession()

    // Strict Pricing Enforcement on Server (never trust client-altered price below ₹9)
    const verifiedAmount = SERVER_PRO_PRICE_INR

    const safePaymentId = (paymentId || `pay_${Date.now()}`).replace(/[^\w-]/g, '')
    const safeOrderId = (orderId || `ord_${Date.now()}`).replace(/[^\w-]/g, '')
    const invoiceNumber = `INV-${Date.now().toString().slice(-6)}`

    // Strict Payment Verification Guard
    const razorpaySecret = process.env.RAZORPAY_KEY_SECRET?.trim()
    if (razorpaySecret) {
      // Production gateway active: signature, orderId, and paymentId are STRICTLY mandatory
      if (!signature || !orderId || !paymentId) {
        recordSecurityEvent('PAYMENT_SIGNATURE_FAILED', {
          ip: clientIp,
          actor: email || phone,
          detail: 'Missing mandatory Razorpay cryptographic signature fields',
        })
        return NextResponse.json(
          { error: 'Missing mandatory payment signature verification parameters.' },
          { status: 400 }
        )
      }

      const expectedSignature = crypto
        .createHmac('sha256', razorpaySecret)
        .update(`${orderId}|${paymentId}`)
        .digest('hex')

      if (!timingSafeCompare(expectedSignature, signature)) {
        recordSecurityEvent('PAYMENT_SIGNATURE_FAILED', {
          ip: clientIp,
          actor: email || phone,
          detail: 'Razorpay HMAC signature mismatch',
        })
        return NextResponse.json(
          { error: 'Payment signature verification failed. Unauthorized transaction.' },
          { status: 403 }
        )
      }
    } else {
      // Non-Razorpay checkout flow: validate server-issued HMAC checkoutToken FIRST
      if (!verifyCheckoutToken(checkoutToken)) {
        recordSecurityEvent('PAYMENT_SIGNATURE_FAILED', {
          ip: clientIp,
          actor: email || phone,
          detail: 'Invalid or missing checkout verification token',
        })
        return NextResponse.json(
          { error: 'Invalid or expired payment verification token. Please initiate checkout from the app.' },
          { status: 403 }
        )
      }

      // Check for an explicit server-side verified payment proof before granting Pro
      const adminSecret = process.env.PAYMENT_ADMIN_SECRET?.trim()
      const providedAdminSecret = (req.headers.get('x-payment-admin-secret') || '').trim()
      const hasAdminOverride = Boolean(
        adminSecret && providedAdminSecret && timingSafeCompare(providedAdminSecret, adminSecret)
      )

      if (!hasAdminOverride) {
        const upiOrder = orderId ? await getUpiOrderAsync(orderId) : null
        const dbOrder = orderId ? await getPaymentByOrderId(orderId) : null

        const sessionEmail = session?.user?.email?.toLowerCase().trim()
        const orderEmail = upiOrder?.customerEmail?.toLowerCase().trim()
        if (sessionEmail && orderEmail && sessionEmail !== orderEmail) {
          recordSecurityEvent('IDOR_BLOCKED', {
            ip: clientIp,
            actor: sessionEmail,
            detail: `Attempted confirmation of order ${orderId} belonging to ${orderEmail}`,
          })
          return NextResponse.json(
            { error: 'Forbidden: Order belongs to a different account.' },
            { status: 403 }
          )
        }

        const lookupEmail = (
          email ||
          session?.user?.email ||
          (phone ? `${phone.replace(/[^\d+]/g, '')}@phone.kernelcv.local` : '')
        )
          .toLowerCase()
          .trim()
        const existingUser = lookupEmail ? await getUserByEmail(lookupEmail) : null
        const latestUserPayment = existingUser
          ? await getLatestPaidPaymentForUser(existingUser.id)
          : null

        const isVerifiedPaidOrder =
          upiOrder?.status === 'PAID' ||
          dbOrder?.status === 'SUCCESS' ||
          existingUser?.plan === 'pro' ||
          Boolean(latestUserPayment)

        if (!isVerifiedPaidOrder) {
          recordSecurityEvent('PAYMENT_SIGNATURE_FAILED', {
            ip: clientIp,
            actor: lookupEmail || clientIp,
            detail: `Blocked unverified /api/payment/confirm unlock attempt (orderId=${orderId || 'none'})`,
          })
          return NextResponse.json(
            {
              error:
                'Payment has not been verified yet. Please complete the ₹9 UPI transaction and await confirmation.',
              code: 'PAYMENT_NOT_VERIFIED',
            },
            { status: 402 }
          )
        }

        // Already fulfilled server-side via UPI / YouPI-PG / DB: return synced entitlement without duplicating records or receipts
        const resolvedUser =
          existingUser ||
          (lookupEmail
            ? await saveUser({
                email: lookupEmail,
                phone: phone || null,
                name: name || session?.user?.name || undefined,
                plan: 'pro',
              })
            : null)

        const safeResolvedUser = resolvedUser ? toSafeUser(resolvedUser) : null

        return NextResponse.json({
          success: true,
          message: 'Verified KernelCV Pro subscription active.',
          user: {
            id: safeResolvedUser?.id || upiOrder?.userId || 'pro_user',
            email: safeResolvedUser?.email || lookupEmail || upiOrder?.customerEmail || '',
            plan: 'pro',
          },
          payment: {
            paymentId: upiOrder?.paymentId || dbOrder?.paymentId || latestUserPayment?.paymentId || safePaymentId,
            orderId: upiOrder?.orderId || dbOrder?.orderId || latestUserPayment?.orderId || safeOrderId,
            amount: verifiedAmount,
            currency,
            invoiceNumber:
              upiOrder?.invoiceNumber || dbOrder?.invoiceNumber || latestUserPayment?.invoiceNumber || invoiceNumber,
            status: 'SUCCESS',
          },
        })
      }
    }

    const targetEmail = (
      email ||
      session?.user?.email ||
      `${(phone || '').replace(/[^\d+]/g, '')}@phone.kernelcv.local`
    )
      .toLowerCase()
      .trim()

    // 1. Upgrade User to Pro in Supabase / Local Storage
    const userRecord = await saveUser({
      email: targetEmail,
      phone: phone || null,
      name: name || session?.user?.name || undefined,
      plan: 'pro',
    })

    // 2. Persist Payment Record
    await recordPaymentToDb({
      userId: userRecord.id,
      orderId: safeOrderId,
      amount: verifiedAmount,
      currency,
      paymentId: safePaymentId,
      invoiceNumber,
      method: razorpaySecret ? 'RAZORPAY' : 'MERCHANT_ADMIN_VERIFIED',
      status: 'SUCCESS',
    })

    // 3. Dispatch Multi-Channel Notifications (Email & WhatsApp)
    const notificationPromises: Promise<unknown>[] = []

    if (email) {
      notificationPromises.push(
        sendSubscriptionReceiptEmail({
          email,
          name: name || userRecord.name,
          amount: verifiedAmount,
          currency,
          paymentId: safePaymentId,
          invoiceNumber,
        })
      )
    }

    if (phone) {
      notificationPromises.push(
        sendSubscriptionReceiptWhatsApp({
          phone,
          name: name || userRecord.name,
          amount: verifiedAmount,
          paymentId: safePaymentId,
          invoiceNumber,
        })
      )
    }

    await Promise.allSettled(notificationPromises)

    const safeUser = toSafeUser(userRecord)

    return NextResponse.json({
      success: true,
      message: 'Payment confirmed successfully. KernelCV Pro has been granted.',
      user: {
        id: safeUser.id,
        email: safeUser.email,
        plan: 'pro',
      },
      payment: {
        paymentId: safePaymentId,
        orderId: safeOrderId,
        amount: verifiedAmount,
        currency,
        invoiceNumber,
        status: 'SUCCESS',
      },
    })
  } catch (error: any) {
    console.error('Payment confirmation error:', error?.message)
    return NextResponse.json(
      { error: 'Failed to confirm payment and grant subscription access' },
      { status: 500 }
    )
  }
}
