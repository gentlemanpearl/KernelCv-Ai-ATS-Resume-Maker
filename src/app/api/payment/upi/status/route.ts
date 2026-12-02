import { NextResponse } from 'next/server'
import { checkRateLimit, getClientIp } from '@/lib/rate-limit'
import { getUpiOrderAsync, syncYoupiOrderStatus } from '@/lib/upi-gateway'
import { isGmailListenerConfigured, pollGmailBankAlerts } from '@/lib/gmail-bank-listener'

/**
 * GET /api/payment/upi/status?orderId=...
 * Server-truth payment verification check (frontend polls this; never trusts client events).
 * Automatically syncs with YouPI-PG authoritative payment status and throttled Gmail IMAP alerts.
 */
export async function GET(req: Request) {
  const clientIp = getClientIp(req)
  const rateCheck = checkRateLimit(`upi:status:${clientIp}`, 60, 60)
  if (!rateCheck.allowed) {
    return NextResponse.json(
      { error: 'Polling too fast. Please wait a moment.' },
      { status: 429, headers: { 'Retry-After': String(rateCheck.resetInSeconds) } }
    )
  }

  const { searchParams } = new URL(req.url)
  const orderId = searchParams.get('orderId')?.trim()

  if (!orderId || !/^[\w-]{5,80}$/.test(orderId)) {
    return NextResponse.json({ error: 'Valid orderId is required' }, { status: 400 })
  }

  let order = await getUpiOrderAsync(orderId)
  if (!order) {
    return NextResponse.json({ error: 'Order not found' }, { status: 404 })
  }

  // Authoritative pull-sync with YouPI-PG server when session runs through YouPI-PG (webhook fallback for localhost/NAT)
  if (
    order.gatewayMode === 'YOUPI_PG' &&
    (order.status === 'ACTIVE' || order.status === 'PROCESSING' || order.status === 'MANUAL_REVIEW')
  ) {
    order = await syncYoupiOrderStatus(order)
  }

  // Trigger built-in Gmail IMAP listener automatically while payment awaits confirmation
  if ((order.status === 'ACTIVE' || order.status === 'PROCESSING') && isGmailListenerConfigured()) {
    await pollGmailBankAlerts().catch(() => null)
    order = (await getUpiOrderAsync(orderId)) || order
  }

  return NextResponse.json({
    success: true,
    orderId: order.orderId,
    gatewayMode: order.gatewayMode,
    status: order.status,
    paid: order.status === 'PAID',
    amount: order.amount,
    vpa: order.vpa,
    payeeName: order.payeeName,
    utr: order.utr,
    invoiceNumber: order.invoiceNumber,
    verificationSource: order.verificationSource,
    settlementState: order.settlementState,
    verificationLevel: order.verificationLevel,
    failureReason: order.failureReason,
    youpiCheckoutUrl: order.youpiCheckoutUrl,
    gmailListenerConfigured: isGmailListenerConfigured(),
    expiresAt: order.expiresAt,
    paidAt: order.paidAt,
  })
}
