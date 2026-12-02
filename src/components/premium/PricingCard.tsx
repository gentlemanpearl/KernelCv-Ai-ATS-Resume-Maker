'use client'

import React, { useState, useEffect, useCallback } from 'react'
import {
  Check,
  Crown,
  Sparkles,
  ShieldCheck,
  Zap,
  ArrowRight,
  Mail,
  Phone,
  FileText,
  QrCode,
  Copy,
  Smartphone,
  Clock,
  RefreshCw,
  ArrowLeft,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useSubscription } from '@/contexts/SubscriptionContext'
import { useToast } from '@/contexts/ToastContext'
import { useSession } from 'next-auth/react'

interface PricingCardProps {
  onSuccess?: () => void
  className?: string
  compact?: boolean
}

interface UpiSessionState {
  orderId: string
  paymentId: string
  gatewayMode: 'DIRECT_UPI' | 'YOUPI_PG'
  vpa: string
  payeeName: string
  amount: number
  upiUri: string
  qrSvgDataUrl: string
  youpiCheckoutUrl?: string
  expiresAt: string
  status: 'ACTIVE' | 'PROCESSING' | 'PAID' | 'MANUAL_REVIEW' | 'FAILED' | 'EXPIRED' | 'CANCELLED'
  failureReason?: string
}

const MERCHANT_VPA = process.env.NEXT_PUBLIC_MERCHANT_UPI_VPA || '9508887325@ybl'
const MERCHANT_NAME = process.env.NEXT_PUBLIC_MERCHANT_UPI_NAME || 'Mr PEARL KUMAR CHOUDHARY'

export function PricingCard({ onSuccess, className = '', compact = false }: PricingCardProps) {
  const { isPremium, verifyAndUnlockOrder, resetToFree } = useSubscription()
  const { data: session } = useSession()
  const { showSuccess, showError } = useToast()

  // Step & Gateway State
  const [isInitiating, setIsInitiating] = useState(false)
  const [isSubmittingUtr, setIsSubmittingUtr] = useState(false)
  const [upiSession, setUpiSession] = useState<UpiSessionState | null>(null)
  const [utrInput, setUtrInput] = useState('')
  const [secondsLeft, setSecondsLeft] = useState(300)
  const [copiedVpa, setCopiedVpa] = useState(false)
  const [showOfficialQrPhoto, setShowOfficialQrPhoto] = useState(false)
  const [gatewayNotice, setGatewayNotice] = useState<string | null>(null)

  // Customer receipt delivery contact fields
  const [customerEmail, setCustomerEmail] = useState(session?.user?.email || '')
  const [customerPhone, setCustomerPhone] = useState((session?.user as any)?.phone || '')
  const [customerName, setCustomerName] = useState(session?.user?.name || '')
  const [showContactDetails, setShowContactDetails] = useState(!session?.user?.email)

  useEffect(() => {
    if (session?.user?.email && !customerEmail) {
      setCustomerEmail(session.user.email)
    }
    if ((session?.user as any)?.phone && !customerPhone) {
      setCustomerPhone((session?.user as any).phone)
    }
    if (session?.user?.name && !customerName) {
      setCustomerName(session.user.name)
    }
  }, [session, customerEmail, customerPhone, customerName])

  const handleVerifiedUnlock = useCallback(
    (invoiceNumber?: string) => {
      const contactNote =
        customerEmail && customerPhone
          ? `Receipt sent to ${customerEmail} & WhatsApp (${customerPhone}).`
          : customerEmail
          ? `Tax invoice sent to ${customerEmail}.`
          : customerPhone
          ? `WhatsApp confirmation sent to ${customerPhone}.`
          : 'Lifetime Pro unlocked.'

      showSuccess(
        `🎉 KernelCV Pro Activated!${invoiceNumber ? ` (${invoiceNumber})` : ''}`,
        `₹9 payment confirmed for ${MERCHANT_VPA}. ${contactNote}`
      )
      setUpiSession(null)
      if (onSuccess) onSuccess()
    },
    [customerEmail, customerPhone, onSuccess, showSuccess]
  )

  // Countdown clock while UPI QR window is ACTIVE (do not expire once customer submits UTR)
  useEffect(() => {
    if (!upiSession || upiSession.status !== 'ACTIVE') return
    const interval = setInterval(() => {
      const remaining = Math.max(
        0,
        Math.floor((new Date(upiSession.expiresAt).getTime() - Date.now()) / 1000)
      )
      setSecondsLeft(remaining)
      if (remaining === 0) {
        setUpiSession((prev) => (prev && prev.status === 'ACTIVE' ? { ...prev, status: 'EXPIRED' } : prev))
      }
    }, 1000)
    return () => clearInterval(interval)
  }, [upiSession])

  // Auto-poll server payment status while QR / PROCESSING / MANUAL_REVIEW session is open
  useEffect(() => {
    if (
      !upiSession ||
      upiSession.status === 'PAID' ||
      upiSession.status === 'EXPIRED' ||
      upiSession.status === 'FAILED' ||
      upiSession.status === 'CANCELLED'
    ) {
      return
    }
    const poll = setInterval(async () => {
      const res = await verifyAndUnlockOrder(upiSession.orderId)
      if (res.paid) {
        handleVerifiedUnlock(res.invoiceNumber)
        return
      }
      if (res.status && res.status !== upiSession.status && res.status !== 'NOT_FOUND') {
        const nextStatus = res.status as UpiSessionState['status']
        setUpiSession((prev) =>
          prev
            ? {
                ...prev,
                status: nextStatus,
                failureReason: res.failureReason || prev.failureReason,
              }
            : null
        )
        if (nextStatus === 'MANUAL_REVIEW') {
          setGatewayNotice(
            res.failureReason ||
              'Payment flagged for merchant verification. Our admin or bank statement check will confirm it shortly.'
          )
        }
      }
    }, 4000)
    return () => clearInterval(poll)
  }, [upiSession, verifyAndUnlockOrder, handleVerifiedUnlock])

  const handleBackFromCheckout = () => {
    if (upiSession && (upiSession.status === 'ACTIVE' || upiSession.status === 'PROCESSING')) {
      fetch('/api/payment/upi/cancel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId: upiSession.orderId }),
        keepalive: true,
      }).catch(() => {})
    }
    setGatewayNotice(null)
    setUpiSession(null)
  }

  const handleStartUpiPayment = async () => {
    const finalEmail = customerEmail.trim() || session?.user?.email || ''
    const finalPhone = customerPhone.trim() || (session?.user as any)?.phone || ''
    const finalName =
      customerName.trim() ||
      session?.user?.name ||
      (finalEmail ? finalEmail.split('@')[0] : 'Professional')

    if (!finalEmail && !finalPhone) {
      setShowContactDetails(true)
      showError(
        'Receipt Contact Required',
        'Please enter your Email or WhatsApp Mobile Number so we can send your ₹9 receipt.'
      )
      return
    }

    setIsInitiating(true)
    setGatewayNotice(null)
    try {
      const res = await fetch('/api/payment/upi/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: finalEmail || undefined,
          phone: finalPhone || undefined,
          name: finalName,
        }),
      })

      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.success) {
        showError('Unable to Create UPI Session', data.error || 'Please verify your email or phone format.')
        return
      }

      setUpiSession({
        orderId: data.orderId,
        paymentId: data.paymentId,
        gatewayMode: data.gatewayMode,
        vpa: data.vpa,
        payeeName: data.payeeName,
        amount: data.amount,
        upiUri: data.upiUri,
        qrSvgDataUrl: data.qrSvgDataUrl,
        youpiCheckoutUrl: data.youpiCheckoutUrl,
        expiresAt: data.expiresAt,
        status: data.status,
      })
      setUtrInput('')
      setSecondsLeft(300)
    } catch {
      showError('Network Error', 'Could not reach payment session server. Please try again.')
    } finally {
      setIsInitiating(false)
    }
  }

  const handleSubmitUtr = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!upiSession) return

    const cleanUtr = utrInput.replace(/\D/g, '')
    if (cleanUtr.length !== 12) {
      showError(
        'Invalid 12-Digit UTR',
        'Enter the exact 12-digit UPI Ref No. / UTR shown inside PhonePe, Google Pay, or Paytm.'
      )
      return
    }

    setIsSubmittingUtr(true)
    setGatewayNotice(null)
    try {
      const res = await fetch('/api/payment/upi/submit-utr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: upiSession.orderId,
          utr: cleanUtr,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        showError('UTR Submission Error', data.error || 'Please double-check your 12-digit UTR.')
        return
      }

      if (data.paid) {
        const verified = await verifyAndUnlockOrder(data.orderId || upiSession.orderId)
        if (verified.paid) {
          handleVerifiedUnlock(verified.invoiceNumber)
          return
        }
      }

      setUpiSession((prev) =>
        prev ? { ...prev, orderId: data.orderId || prev.orderId, status: 'PROCESSING' } : null
      )
      const noObserverActive =
        data.gatewayMode === 'DIRECT_UPI' && data.gmailListenerConfigured === false
      setGatewayNotice(
        data.message ||
          (noObserverActive
            ? `UTR ${cleanUtr} recorded! Automated observer (Gmail IMAP / YouPI-PG) is not configured — confirm via /admin/payments or send Bank SMS alert.`
            : `UTR ${cleanUtr} recorded! Confirming credit of ₹9.00 on ${upiSession.vpa} via bank alert...`)
      )
    } catch {
      showError('Submission Failed', 'Unable to verify UTR right now. Please try again.')
    } finally {
      setIsSubmittingUtr(false)
    }
  }

  const handleManualStatusRefresh = async () => {
    if (!upiSession) return
    const res = await verifyAndUnlockOrder(upiSession.orderId)
    if (res.paid) {
      handleVerifiedUnlock(res.invoiceNumber)
    } else if (res.status && res.status !== 'ACTIVE' && res.status !== 'PROCESSING' && res.status !== 'NOT_FOUND') {
      setUpiSession((prev) =>
        prev
          ? {
              ...prev,
              status: res.status as UpiSessionState['status'],
              failureReason: res.failureReason || prev.failureReason,
            }
          : null
      )
      setGatewayNotice(
        res.failureReason || `Order status updated to ${res.status}.`
      )
    } else {
      const noObserverActive =
        res.gatewayMode === 'DIRECT_UPI' && res.gmailListenerConfigured === false
      setGatewayNotice(
        noObserverActive
          ? 'UTR saved. No automated bank observer (YouPI-PG on :6100 or BANK_GMAIL_USER) is active — approve this order in /admin/payments or connect Bank SMS/Email alerts.'
          : 'Still awaiting bank SMS/Email confirmation or merchant approval. Checking automatically every 4s...'
      )
    }
  }

  const handleCopyVpa = () => {
    const vpa = upiSession?.vpa || MERCHANT_VPA
    navigator.clipboard?.writeText(vpa)
    setCopiedVpa(true)
    setTimeout(() => setCopiedVpa(false), 1800)
  }

  const benefits = [
    { text: 'Unlock all 7 Premium ATS-Optimized Templates', highlight: true },
    { text: 'Live ATS Score Checker & AST Diagnostic Linter', highlight: true },
    { text: 'Custom Font Picker (Inter, Merriweather, Outfit, Monospace)', highlight: false },
    { text: 'Recruiter Color Psychology Palettes & Custom Hex Accent', highlight: false },
    { text: 'Live drag-and-drop section reordering on canvas', highlight: false },
    { text: 'Profile Photo uploader with blind ATS screening toggle', highlight: false },
    { text: 'Unlimited high-resolution PDF, DOCX, & JSON exports', highlight: false },
    { text: 'Lifetime access for strictly ₹9 (No recurring subscription)', highlight: true },
  ]

  if (isPremium) {
    return (
      <div className={`rounded-xl border-2 border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/40 p-4 sm:p-5 text-emerald-950 dark:text-emerald-100 shadow-sm ${className}`}>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-emerald-600 text-white rounded-xl shadow-xs">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-emerald-950 dark:text-emerald-100 flex items-center gap-1.5">
                <span>KernelCV Pro Active</span>
                <span className="text-[10px] bg-emerald-200 dark:bg-emerald-800 text-emerald-800 dark:text-emerald-100 px-2 py-0.5 rounded-full font-extrabold">₹9 Paid</span>
              </h3>
              <p className="text-xs text-emerald-700 dark:text-emerald-300">All 10 templates & customization tools unlocked</p>
            </div>
          </div>
        </div>

        <p className="text-xs text-emerald-800/90 dark:text-emerald-200 leading-relaxed mb-3">
          Your account has full lifetime access to Ivy League templates, color psychology customizer, and AST compiler diagnostics.
        </p>

        <button
          onClick={resetToFree}
          className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 hover:underline cursor-pointer"
          title="Reset to Free for testing"
        >
          Reset to Free (Dev Testing)
        </button>
      </div>
    )
  }

  // ==================== STEP 2: ACTIVE PHONEPE / UPI QR PAYMENT GATEWAY SCREEN ====================
  if (upiSession) {
    const mins = Math.floor(secondsLeft / 60)
    const secs = String(secondsLeft % 60).padStart(2, '0')

    return (
      <div className={`relative overflow-hidden rounded-2xl border-2 border-indigo-300 dark:border-indigo-700 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-xl ${className}`}>
        {/* Top PG Header */}
        <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={handleBackFromCheckout}
            className="flex items-center gap-1 text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </button>

          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-black uppercase tracking-wider bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 px-2.5 py-0.5 rounded-full">
              {upiSession.gatewayMode === 'YOUPI_PG' ? 'YouPI-PG Active' : 'Direct UPI PG'}
            </span>
            <span
              className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded-full flex items-center gap-1 ${
                upiSession.status === 'EXPIRED' || upiSession.status === 'FAILED' || upiSession.status === 'CANCELLED'
                  ? 'bg-rose-100 text-rose-700'
                  : upiSession.status === 'MANUAL_REVIEW'
                  ? 'bg-orange-100 dark:bg-orange-900/50 text-orange-800 dark:text-orange-200'
                  : upiSession.status === 'PROCESSING'
                  ? 'bg-blue-100 dark:bg-blue-900/60 text-blue-800 dark:text-blue-200'
                  : 'bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300'
              }`}
            >
              <Clock className="w-3 h-3" />
              <span>
                {upiSession.status === 'EXPIRED' || upiSession.status === 'FAILED' || upiSession.status === 'CANCELLED'
                  ? upiSession.status
                  : upiSession.status === 'MANUAL_REVIEW'
                  ? 'REVIEW'
                  : upiSession.status === 'PROCESSING'
                  ? 'VERIFYING'
                  : `${mins}:${secs}`}
              </span>
            </span>
          </div>
        </div>

        {/* Merchant Receiving Detail Banner (9508887325@ybl) */}
        <div className="bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl p-3 mb-3">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Paying ₹{upiSession.amount.toFixed(2)} To Merchant
              </p>
              <p className="text-xs sm:text-sm font-black text-slate-900 dark:text-white truncate">
                {upiSession.payeeName}
              </p>
              <p className="text-xs font-mono font-bold text-indigo-600 dark:text-indigo-400">
                {upiSession.vpa}
              </p>
            </div>

            <button
              type="button"
              onClick={handleCopyVpa}
              className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-[11px] font-bold text-slate-800 dark:text-slate-200 hover:border-indigo-500 flex items-center gap-1 flex-shrink-0 cursor-pointer"
            >
              {copiedVpa ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedVpa ? 'Copied' : 'Copy ID'}</span>
            </button>
          </div>
        </div>

        {upiSession.status === 'EXPIRED' || upiSession.status === 'FAILED' || upiSession.status === 'CANCELLED' ? (
          <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-center space-y-3">
            <AlertCircle className="w-7 h-7 text-rose-600 mx-auto" />
            <div>
              <p className="text-xs font-bold text-rose-900 dark:text-rose-200">
                {upiSession.status === 'CANCELLED'
                  ? 'UPI Payment Cancelled'
                  : upiSession.status === 'FAILED'
                  ? 'UPI Payment Could Not Be Verified'
                  : '5-Minute UPI Session Expired'}
              </p>
              <p className="text-[11px] text-rose-700 dark:text-rose-300 mt-0.5">
                {upiSession.failureReason || 'Start a fresh order to keep UTR attribution accurate.'}
              </p>
            </div>
            <Button onClick={handleStartUpiPayment} size="sm" className="w-full bg-indigo-600 hover:bg-indigo-700 !text-white text-xs font-bold">
              Generate New ₹9 QR Session
            </Button>
          </div>
        ) : (
          <>
            {upiSession.status === 'MANUAL_REVIEW' && (
              <div className="p-3 rounded-xl bg-orange-50 dark:bg-orange-950/40 border border-orange-200 dark:border-orange-800 text-left space-y-1.5 mb-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-orange-900 dark:text-orange-200 flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4 text-orange-600 flex-shrink-0" />
                    <span>Held for Manual Verification</span>
                  </p>
                  <button
                    type="button"
                    onClick={handleManualStatusRefresh}
                    className="text-[11px] font-bold text-orange-700 dark:text-orange-300 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" /> Re-check
                  </button>
                </div>
                <p className="text-[11px] text-orange-800 dark:text-orange-300">
                  {upiSession.failureReason ||
                    'Your transaction matched multiple alerts or needs admin verification. Submit your 12-digit UTR below or check back shortly.'}
                </p>
              </div>
            )}
            {/* Live QR Display + PhonePe Switch */}
            <div className="flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-800/50 rounded-2xl p-3.5 border border-slate-200 dark:border-slate-700 mb-3">
              <div className="bg-white p-2.5 rounded-2xl shadow-md border border-slate-200 mb-2">
                {showOfficialQrPhoto ? (
                  <img
                    src="/images/merchant-phonepe-qr.jpg"
                    alt={`PhonePe QR for ${upiSession.payeeName}`}
                    className="w-44 h-44 object-contain rounded-lg"
                  />
                ) : (
                  <img
                    src={upiSession.qrSvgDataUrl}
                    alt={`Scan to pay ₹${upiSession.amount} to ${upiSession.vpa}`}
                    className="w-44 h-44"
                  />
                )}
              </div>

              <div className="flex items-center gap-2 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                <span>Order: <code className="font-mono text-slate-700 dark:text-slate-300">{upiSession.orderId.slice(-10)}</code></span>
                <span>·</span>
                <button
                  type="button"
                  onClick={() => setShowOfficialQrPhoto(!showOfficialQrPhoto)}
                  className="text-indigo-600 dark:text-indigo-400 underline font-bold cursor-pointer"
                >
                  {showOfficialQrPhoto ? 'Use Auto ₹9 QR' : 'View PhonePe Card QR'}
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2 mt-2.5 w-full">
                <a
                  href={upiSession.upiUri}
                  className="flex-1 min-w-[150px] flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 !text-white text-xs font-bold shadow-xs transition-all"
                >
                  <Smartphone className="w-3.5 h-3.5 !text-white" />
                  <span className="!text-white">Open UPI App (₹9)</span>
                </a>

                {upiSession.youpiCheckoutUrl && (
                  <a
                    href={upiSession.youpiCheckoutUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-1 py-2 px-3 rounded-xl border border-indigo-300 dark:border-indigo-700 text-indigo-700 dark:text-indigo-300 text-xs font-bold hover:bg-indigo-50 dark:hover:bg-indigo-950/50"
                  >
                    <span>YouPI Portal</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>

            {/* Step 2: 12-Digit UTR Submission Form */}
            <form onSubmit={handleSubmitUtr} className="space-y-2">
              <label className="text-[11px] font-bold text-slate-800 dark:text-slate-200 flex items-center justify-between">
                <span>Enter 12-Digit UTR / UPI Ref No. After Paying:</span>
                <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">Auto-checking</span>
              </label>

              <div className="flex gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={12}
                  value={utrInput}
                  onChange={(e) => setUtrInput(e.target.value.replace(/\D/g, '').slice(0, 12))}
                  placeholder="e.g. 432912345678"
                  className="flex-1 px-3 py-2 text-xs font-mono font-bold tracking-wider rounded-xl border-2 border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-hidden"
                />
                <Button
                  type="submit"
                  loading={isSubmittingUtr}
                  disabled={isSubmittingUtr || utrInput.length !== 12}
                  size="sm"
                  className="bg-emerald-600 hover:bg-emerald-700 !text-white font-bold text-xs px-3.5 rounded-xl flex-shrink-0"
                >
                  Verify UTR
                </Button>
              </div>

              {gatewayNotice && (
                <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 text-[11px] text-blue-800 dark:text-blue-200 flex items-start justify-between gap-2">
                  <span>{gatewayNotice}</span>
                  <button
                    type="button"
                    onClick={handleManualStatusRefresh}
                    className="p-1 text-blue-600 dark:text-blue-400 hover:bg-blue-100 rounded cursor-pointer flex-shrink-0"
                    title="Re-check payment status"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </form>
          </>
        )}

        <p className="text-center text-[10px] text-slate-400 mt-3 flex items-center justify-center gap-1">
          <ShieldCheck className="w-3 h-3 text-emerald-500" />
          <span>Verified against bank SMS/Email credit alert for {upiSession.vpa}</span>
        </p>
      </div>
    )
  }

  // ==================== STEP 1: OFFER CARD & PAYMENT INITIATION ====================
  const isSignedIn = Boolean(session?.user)
  const firstName = session?.user?.name ? session.user.name.split(' ')[0] : ''

  return (
    <div className={`relative overflow-hidden rounded-2xl border-2 border-amber-300 dark:border-amber-500/40 bg-gradient-to-b from-amber-50/50 via-white to-orange-50/30 dark:from-slate-900 dark:via-slate-900 dark:to-slate-950 p-4 sm:p-5 shadow-lg transition-all duration-300 ${className}`}>
      <div className="absolute -top-10 -right-10 w-28 h-28 bg-gradient-to-br from-amber-300 to-orange-400 opacity-20 rounded-full blur-xl pointer-events-none" />
      <div className="absolute top-0 right-0 bg-gradient-to-l from-amber-500 to-orange-500 text-white text-[10px] font-black px-3 py-1 rounded-bl-lg shadow-xs uppercase tracking-wider flex items-center gap-1">
        <Sparkles className="w-3 h-3" /> {isSignedIn ? 'Member Deal' : 'New Visitor Deal'}
      </div>

      <div className="flex items-start gap-3 mb-4">
        <div className="p-2.5 bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 rounded-xl shadow-md ring-2 ring-amber-100 dark:ring-amber-900/40 flex-shrink-0">
          <Crown className="w-5 h-5 fill-current" />
        </div>
        <div>
          <h3 className="text-base font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-1.5">
            {isSignedIn ? (
              <span>{firstName ? `${firstName}, Upgrade to Pro` : 'Upgrade Account to Pro'}</span>
            ) : (
              <span>KernelCV Pro</span>
            )}
            <span className="text-[10px] font-bold bg-amber-100 dark:bg-amber-900/50 text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-700 px-2 py-0.5 rounded-full">
              One-Time
            </span>
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
            {isSignedIn ? (
              <span>
                Account: <strong className="text-slate-800 dark:text-slate-200">{session?.user?.email}</strong> (Free Tier). Unlock full ATS features.
              </span>
            ) : (
              <span>New Visitor Special · Pass Fortune 500 screening with verified ATS templates.</span>
            )}
          </p>
        </div>
      </div>

      {/* Pricing Header */}
      <div className="bg-white/90 dark:bg-slate-800/80 border border-amber-200/90 dark:border-slate-700 rounded-xl p-3 mb-4 shadow-xs flex items-center justify-between">
        <div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">₹9</span>
            <span className="text-slate-400 text-xs line-through">₹499</span>
            <span className="text-[10px] font-extrabold bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 px-2 py-0.5 rounded-full">
              98% OFF
            </span>
          </div>
          <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1 font-medium">
            <Zap className="w-3 h-3 text-amber-500 fill-current" /> Lifetime access · Zero recurring fees
          </p>
        </div>

        <span className="text-[10px] font-bold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-900 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 whitespace-nowrap flex items-center gap-1">
          <QrCode className="w-3 h-3 text-indigo-600 dark:text-indigo-400" />
          <span>PhonePe / UPI</span>
        </span>
      </div>

      {/* Features List */}
      {!compact && (
        <div className="mb-4 space-y-2">
          <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
            Everything included for ₹9:
          </p>
          <ul className="space-y-1.5 text-xs">
            {benefits.map((benefit, i) => (
              <li key={i} className="flex items-start gap-2 text-slate-700 dark:text-slate-300">
                <div className={`mt-0.5 flex-shrink-0 rounded-full p-0.5 ${benefit.highlight ? 'bg-amber-500 text-white' : 'bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300'}`}>
                  <Check className="w-3 h-3 stroke-[3]" />
                </div>
                <span className={`text-[11px] leading-tight ${benefit.highlight ? 'font-bold text-slate-900 dark:text-white' : 'text-slate-600 dark:text-slate-300'}`}>
                  {benefit.text}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Receipt Delivery Contacts Section */}
      <div className="mb-4 bg-slate-50 dark:bg-slate-800/80 border border-slate-200/90 dark:border-slate-700 rounded-xl p-3">
        <button
          type="button"
          onClick={() => setShowContactDetails(!showContactDetails)}
          className="w-full flex items-center justify-between text-left text-xs font-bold text-slate-800 dark:text-slate-100 hover:text-blue-600 transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            <span>Send Tax Invoice & WhatsApp Receipt to:</span>
          </span>
          <span className="text-[10px] text-blue-600 dark:text-blue-400 font-semibold underline">
            {showContactDetails ? 'Hide' : 'Customize'}
          </span>
        </button>

        {showContactDetails ? (
          <div className="mt-2.5 space-y-2 pt-2 border-t border-slate-200 dark:border-slate-700">
            <div>
              <label className="text-[10px] font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1 mb-1">
                <Mail className="w-3 h-3 text-slate-400" /> Email for Tax Invoice PDF
              </label>
              <input
                type="email"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="your.email@example.com"
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-medium focus:ring-1 focus:ring-blue-500 focus:outline-hidden"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1 mb-1">
                <Phone className="w-3 h-3 text-emerald-500" /> WhatsApp Mobile Number
              </label>
              <input
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-medium focus:ring-1 focus:ring-emerald-500 focus:outline-hidden"
              />
            </div>
          </div>
        ) : (
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 truncate">
            {customerEmail || session?.user?.email || 'Email receipt'} {customerPhone ? `· WhatsApp (${customerPhone})` : '· WhatsApp receipt'}
          </p>
        )}
      </div>

      {/* CTA Button */}
      <Button
        onClick={handleStartUpiPayment}
        loading={isInitiating}
        disabled={isInitiating}
        size="md"
        className="w-full bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 hover:from-amber-600 hover:to-orange-600 text-white font-bold py-2.5 text-xs shadow-md shadow-orange-500/25 hover:scale-[1.01] active:scale-[0.99] transition-all flex items-center justify-center gap-1.5 rounded-xl"
      >
        <QrCode className="w-4 h-4" />
        <span>{isSignedIn ? `Pay ₹9 via UPI (${firstName || 'Pro'})` : 'Pay ₹9 via PhonePe / UPI QR'}</span>
        <ArrowRight className="w-3.5 h-3.5 ml-0.5" />
      </Button>

      <p className="text-center text-[10px] text-slate-400 mt-2.5 flex items-center justify-center gap-1">
        <ShieldCheck className="w-3 h-3 text-emerald-600" />
        <span>Payee: {MERCHANT_NAME} ({MERCHANT_VPA})</span>
      </p>
    </div>
  )
}
