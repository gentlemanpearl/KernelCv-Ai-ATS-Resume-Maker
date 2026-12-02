import { executeWithCircuitBreaker } from '@/lib/resilience/circuit-breaker'

/**
 * Email Notification Service for KernelCV
 * Supports Resend, Nodemailer (SMTP), or local dev simulation.
 */

export interface WelcomeEmailParams {
  email: string
  name?: string
}

export interface SubscriptionReceiptParams {
  email: string
  name?: string
  amount: number
  currency?: string
  paymentId: string
  invoiceNumber?: string
  date?: string
}

export interface SendResumePdfParams {
  email: string
  name?: string
  pdfBase64?: string
  filename?: string
}

/**
 * 1. Send Welcome Onboarding Email
 */
export async function sendWelcomeEmail({ email, name }: WelcomeEmailParams) {
  const userName = name || email.split('@')[0] || 'Professional'
  const subject = `Welcome to KernelCV, ${userName}! 🚀 Your Journey Starts Here`

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f8fafc; margin: 0; padding: 24px; color: #0f172a; }
          .container { max-width: 580px; margin: 0 auto; background: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; overflow: hidden; }
          .header { background: linear-gradient(135deg, #1e3a8a, #2563eb); padding: 32px 24px; text-align: center; color: #ffffff; }
          .content { padding: 32px 24px; line-height: 1.6; font-size: 14px; }
          .btn { display: inline-block; background-color: #2563eb; color: #ffffff !important; padding: 12px 28px; border-radius: 10px; font-weight: bold; text-decoration: none; margin: 20px 0; }
          .step-card { background: #f1f5f9; padding: 12px 16px; border-radius: 8px; margin-bottom: 10px; font-size: 13px; }
          .footer { padding: 20px 24px; background: #f8fafc; border-top: 1px solid #e2e8f0; text-align: center; font-size: 12px; color: #64748b; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1 style="margin:0; font-size: 24px; font-weight: 800;">Welcome to KernelCV!</h1>
            <p style="margin: 8px 0 0 0; opacity: 0.9; font-size: 14px;">Your ATS Core Resume Engine</p>
          </div>
          <div class="content">
            <p>Hi <strong>${userName}</strong>,</p>
            <p>Welcome aboard! You have just taken the fastest route to landing interviews at top companies. KernelCV is engineered specifically to beat Applicant Tracking Systems (ATS) and catch recruiter attention.</p>
            
            <div style="margin: 24px 0;">
              <h3 style="font-size: 14px; font-weight: 700; color: #1e293b; margin-bottom: 12px;">3 Steps to Your Perfect Resume:</h3>
              <div class="step-card"><strong>1. Fill your profile:</strong> Enter your experience or let our AI generate bullet points for you.</div>
              <div class="step-card"><strong>2. Choose an ATS template:</strong> Pick from single-column formats guaranteed to parse 100%.</div>
              <div class="step-card"><strong>3. Download & Apply:</strong> Export in MS Word (.docx), Vector PDF, or JSON backup.</div>
            </div>

            <div style="text-align: center;">
              <a href="https://kernelcv.com/builder" class="btn">Build My Resume Now &rarr;</a>
            </div>

            <p style="font-size: 12px; color: #64748b; margin-top: 20px;">
              Need help? Reply directly to this email anytime and our team will assist you.
            </p>
          </div>
          <div class="footer">
            &copy; ${new Date().getFullYear()} KernelCV Platform Inc. · Privacy First · 100% Secure
          </div>
        </div>
      </body>
    </html>
  `

  return await deliverEmail({ to: email, subject, html })
}

/**
 * 2. Send Subscription Receipt / Bill Invoice
 */
export async function sendSubscriptionReceiptEmail({
  email,
  name,
  amount = 9,
  currency = 'INR',
  paymentId,
  invoiceNumber = `INV-${Date.now().toString().slice(-6)}`,
  date = new Date().toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' }),
}: SubscriptionReceiptParams) {
  const userName = name || email.split('@')[0] || 'Valued Member'
  const subject = `👑 Receipt & Tax Invoice for KernelCV Pro (₹${amount}) [${invoiceNumber}]`

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f8fafc; margin: 0; padding: 24px; color: #0f172a; }
          .container { max-width: 580px; margin: 0 auto; background: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; overflow: hidden; }
          .header { background: #0f172a; padding: 32px 24px; text-align: center; color: #ffffff; border-bottom: 3px solid #f59e0b; }
          .content { padding: 32px 24px; line-height: 1.6; font-size: 14px; }
          .invoice-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 18px; margin: 20px 0; }
          .table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 13px; }
          .table th { text-align: left; padding: 8px 0; border-bottom: 2px solid #cbd5e1; color: #475569; }
          .table td { padding: 10px 0; border-bottom: 1px solid #e2e8f0; }
          .badge { background: #dcfce7; color: #166534; font-weight: bold; padding: 4px 10px; border-radius: 20px; font-size: 11px; }
          .footer { padding: 20px 24px; background: #f8fafc; border-top: 1px solid #e2e8f0; text-align: center; font-size: 12px; color: #64748b; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <span style="font-size: 32px;">👑</span>
            <h1 style="margin: 8px 0 0 0; font-size: 22px; font-weight: 800; color: #f59e0b;">Payment Successful!</h1>
            <p style="margin: 4px 0 0 0; opacity: 0.8; font-size: 13px;">KernelCV Pro Lifetime License Activated</p>
          </div>
          <div class="content">
            <p>Dear <strong>${userName}</strong>,</p>
            <p>Thank you for your purchase! Your payment of <strong>₹${amount} ${currency}</strong> has been confirmed. Your account now has unrestricted lifetime access to all Pro features with no recurring charges.</p>

            <div class="invoice-box">
              <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
                <span style="font-weight: bold; color: #334155;">Invoice: #${invoiceNumber}</span>
                <span class="badge">PAID IN FULL</span>
              </div>
              <div style="font-size: 12px; color: #64748b;">
                Date: ${date} &bull; Payment ID: <code style="background:#e2e8f0; padding: 2px 4px; border-radius:4px;">${paymentId}</code>
              </div>

              <table class="table">
                <thead>
                  <tr>
                    <th>Item Description</th>
                    <th style="text-align: right;">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>
                      <strong>KernelCV Pro Lifetime Membership</strong><br/>
                      <span style="font-size: 11px; color: #64748b;">&bull; 7 Pro Single-Column ATS Templates<br/>&bull; Color Psychology Engine & Custom Fonts<br/>&bull; MS Word (.docx), Vector PDF & JSON Exports<br/>&bull; 90+ Score Checker</span>
                    </td>
                    <td style="text-align: right; font-weight: bold; vertical-align: top;">₹${amount}</td>
                  </tr>
                  <tr>
                    <td style="font-weight: bold; border-top: 2px solid #0f172a;">Total Paid</td>
                    <td style="text-align: right; font-weight: 900; font-size: 16px; color: #2563eb; border-top: 2px solid #0f172a;">₹${amount}.00</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <p style="font-size: 12px; color: #64748b;">
              This email serves as your official tax invoice and proof of purchase. You can access your upgraded features immediately by visiting your builder studio.
            </p>
          </div>
          <div class="footer">
            &copy; ${new Date().getFullYear()} KernelCV Platform Inc. · Payment Gateway: UPI / Cards
          </div>
        </div>
      </body>
    </html>
  `

  return await deliverEmail({ to: email, subject, html })
}

/**
 * 3. Send Completed Resume PDF as Attachment
 */
export async function sendResumePdfEmail({
  email,
  name,
  pdfBase64,
  filename = 'My_Professional_Resume.pdf',
}: SendResumePdfParams) {
  const userName = name || email.split('@')[0] || 'Candidate'
  const subject = `📄 Your Completed Resume is Ready [${filename}]`

  const html = `
    <!DOCTYPE html>
    <html>
      <body style="font-family: -apple-system, BlinkMacSystemFont, sans-serif; background: #f8fafc; padding: 24px; color: #0f172a;">
        <div style="max-width: 560px; margin: 0 auto; background: white; border-radius: 16px; border: 1px solid #e2e8f0; padding: 32px;">
          <h2 style="color: #2563eb; margin-top: 0;">Your Resume is Ready to Send!</h2>
          <p>Hi <strong>${userName}</strong>,</p>
          <p>Please find attached your newly formatted, ATS-optimized resume: <strong>${filename}</strong>.</p>
          <p>This resume was built adhering to single-column Fortune 500 parsing rules, ensuring your applications pass recruiter screener software with high marks.</p>
          <div style="background: #f1f5f9; padding: 16px; border-radius: 12px; margin: 20px 0; font-size: 13px;">
            <strong>Pro Tip:</strong> When submitting to job portals, always upload the attached PDF or Word .docx format without renaming the extension.
          </div>
          <p style="font-size: 12px; color: #64748b;">Best of luck with your interviews!<br/>The KernelCV Team</p>
        </div>
      </body>
    </html>
  `

  return await deliverEmail({
    to: email,
    subject,
    html,
    attachments: pdfBase64
      ? [{ filename, content: pdfBase64, encoding: 'base64' }]
      : undefined,
  })
}

/**
 * Core Delivery Adapter:
 * Uses Resend if RESEND_API_KEY is configured,
 * otherwise logs the notification cleanly in development.
 */
async function deliverEmail({
  to,
  subject,
  html,
  attachments,
}: {
  to: string
  subject: string
  html: string
  attachments?: any[]
}) {
  const resendApiKey = process.env.RESEND_API_KEY

  if (resendApiKey && !resendApiKey.startsWith('re_your_')) {
    return executeWithCircuitBreaker<{
      success: boolean
      id?: string
      error?: string
      provider: string
    }>(
      'resend',
      async () => {
        const response = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${resendApiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: process.env.EMAIL_FROM || 'KernelCV <notifications@kernelcv.dev>',
            to: [to],
            subject,
            html,
            attachments,
          }),
          signal: AbortSignal.timeout(5000),
        })

        const data = await response.json().catch(() => ({}))
        if (!response.ok) {
          throw new Error(`Resend HTTP ${response.status}`)
        }
        return { success: true, id: data.id, provider: 'resend' }
      },
      {
        timeoutMs: 5500,
        failureThreshold: 4,
        cooldownMs: 30000,
        fallback: (err: any) => {
          console.error('Resend delivery degraded/tripped:', err?.message)
          return { success: false, error: err?.message || 'Resend unavailable', provider: 'resend' }
        },
      }
    )
  }

  // Development Fallback: Log to server stdout
  console.log(`\n========================================`)
  console.log(`[EMAIL NOTIFICATION TO: ${to}]`)
  console.log(`Subject: ${subject}`)
  console.log(`Attachments: ${attachments ? attachments.length : 0}`)
  console.log(`Status: SIMULATED (To send real emails, set RESEND_API_KEY in .env)`)
  console.log(`========================================\n`)

  return { success: true, simulated: true, provider: 'dev-simulator' }
}

