import { NextResponse } from 'next/server'
import { z } from 'zod'
import { timingSafeCompare } from '@/lib/password-security'
import { parseAndValidate } from '@/lib/validation'
import { listRecentUpiOrders, fulfillPaidOrder, getUpiOrderAsync } from '@/lib/upi-gateway'
import { getGmailListenerStatus, pollGmailBankAlerts } from '@/lib/gmail-bank-listener'

const adminActionSchema = z.union([
  z.object({
    action: z.literal('poll_gmail'),
  }),
  z.object({
    action: z.literal('approve').optional(),
    orderId: z.string().trim().min(5).max(80).regex(/^[\w-]+$/),
    utr: z.string().trim().regex(/^\d{12}$/).optional(),
  }),
])

function isAuthorizedPaymentAdmin(req: Request): boolean {
  const adminSecret = process.env.PAYMENT_ADMIN_SECRET?.trim()
  if (!adminSecret) return false
  const provided = (req.headers.get('x-payment-admin-secret') || '').trim()
  if (!provided) return false
  return timingSafeCompare(provided, adminSecret)
}

/**
 * GET /api/payment/upi/verify-admin
 * Lists pending/paid UPI orders + Gmail Bank-Alert listener health for merchant reconciliation.
 */
export async function GET(req: Request) {
  if (!isAuthorizedPaymentAdmin(req)) {
    return NextResponse.json({ error: 'Unauthorized: Valid X-Payment-Admin-Secret header required' }, { status: 401 })
  }

  return NextResponse.json({
    success: true,
    orders: listRecentUpiOrders(50),
    gmailStatus: getGmailListenerStatus(),
  })
}

/**
 * POST /api/payment/upi/verify-admin
 * Supports:
 *  - { action: 'poll_gmail' } to trigger an immediate bank-email inbox scan
 *  - { orderId, utr? } to manually verify a ₹9 UPI transfer received at 9508887325@ybl
 */
export async function POST(req: Request) {
  if (!isAuthorizedPaymentAdmin(req)) {
    return NextResponse.json({ error: 'Unauthorized: Valid X-Payment-Admin-Secret header required' }, { status: 401 })
  }

  const parsed = await parseAndValidate(req, adminActionSchema)
  if (!parsed.ok) {
    return parsed.response
  }

  if ('action' in parsed.data && parsed.data.action === 'poll_gmail') {
    const pollResult = await pollGmailBankAlerts({ force: true })
    return NextResponse.json({
      success: pollResult.ok,
      pollResult,
      gmailStatus: getGmailListenerStatus(),
      orders: listRecentUpiOrders(50),
    })
  }

  const { orderId, utr } = parsed.data as { orderId: string; utr?: string }
  const existing = await getUpiOrderAsync(orderId)
  if (!existing) {
    return NextResponse.json({ error: 'Order not found' }, { status: 404 })
  }

  const updated = await fulfillPaidOrder(orderId, {
    utr: utr || existing.utr,
    source: 'MERCHANT_ADMIN_VERIFIED',
  })

  if (!updated) {
    return NextResponse.json(
      { error: 'Unable to verify order (UTR may already be claimed by another order)' },
      { status: 409 }
    )
  }

  return NextResponse.json({
    success: true,
    message: 'Payment manually verified and KernelCV Pro granted.',
    order: updated,
  })
}
