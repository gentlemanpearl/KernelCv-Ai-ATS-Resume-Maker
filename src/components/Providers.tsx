'use client'

import React from 'react'
import dynamic from 'next/dynamic'
import { SessionProvider } from 'next-auth/react'
import { ToastProvider } from '@/contexts/ToastContext'
import { ResumeProvider } from '@/contexts/ResumeContext'
import { AIProvider } from '@/contexts/AIContext'
import { SubscriptionProvider } from '@/contexts/SubscriptionContext'
import { ThemeProvider } from '@/contexts/ThemeContext'
import { PremiumPromoBanner } from '@/components/premium/PremiumPromoBanner'

const PricingModal = dynamic(
  () => import('@/components/premium/PricingModal').then((m) => m.PricingModal),
  { ssr: false }
)
const PromotionalSubscriptionPopup = dynamic(
  () => import('@/components/premium/PromotionalSubscriptionPopup').then((m) => m.PromotionalSubscriptionPopup),
  { ssr: false }
)
const AIChatbot = dynamic(
  () => import('@/components/chat/AIChatbot').then((m) => m.AIChatbot),
  { ssr: false }
)

interface ProvidersProps {
  children: React.ReactNode
}

export function Providers({ children }: ProvidersProps) {
  return (
    <SessionProvider>
      <ThemeProvider>
        <ToastProvider>
          <SubscriptionProvider>
            <ResumeProvider>
              <AIProvider>
                {children}
                <PricingModal />
                <PromotionalSubscriptionPopup />
                <PremiumPromoBanner />
                <AIChatbot />
              </AIProvider>
            </ResumeProvider>
          </SubscriptionProvider>
        </ToastProvider>
      </ThemeProvider>
    </SessionProvider>
  )
}
