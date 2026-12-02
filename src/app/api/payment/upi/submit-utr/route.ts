import { NextResponse } from 'next/server'
import { z } from 'zod'
import { checkRateLimit, getClientIp } from '@/lib/rate-limit'
import { parseAndValidate } from '@/lib/validation'
import { submitOrderUtr, getUpiOrderAsync } from '@/lib/upi-gateway'
import { isGmailListenerConfigured, pollGmailBankAlerts } from '@/lib/gmail-bank-listener'

const submitUtrSchema = z.object({
  orderId: z.string().trim().min(5).max(80).regex(/^[\w-]+$/),
  utr: z
    .string()
    .trim()
    .regex(/^\d{12}$/, 'Please enter the exact 12-digit UPI Transaction Reference (UTR) from PhonePe / GPay / Paytm.'),
})

/**
 * POST /api/payment/upi/submit-utr
 * Records customer's 12-digit UTR for reconciliation.
 * Security: Does NOT auto-approve Pro on browser input unless a matching Bank SMS/Email credit alert
 * (for exact 900 paise and same 12-digit UTR) has already arrived from the observer!
 */
export async function POST(req: Request) {
  try {
    const clientIp = getClientIp(req)
    const rateCheck = checkRateLimit(`upi:utr:${clientIp}`, 12, 60)
    if (!rateCheck.allowed) {
      return NextResponse.json(
        { error: `Too many UTR submissions. Please wait ${rateCheck.resetInSeconds}s.` },
        { status: 429, headers: { 'Retry-After': String(rateCheck.resetInSeconds) } }
      )
    }

    const parsed = await parseAndValidate(req, submitUtrSchema)
    if (!parsed.ok) {
      return parsed.response
    }

    const result = await submitOrderUtr(parsed.data.orderId, parsed.data.utr)
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.code })
    }

    // Trigger an immediate bank-email inbox check when Gmail IMAP is configured
    if (result.order && result.order.status !== 'PAID' && isGmailListenerConfigured()) {
      await pollGmailBankAlerts({ force: true }).catch(() => null)
      result.order = (await getUpiOrderAsync(result.order.orderId)) || result.order
    }

    return NextResponse.json({
      success: true,
      paid: result.order?.status === 'PAID',
      status: result.order?.status || 'PROCESSING',
      gatewayMode: result.order?.gatewayMode || 'DIRECT_UPI',
      gmailListenerConfigured: isGmailListenerConfigured(),
      orderId: result.order?.orderId,
      utr: result.order?.utr,
      invoiceNumber: result.order?.invoiceNumber,
      message:
        result.order?.status === 'PAID'
          ? 'Payment verified against bank credit alert! KernelCV Pro unlocked.'
          : isGmailListenerConfigured() || result.order?.gatewayMode === 'YOUPI_PG'
          ? 'UTR recorded! Checking bank alert confirmation every 4s...'
          : 'UTR recorded! Waiting for bank SMS observer or merchant verification (/admin/payments).',
    })
  } catch (err: any) {
    console.error('Submit UTR error:', err?.message)
    return NextResponse.json(
      { error: 'Failed to submit UPI UTR reference.' },
      { status: 500 }
    )
  }
}
