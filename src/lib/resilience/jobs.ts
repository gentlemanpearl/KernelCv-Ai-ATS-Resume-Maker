/**
 * Background Job Definitions (Emails, WhatsApp Receipts, Resume Dispatch)
 */

import { registerJobHandler } from './queue'
import { sendWelcomeEmail, sendSubscriptionReceiptEmail, sendResumePdfEmail } from '@/lib/notifications/email'
import { sendWelcomeWhatsApp, sendSubscriptionReceiptWhatsApp, sendResumeWhatsApp } from '@/lib/notifications/whatsapp'

const globalForHandlers = globalThis as unknown as {
  __kernelCvJobsRegistered?: boolean
}

export function ensureBackgroundJobHandlersRegistered(): void {
  if (globalForHandlers.__kernelCvJobsRegistered) return
  globalForHandlers.__kernelCvJobsRegistered = true

  registerJobHandler('welcome_notification', async (payload: { email?: string; phone?: string; name?: string }) => {
    const tasks: Promise<unknown>[] = []
    if (payload.email) tasks.push(sendWelcomeEmail({ email: payload.email, name: payload.name }))
    if (payload.phone) tasks.push(sendWelcomeWhatsApp({ phone: payload.phone, name: payload.name }))
    await Promise.allSettled(tasks)
  })

  registerJobHandler(
    'payment_receipt',
    async (payload: {
      email?: string
      phone?: string
      name?: string
      amount: number
      currency?: string
      paymentId: string
      invoiceNumber: string
    }) => {
      const tasks: Promise<unknown>[] = []
      if (payload.email) {
        tasks.push(
          sendSubscriptionReceiptEmail({
            email: payload.email,
            name: payload.name,
            amount: payload.amount,
            currency: payload.currency,
            paymentId: payload.paymentId,
            invoiceNumber: payload.invoiceNumber,
          })
        )
      }
      if (payload.phone) {
        tasks.push(
          sendSubscriptionReceiptWhatsApp({
            phone: payload.phone,
            name: payload.name,
            amount: payload.amount,
            paymentId: payload.paymentId,
            invoiceNumber: payload.invoiceNumber,
          })
        )
      }
      await Promise.allSettled(tasks)
    }
  )

  registerJobHandler(
    'send_resume',
    async (payload: { email?: string; phone?: string; name?: string; pdfBase64?: string; filename?: string }) => {
      const tasks: Promise<unknown>[] = []
      if (payload.email) {
        tasks.push(
          sendResumePdfEmail({
            email: payload.email,
            name: payload.name,
            pdfBase64: payload.pdfBase64,
            filename: payload.filename || 'My_ATS_Resume.pdf',
          })
        )
      }
      if (payload.phone) {
        tasks.push(
          sendResumeWhatsApp({
            phone: payload.phone,
            name: payload.name,
            downloadUrl: 'https://kernelcv.com/builder',
          })
        )
      }
      await Promise.allSettled(tasks)
    }
  )
}
