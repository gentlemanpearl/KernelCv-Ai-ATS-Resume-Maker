'use client'

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { useSession } from 'next-auth/react'
import { ResumeTemplate } from '@/types/template'

export interface UpgradeCustomerData {
  name?: string
  email?: string
  phone?: string
  paymentId?: string
}

export interface VerifyOrderResult {
  paid: boolean
  status?: string
  invoiceNumber?: string
  failureReason?: string
  settlementState?: string
  gatewayMode?: 'DIRECT_UPI' | 'YOUPI_PG'
  gmailListenerConfigured?: boolean
}

interface SubscriptionContextType {
  isPremium: boolean
  isUpgradeModalOpen: boolean
  selectedTemplateForUpgrade: ResumeTemplate | null
  currentPlan: 'free' | 'pro'
  openUpgradeModal: (template?: ResumeTemplate) => void
  closeUpgradeModal: () => void
  upgradeToPremium: (customerData?: UpgradeCustomerData) => Promise<boolean>
  verifyAndUnlockOrder: (orderId: string) => Promise<VerifyOrderResult>
  resetToFree: () => void
  checkAccess: (isItemPremium: boolean, item?: ResumeTemplate) => boolean
}

const SubscriptionContext = createContext<SubscriptionContextType | undefined>(undefined)

const STORAGE_KEY = 'kernelcv_subscription_pro'
const LEGACY_STORAGE_KEY = 'resumeai_subscription_pro'

export function SubscriptionProvider({ children }: { children: ReactNode }) {
  const { data: session, status: sessionStatus, update: updateSession } = useSession()
  const [isPremium, setIsPremium] = useState<boolean>(false)
  const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState<boolean>(false)
  const [selectedTemplateForUpgrade, setSelectedTemplateForUpgrade] = useState<ResumeTemplate | null>(null)

  // 1. Synchronize entitlement strictly with authenticated session or scoped local cache
  useEffect(() => {
    if (sessionStatus === 'loading') return

    const sessionEmail = session?.user?.email?.toLowerCase().trim()
    const userPlan = (session?.user as any)?.plan
    if (sessionEmail) {
      if (userPlan === 'pro' || userPlan === 'PRO') {
        setIsPremium(true)
        try {
          localStorage.setItem(`${STORAGE_KEY}:${sessionEmail}`, 'true')
        } catch {
          // ignore
        }
      } else {
        // Explicit free authenticated user: do not inherit another browser account's Pro flag
        try {
          const scopedPro = localStorage.getItem(`${STORAGE_KEY}:${sessionEmail}`) === 'true'
          setIsPremium(scopedPro)
        } catch {
          setIsPremium(false)
        }
      }
      return
    }

    // Anonymous guest session: allow guest device unlock persistence
    try {
      const stored = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY)
      setIsPremium(stored === 'true')
    } catch {
      setIsPremium(false)
    }
  }, [session, sessionStatus])

  // 3. Re-sync session when user returns to tab (e.g. after Merchant Admin or Bank SMS unlocks Pro)
  useEffect(() => {
    if (isPremium || !session?.user?.email) return
    const handleFocus = () => {
      updateSession().catch(() => {})
    }
    window.addEventListener('focus', handleFocus)
    return () => window.removeEventListener('focus', handleFocus)
  }, [isPremium, session?.user?.email, updateSession])

  const openUpgradeModal = (template?: ResumeTemplate) => {
    if (template) {
      setSelectedTemplateForUpgrade(template)
    }
    setIsUpgradeModalOpen(true)
  }

  const closeUpgradeModal = () => {
    setIsUpgradeModalOpen(false)
    setSelectedTemplateForUpgrade(null)
  }

  const upgradeToPremium = async (customerData?: UpgradeCustomerData): Promise<boolean> => {
    try {
      const safePaymentId = customerData?.paymentId || `pay_${Date.now()}`
      const targetEmail = customerData?.email || session?.user?.email
      const targetPhone = customerData?.phone || (session?.user as any)?.phone
      const targetName = customerData?.name || session?.user?.name || 'Professional'

      // Dispatch to confirmation API route with server-issued checkout intent token (fail-closed)
      if (!targetEmail && !targetPhone) {
        return false
      }

      let checkoutToken: string | undefined
      try {
        const intentRes = await fetch('/api/payment/confirm', { method: 'GET' })
        if (intentRes.ok) {
          const intentData = await intentRes.json()
          checkoutToken = intentData.checkoutToken
        }
      } catch {
        return false
      }

      const confirmRes = await fetch('/api/payment/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: 9,
          currency: 'INR',
          paymentId: safePaymentId,
          email: targetEmail || undefined,
          phone: targetPhone || undefined,
          name: targetName,
          checkoutToken,
        }),
      })

      if (!confirmRes.ok) {
        console.warn('Payment confirmation API returned:', confirmRes.status)
        return false
      }

      setIsPremium(true)
      try {
        const sessionEmail = session?.user?.email?.toLowerCase().trim()
        if (sessionEmail) {
          localStorage.setItem(`${STORAGE_KEY}:${sessionEmail}`, 'true')
        } else {
          localStorage.setItem(STORAGE_KEY, 'true')
        }
      } catch {
        // ignore
      }
      await updateSession().catch(() => {})
      setIsUpgradeModalOpen(false)
      return true
    } catch (err) {
      console.error('Failed to complete premium upgrade:', err)
      return false
    }
  }

  const verifyAndUnlockOrder = async (orderId: string): Promise<VerifyOrderResult> => {
    try {
      const res = await fetch(`/api/payment/upi/status?orderId=${encodeURIComponent(orderId)}`)
      if (!res.ok) {
        return { paid: false, status: res.status === 404 ? 'NOT_FOUND' : undefined }
      }
      const data = await res.json()
      if (data?.paid === true && data?.status === 'PAID') {
        setIsPremium(true)
        try {
          const sessionEmail = session?.user?.email?.toLowerCase().trim()
          if (sessionEmail) {
            localStorage.setItem(`${STORAGE_KEY}:${sessionEmail}`, 'true')
          } else {
            localStorage.setItem(STORAGE_KEY, 'true')
          }
        } catch {
          // ignore
        }
        await updateSession().catch(() => {})
        setIsUpgradeModalOpen(false)
        return {
          paid: true,
          status: 'PAID',
          invoiceNumber: data.invoiceNumber,
          settlementState: data.settlementState,
          gatewayMode: data.gatewayMode,
          gmailListenerConfigured: data.gmailListenerConfigured,
        }
      }
      return {
        paid: false,
        status: data?.status,
        failureReason: data?.failureReason,
        settlementState: data?.settlementState,
        gatewayMode: data?.gatewayMode,
        gmailListenerConfigured: data?.gmailListenerConfigured,
      }
    } catch {
      return { paid: false }
    }
  }

  const resetToFree = () => {
    setIsPremium(false)
    try {
      const sessionEmail = session?.user?.email?.toLowerCase().trim()
      if (sessionEmail) {
        localStorage.removeItem(`${STORAGE_KEY}:${sessionEmail}`)
      }
      localStorage.removeItem(STORAGE_KEY)
      localStorage.removeItem(LEGACY_STORAGE_KEY)
    } catch {
      // ignore
    }
  }

  const checkAccess = (isItemPremium: boolean, item?: ResumeTemplate): boolean => {
    if (!isItemPremium) return true
    if (isPremium) return true
    openUpgradeModal(item)
    return false
  }

  return (
    <SubscriptionContext.Provider
      value={{
        isPremium,
        isUpgradeModalOpen,
        selectedTemplateForUpgrade,
        currentPlan: isPremium ? 'pro' : 'free',
        openUpgradeModal,
        closeUpgradeModal,
        upgradeToPremium,
        verifyAndUnlockOrder,
        resetToFree,
        checkAccess,
      }}
    >
      {children}
    </SubscriptionContext.Provider>
  )
}

export function useSubscription() {
  const context = useContext(SubscriptionContext)
  if (!context) {
    throw new Error('useSubscription must be used within a SubscriptionProvider')
  }
  return context
}

