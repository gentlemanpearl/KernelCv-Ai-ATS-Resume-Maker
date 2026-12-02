import { executeWithCircuitBreaker } from '@/lib/resilience/circuit-breaker'

/**
 * WhatsApp Notification Service for KernelCV
 * Supports Twilio WhatsApp API, Gupshup, UltraMsg, or local dev simulation.
 */

export interface WhatsAppWelcomeParams {
  phone: string
  name?: string
}

export interface WhatsAppReceiptParams {
  phone: string
  name?: string
  amount: number
  paymentId: string
  invoiceNumber?: string
}

export interface WhatsAppResumeParams {
  phone: string
  name?: string
  downloadUrl?: string
}

/**
 * 1. Send Welcome Message on WhatsApp
 */
export async function sendWelcomeWhatsApp({ phone, name }: WhatsAppWelcomeParams) {
  const userName = name || 'there'
  const message = `Welcome to *KernelCV*, ${userName}! 🚀\n\nYour account is now ready. Build an ATS-optimized single-column resume that passes Fortune 500 screening in minutes.\n\n👉 *Get Started:* https://kernelcv.com/builder\n\nNeed help? Reply to this message anytime!`

  return await deliverWhatsApp({ to: phone, message })
}

/**
 * 2. Send Premium Subscription Update & Bill on WhatsApp
 */
export async function sendSubscriptionReceiptWhatsApp({
  phone,
  name,
  amount = 9,
  paymentId,
  invoiceNumber = `INV-${Date.now().toString().slice(-6)}`,
}: WhatsAppReceiptParams) {
  const userName = name || 'Member'
  const message = `👑 *KernelCV Pro Activated!*\n\nHi ${userName}, we received your payment of *₹${amount}* (Payment ID: ${paymentId}).\n\n📄 *Invoice #:* ${invoiceNumber}\n✨ *Status:* Paid in Full (Lifetime Access)\n\n*Your Unlocked Benefits:*\n• 7 Single-Column Fortune 500 ATS Templates\n• Color Psychology Engine & Typography\n• Direct MS Word (.docx), Vector PDF & JSON Exports\n• Unlimited ATS 90+ Score Audits\n\nThank you for choosing KernelCV! 🎯`

  return await deliverWhatsApp({ to: phone, message })
}

/**
 * 3. Send Resume PDF Download Alert on WhatsApp
 */
export async function sendResumeWhatsApp({ phone, name, downloadUrl }: WhatsAppResumeParams) {
  const userName = name || 'Candidate'
  const url = downloadUrl || 'https://kernelcv.com/builder'
  const message = `📄 *Your Resume is Ready!*, ${userName}.\n\nYour ATS-optimized resume has been generated and is ready for submission.\n\n📥 *Download Link:* ${url}\n\nGood luck with your job applications! 💼`

  return await deliverWhatsApp({ to: phone, message })
}

/**
 * Core WhatsApp Delivery:
 * Uses Twilio WhatsApp if credentials exist, otherwise logs in dev.
 */
async function deliverWhatsApp({ to, message }: { to: string; message: string }) {
  const cleanPhone = to.replace(/[^\d+]/g, '')
  const formattedPhone = cleanPhone.startsWith('+') ? cleanPhone : `+91${cleanPhone}`

  const twilioSid = process.env.TWILIO_ACCOUNT_SID?.replace(/["']/g, '').trim()
  const twilioAuth = process.env.TWILIO_AUTH_TOKEN?.replace(/["']/g, '').trim()
  const fromWhatsApp = (process.env.TWILIO_WHATSAPP_NUMBER || '+14155238886').replace(/["']/g, '').trim()

  const hasRealTwilio =
    Boolean(twilioSid && twilioAuth) &&
    !twilioSid?.startsWith('your-') &&
    !twilioAuth?.startsWith('your-')

  if (hasRealTwilio && twilioSid && twilioAuth) {
    return executeWithCircuitBreaker<{
      success: boolean
      sid?: string
      error?: string
      provider: string
    }>(
      'twilio',
      async () => {
        const url = `https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`
        const auth = Buffer.from(`${twilioSid}:${twilioAuth}`).toString('base64')

        const body = new URLSearchParams()
        body.append('From', `whatsapp:${fromWhatsApp}`)
        body.append('To', `whatsapp:${formattedPhone}`)
        body.append('Body', message)

        const response = await fetch(url, {
          method: 'POST',
          headers: {
            Authorization: `Basic ${auth}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: body.toString(),
          signal: AbortSignal.timeout(5000),
        })

        const data = await response.json().catch(() => ({}))

        if (response.ok) {
          return { success: true, sid: data.sid, provider: 'twilio-whatsapp' }
        }

        // Fallback: If Twilio WhatsApp channel is not activated, deliver directly via SMS
        const twilioSmsFrom = process.env.TWILIO_PHONE_NUMBER?.replace(/["']/g, '').trim()
        if (twilioSmsFrom) {
          const smsBody = new URLSearchParams()
          smsBody.append('From', twilioSmsFrom)
          smsBody.append('To', formattedPhone)
          smsBody.append('Body', message.replace(/\*/g, ''))

          const smsRes = await fetch(url, {
            method: 'POST',
            headers: {
              Authorization: `Basic ${auth}`,
              'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: smsBody.toString(),
            signal: AbortSignal.timeout(5000),
          })

          const smsData = await smsRes.json().catch(() => ({}))
          if (smsRes.ok) {
            return { success: true, sid: smsData.sid, provider: 'twilio-sms-fallback' }
          }
        }

        throw new Error(data.message || `Twilio HTTP ${response.status}`)
      },
      {
        timeoutMs: 6000,
        failureThreshold: 4,
        cooldownMs: 30000,
        fallback: (err: any) => {
          console.error('Twilio WhatsApp delivery failed:', err?.message)
          return { success: false, error: err?.message || 'Twilio unavailable', provider: 'twilio' }
        },
      }
    )
  }

  // Development Fallback: Log to server stdout
  console.log(`\n========================================`)
  console.log(`[WHATSAPP NOTIFICATION TO: ${formattedPhone}]`)
  console.log(message)
  console.log(`Status: SIMULATED (To send real WhatsApp messages, set TWILIO_ACCOUNT_SID & TWILIO_AUTH_TOKEN in .env)`)
  console.log(`========================================\n`)

  return { success: true, simulated: true, provider: 'dev-simulator' }
}

