'use client'

import React, { useState, useCallback } from 'react'
import { Navbar } from '@/components/Navbar'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card'
import { useToast } from '@/contexts/ToastContext'
import {
  ShieldCheck,
  KeyRound,
  CheckCircle2,
  Clock,
  RefreshCw,
  IndianRupee,
  AlertCircle,
  Copy,
  Mail,
} from 'lucide-react'

interface GmailListenerStatus {
  configured: boolean
  userMasked: string | null
  host: string
  isPolling: boolean
  lastPollAt: string | null
  lastError: string | null
  lastCheckedCount: number
  lastMatchedCount: number
}

interface AdminUpiOrder {
  orderId: string
  paymentId: string
  vpa: string
  payeeName: string
  amount: number
  status: 'ACTIVE' | 'PROCESSING' | 'PAID' | 'MANUAL_REVIEW' | 'FAILED' | 'EXPIRED' | 'CANCELLED'
  customerEmail?: string
  customerPhone?: string
  customerName?: string
  utr?: string
  invoiceNumber?: string
  verificationSource?: string
  createdAt: string
  paidAt?: string
}

export default function AdminPaymentsPage() {
  const { showSuccess, showError } = useToast()
  const [adminSecret, setAdminSecret] = useState('')
  const [isUnlocked, setIsUnlocked] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [isScanningGmail, setIsScanningGmail] = useState(false)
  const [approvingId, setApprovingId] = useState<string | null>(null)
  const [orders, setOrders] = useState<AdminUpiOrder[]>([])
  const [gmailStatus, setGmailStatus] = useState<GmailListenerStatus | null>(null)
  const [manualUtrOverrides, setManualUtrOverrides] = useState<Record<string, string>>({})

  const fetchOrders = useCallback(
    async (secretToUse?: string) => {
      const key = (secretToUse ?? adminSecret).trim()
      if (!key) {
        showError('Admin Secret Required', 'Enter PAYMENT_ADMIN_SECRET from your .env.local file.')
        return
      }
      setIsLoading(true)
      try {
        const res = await fetch('/api/payment/upi/verify-admin', {
          method: 'GET',
          headers: { 'X-Payment-Admin-Secret': key },
        })
        const data = await res.json().catch(() => ({}))
        if (!res.ok) {
          setIsUnlocked(false)
          showError('Unauthorized', data.error || 'Invalid X-Payment-Admin-Secret.')
          return
        }
        setOrders(Array.isArray(data.orders) ? data.orders : [])
        if (data.gmailStatus) setGmailStatus(data.gmailStatus)
        setIsUnlocked(true)
      } catch {
        showError('Network Error', 'Failed to reach verification endpoint.')
      } finally {
        setIsLoading(false)
      }
    },
    [adminSecret, showError]
  )

  const handleScanGmailNow = async () => {
    setIsScanningGmail(true)
    try {
      const res = await fetch('/api/payment/upi/verify-admin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Payment-Admin-Secret': adminSecret.trim(),
        },
        body: JSON.stringify({ action: 'poll_gmail' }),
      })
      const data = await res.json().catch(() => ({}))
      if (data.gmailStatus) setGmailStatus(data.gmailStatus)
      if (Array.isArray(data.orders)) setOrders(data.orders)

      if (!res.ok) {
        showError('Gmail Scan Error', data.error || 'Could not scan Gmail inbox.')
        return
      }
      const p = data.pollResult
      if (p?.skipped) {
        showError('Gmail Credentials Needed', p.reason || 'Add BANK_GMAIL_USER and BANK_GMAIL_APP_PASSWORD in .env.local.')
      } else if (p?.matched > 0) {
        showSuccess('Payment Auto-Confirmed via Gmail!', `Matched ${p.matched} order(s) and unlocked Pro.`)
      } else if (p?.error) {
        showError('Gmail Connection Failed', p.error)
      } else {
        showSuccess('Gmail Scanned Cleanly', `Checked ${p?.checked ?? 0} new email(s). No unmatched ₹9 bank alerts found yet.`)
      }
    } catch {
      showError('Network Error', 'Failed to trigger Gmail bank-alert scan.')
    } finally {
      setIsScanningGmail(false)
    }
  }

  const handleApproveOrder = async (order: AdminUpiOrder) => {
    const cleanUtr = (manualUtrOverrides[order.orderId] || order.utr || '').replace(/\D/g, '')
    setApprovingId(order.orderId)
    try {
      const res = await fetch('/api/payment/upi/verify-admin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Payment-Admin-Secret': adminSecret.trim(),
        },
        body: JSON.stringify({
          orderId: order.orderId,
          ...(cleanUtr.length === 12 ? { utr: cleanUtr } : {}),
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        showError('Verification Failed', data.error || 'Unable to confirm payment.')
        return
      }
      showSuccess(
        'Pro Plan Unlocked & Receipt Sent!',
        `${order.customerEmail || order.customerPhone || order.orderId} upgraded to Pro (${data.order?.invoiceNumber || 'Invoice issued'}).`
      )
      await fetchOrders()
    } catch {
      showError('Error', 'Could not verify order right now.')
    } finally {
      setApprovingId(null)
    }
  }

  const copyWebhookUrl = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/api/payment/upi/bank-alert`)
      showSuccess('Copied', 'Bank SMS / Email Webhook URL copied to clipboard.')
    } catch {
      showError('Copy Failed', 'Copy /api/payment/upi/bank-alert manually.')
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <Navbar showActions={false} />
      <main className="max-w-5xl mx-auto px-4 pt-24 pb-16 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-xs font-bold mb-2">
              <ShieldCheck className="w-4 h-4" />
              <span>Merchant UPI Reconciliation · 9508887325@ybl</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              PhonePe &amp; UPI Payment Verification
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Verify incoming ₹9 UPI UTR references received in PhonePe (<strong className="text-slate-800 dark:text-slate-200">Mr PEARL KUMAR CHOUDHARY</strong>) to unlock Pro &amp; send receipts.
            </p>
          </div>
          {isUnlocked && (
            <Button
              onClick={() => fetchOrders()}
              loading={isLoading}
              variant="outline"
              size="sm"
              className="self-start sm:self-center gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Refresh Orders</span>
            </Button>
          )}
        </div>

        {/* Auth Lock Card */}
        {!isUnlocked ? (
          <Card className="max-w-md border-indigo-200 dark:border-indigo-800 bg-white dark:bg-slate-900">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <KeyRound className="w-5 h-5 text-indigo-600" />
                <span>Enter Merchant Admin Secret</span>
              </CardTitle>
              <CardDescription>
                Paste <code className="font-mono text-xs bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">PAYMENT_ADMIN_SECRET</code> from your <code className="font-mono text-xs">.env.local</code> file.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  fetchOrders()
                }}
                className="space-y-3"
              >
                <input
                  type="password"
                  value={adminSecret}
                  onChange={(e) => setAdminSecret(e.target.value)}
                  placeholder="PAYMENT_ADMIN_SECRET..."
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-hidden"
                />
                <Button
                  type="submit"
                  loading={isLoading}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 !text-white font-bold"
                >
                  Unlock Merchant Console
                </Button>
              </form>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            {/* Android Bank SMS Forwarder (Primary) & Optional Gmail Auto-Listener */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <Card className="border border-emerald-300 dark:border-emerald-700 bg-emerald-50/60 dark:bg-emerald-950/20">
                <CardContent className="p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-black text-slate-900 dark:text-slate-100">
                      📱 Android Bank SMS Forwarder (Recommended for SMS-Only Banks)
                    </p>
                    <Button onClick={copyWebhookUrl} size="sm" variant="outline" className="gap-1.5 flex-shrink-0">
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy URL</span>
                    </Button>
                  </div>
                  <p className="text-[11px] text-slate-700 dark:text-slate-300 leading-relaxed">
                    Forward bank credit SMS using any Android SMS Forwarder app (or MacroDroid) via{' '}
                    <code className="font-mono bg-white dark:bg-slate-900 px-1 rounded">POST /api/payment/upi/bank-alert</code> with header{' '}
                    <code className="font-mono bg-white dark:bg-slate-900 px-1 rounded">X-Bank-Observer-Token</code> set to{' '}
                    <code className="font-mono">BANK_OBSERVER_SECRET</code> and JSON{' '}
                    <code className="font-mono">{`{"message":"%sms%","from":"%sender%"}`}</code>.
                  </p>
                </CardContent>
              </Card>

              <Card className={`border ${gmailStatus?.configured ? 'border-indigo-300 dark:border-indigo-700 bg-indigo-50/50 dark:bg-indigo-950/20' : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'}`}>
                <CardContent className="p-4 flex flex-col justify-between gap-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Mail className={`w-4 h-4 flex-shrink-0 ${gmailStatus?.configured ? 'text-indigo-600' : 'text-slate-400'}`} />
                      <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                        Gmail Email Listener (Optional Backup)
                      </p>
                    </div>
                    <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${gmailStatus?.configured ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'}`}>
                      {gmailStatus?.configured ? `Active (${gmailStatus.userMasked})` : 'Email Not Configured'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[11px] text-slate-600 dark:text-slate-400">
                      {gmailStatus?.configured
                        ? `Polls ${gmailStatus.host}${gmailStatus.lastPollAt ? ` · Last: ${new Date(gmailStatus.lastPollAt).toLocaleTimeString()}` : ''}`
                        : 'Optional if bank emails credit alerts (`BANK_GMAIL_USER`).'}
                    </p>
                    <Button onClick={handleScanGmailNow} loading={isScanningGmail} size="sm" variant="outline" className="gap-1.5 flex-shrink-0">
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Scan Gmail</span>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Orders Table */}
            <div className="space-y-3">
              {orders.length === 0 ? (
                <Card>
                  <CardContent className="p-8 text-center text-sm text-slate-500">
                    No UPI orders recorded yet.
                  </CardContent>
                </Card>
              ) : (
                orders.map((order) => {
                  const isPaid = order.status === 'PAID'
                  const isProcessing = order.status === 'PROCESSING' || order.status === 'MANUAL_REVIEW'
                  const isExpired = order.status === 'EXPIRED' || order.status === 'FAILED' || order.status === 'CANCELLED'

                  return (
                    <Card
                      key={order.orderId}
                      className={`border ${
                        isProcessing
                          ? 'border-amber-300 dark:border-amber-600 bg-amber-50/40 dark:bg-amber-950/15'
                          : isPaid
                          ? 'border-emerald-200 dark:border-emerald-800/60'
                          : 'border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      <CardContent className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-bold text-slate-800 dark:text-slate-200">
                              {order.orderId}
                            </span>
                            <span
                              className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full flex items-center gap-1 ${
                                isPaid
                                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200'
                                  : isProcessing
                                  ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200'
                                  : isExpired
                                  ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                                  : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                              }`}
                            >
                              {isPaid ? (
                                <CheckCircle2 className="w-3 h-3" />
                              ) : isProcessing ? (
                                <Clock className="w-3 h-3" />
                              ) : (
                                <AlertCircle className="w-3 h-3" />
                              )}
                              {order.status}
                            </span>
                            <span className="inline-flex items-center text-xs font-black text-indigo-600 dark:text-indigo-400">
                              <IndianRupee className="w-3 h-3" />
                              {order.amount.toFixed(2)}
                            </span>
                            {order.invoiceNumber && (
                              <span className="text-[11px] font-mono text-emerald-700 dark:text-emerald-400">
                                {order.invoiceNumber}
                              </span>
                            )}
                          </div>

                          <p className="text-xs text-slate-600 dark:text-slate-400">
                            Customer: <strong className="text-slate-900 dark:text-slate-200">{order.customerName || 'Guest'}</strong>{' '}
                            ({order.customerEmail || 'no-email'}
                            {order.customerPhone ? ` · ${order.customerPhone}` : ''})
                          </p>

                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            UTR: <code className="font-mono font-bold text-slate-900 dark:text-white">{order.utr || 'Not submitted yet'}</code>
                            {' · '}Created: {new Date(order.createdAt).toLocaleString()}
                          </p>
                        </div>

                        {!isPaid && (
                          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 flex-shrink-0">
                            {!order.utr && (
                              <input
                                type="text"
                                inputMode="numeric"
                                maxLength={12}
                                placeholder="Optional 12-digit UTR"
                                value={manualUtrOverrides[order.orderId] || ''}
                                onChange={(e) =>
                                  setManualUtrOverrides((prev) => ({
                                    ...prev,
                                    [order.orderId]: e.target.value.replace(/\D/g, '').slice(0, 12),
                                  }))
                                }
                                className="px-3 py-1.5 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                              />
                            )}
                            <Button
                              onClick={() => handleApproveOrder(order)}
                              loading={approvingId === order.orderId}
                              size="sm"
                              className="bg-emerald-600 hover:bg-emerald-700 !text-white font-bold text-xs whitespace-nowrap"
                            >
                              Confirm Received → Unlock Pro
                            </Button>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  )
                })
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
