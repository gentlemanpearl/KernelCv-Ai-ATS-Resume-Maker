import { ImapFlow } from 'imapflow'
import { simpleParser } from 'mailparser'
import {
  ingestBankAlert,
  isAuthorizedBankEmailSender,
  isEmailAlertProcessed,
  markEmailAlertProcessed,
} from './upi-gateway'

export interface GmailListenerStatus {
  configured: boolean
  userMasked: string | null
  host: string
  isPolling: boolean
  lastPollAt: string | null
  lastError: string | null
  lastCheckedCount: number
  lastMatchedCount: number
}

export interface GmailPollResult {
  ok: boolean
  skipped?: boolean
  reason?: string
  checked: number
  matched: number
  matchedOrderIds: string[]
  error?: string
}

const DEFAULT_COOLDOWN_MS = 6000
const DEFAULT_LOOKBACK_HOURS = 24
const MAX_EMAILS_PER_SCAN = 15

const globalState = globalThis as unknown as {
  __kernelCvGmailState?: {
    inFlight: Promise<GmailPollResult> | null
    lastAttemptMs: number
    lastPollAt: string | null
    lastError: string | null
    lastCheckedCount: number
    lastMatchedCount: number
  }
}

function getRuntimeState() {
  if (!globalState.__kernelCvGmailState) {
    globalState.__kernelCvGmailState = {
      inFlight: null,
      lastAttemptMs: 0,
      lastPollAt: null,
      lastError: null,
      lastCheckedCount: 0,
      lastMatchedCount: 0,
    }
  }
  return globalState.__kernelCvGmailState
}

function getGmailCredentials() {
  const user = (process.env.BANK_GMAIL_USER || '').trim()
  const pass = (process.env.BANK_GMAIL_APP_PASSWORD || '').replace(/\s+/g, '').trim()
  const host = (process.env.BANK_GMAIL_IMAP_HOST || 'imap.gmail.com').trim()
  const port = Number(process.env.BANK_GMAIL_IMAP_PORT || '993') || 993
  return { user, pass, host, port }
}

function maskEmail(email: string): string {
  const [local, domain] = email.split('@')
  if (!local || !domain) return '***'
  const visible = local.slice(0, Math.min(3, local.length))
  return `${visible}***@${domain}`
}

export function isGmailListenerConfigured(): boolean {
  const { user, pass } = getGmailCredentials()
  return Boolean(user && pass)
}

export function getGmailListenerStatus(): GmailListenerStatus {
  const { user, host } = getGmailCredentials()
  const state = getRuntimeState()
  return {
    configured: isGmailListenerConfigured(),
    userMasked: user ? maskEmail(user) : null,
    host,
    isPolling: Boolean(state.inFlight),
    lastPollAt: state.lastPollAt,
    lastError: state.lastError,
    lastCheckedCount: state.lastCheckedCount,
    lastMatchedCount: state.lastMatchedCount,
  }
}

/**
 * Convert HTML bank alert emails (HDFC InstaAlert, SBI, ICICI, PhonePe, Axis, etc.)
 * into clean plain text while preserving currency symbols, decimal amounts, and 12-digit UTRs.
 */
export function stripHtmlToBankText(html: string): string {
  if (!html) return ''
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<head[\s\S]*?<\/head>/gi, ' ')
    .replace(/<(?:br|\/p|\/div|\/tr|\/li|\/h\d)\b[^>]*>/gi, '\n')
    .replace(/<(?:td|th)\b[^>]*>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#8377;|&#x20b9;|&rupee;/gi, '₹')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n+/g, '\n')
    .trim()
}

async function runGmailImapScan(lookbackHours: number): Promise<GmailPollResult> {
  const { user, pass, host, port } = getGmailCredentials()
  const runtime = getRuntimeState()

  if (!user || !pass) {
    return {
      ok: false,
      skipped: true,
      reason: 'BANK_GMAIL_USER or BANK_GMAIL_APP_PASSWORD not configured.',
      checked: 0,
      matched: 0,
      matchedOrderIds: [],
    }
  }

  const client = new ImapFlow({
    host,
    port,
    secure: port === 993,
    auth: { user, pass },
    logger: false,
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 12000,
  })

  let checked = 0
  let matched = 0
  const matchedOrderIds: string[] = []

  try {
    await client.connect()
    const lock = await client.getMailboxLock('INBOX')

    try {
      const uidValidity = String(client.mailbox && typeof client.mailbox === 'object' ? client.mailbox.uidValidity : '0')
      const sinceDate = new Date(Date.now() - Math.max(1, lookbackHours) * 3600 * 1000)

      // Search both READ and UNSEEN emails since customer/merchant may have previewed the alert on their phone
      const searchResult = await client.search({ since: sinceDate }, { uid: true })
      const allUids = Array.isArray(searchResult) ? searchResult : []
      const recentUids = allUids.slice(-MAX_EMAILS_PER_SCAN).reverse()

      const pendingUids = recentUids.filter(
        (uid) => !isEmailAlertProcessed(`gmail:${user.toLowerCase()}:${uidValidity}:${uid}`)
      )

      if (pendingUids.length > 0) {
        for await (const msg of client.fetch(pendingUids, { uid: true, source: true }, { uid: true })) {
          const emailKey = `gmail:${user.toLowerCase()}:${uidValidity}:${msg.uid}`
          checked++

          try {
            if (!msg.source) {
              markEmailAlertProcessed(emailKey)
              continue
            }

            const parsed = await simpleParser(msg.source)
            const senderEmail = parsed.from?.value?.[0]?.address?.trim().toLowerCase() || ''

            if (!senderEmail || !isAuthorizedBankEmailSender(senderEmail)) {
              markEmailAlertProcessed(emailKey)
              continue
            }

            const htmlText = typeof parsed.html === 'string' ? stripHtmlToBankText(parsed.html) : ''
            const bodyText = [parsed.subject || '', parsed.text || '', htmlText].filter(Boolean).join('\n').trim()

            if (!/(credited|received|deposited|upi|utr|rrn|₹|rs\.?|inr)/i.test(bodyText)) {
              markEmailAlertProcessed(emailKey)
              continue
            }

            const result = await ingestBankAlert({
              alertText: bodyText,
              channel: 'EMAIL',
              sender: senderEmail,
            })

            markEmailAlertProcessed(emailKey)

            if (result.matched && result.order?.orderId) {
              matched++
              matchedOrderIds.push(result.order.orderId)
            }
          } catch (itemErr: any) {
            console.warn('[Gmail Bank Listener] Email parse warning:', itemErr?.message || itemErr)
            markEmailAlertProcessed(emailKey)
          }
        }
      }
    } finally {
      lock.release()
    }

    runtime.lastPollAt = new Date().toISOString()
    runtime.lastError = null
    runtime.lastCheckedCount = checked
    runtime.lastMatchedCount = matched

    return { ok: true, checked, matched, matchedOrderIds }
  } catch (err: any) {
    const errorMsg = err?.responseText || err?.message || 'Unable to connect to Gmail IMAP.'
    runtime.lastPollAt = new Date().toISOString()
    runtime.lastError = errorMsg
    runtime.lastCheckedCount = checked
    runtime.lastMatchedCount = matched
    console.warn('[Gmail Bank Listener] Poll error:', errorMsg)
    return {
      ok: false,
      checked,
      matched,
      matchedOrderIds,
      error: errorMsg,
    }
  } finally {
    await client.logout().catch(() => {})
  }
}

/**
 * Throttled single-flight Gmail inbox poll for bank/PhonePe credit alerts.
 * Called automatically when client polls `/api/payment/upi/status`, or forced from `/admin/payments`.
 */
export async function pollGmailBankAlerts(options?: {
  force?: boolean
  lookbackHours?: number
}): Promise<GmailPollResult> {
  if (!isGmailListenerConfigured()) {
    return {
      ok: false,
      skipped: true,
      reason: 'Gmail listener not configured (set BANK_GMAIL_USER & BANK_GMAIL_APP_PASSWORD in .env.local).',
      checked: 0,
      matched: 0,
      matchedOrderIds: [],
    }
  }

  const runtime = getRuntimeState()
  if (runtime.inFlight) {
    return runtime.inFlight
  }

  const now = Date.now()
  if (!options?.force && now - runtime.lastAttemptMs < DEFAULT_COOLDOWN_MS) {
    return {
      ok: true,
      skipped: true,
      reason: 'Within 6s poll cooldown.',
      checked: runtime.lastCheckedCount,
      matched: runtime.lastMatchedCount,
      matchedOrderIds: [],
    }
  }

  runtime.lastAttemptMs = now
  const lookbackHours = options?.lookbackHours ?? DEFAULT_LOOKBACK_HOURS
  const scanPromise = runGmailImapScan(lookbackHours).finally(() => {
    runtime.inFlight = null
  })
  runtime.inFlight = scanPromise
  return scanPromise
}
