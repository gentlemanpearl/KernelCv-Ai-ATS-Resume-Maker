'use client'

import React from 'react'
import dynamic from 'next/dynamic'
import { X, Crown, Sparkles } from 'lucide-react'
import { useSubscription } from '@/contexts/SubscriptionContext'
import { useSession } from 'next-auth/react'

const PricingCard = dynamic(
  () => import('./PricingCard').then((mod) => mod.PricingCard),
  {
    ssr: false,
    loading: () => (
      <div className="p-8 text-center text-sm text-slate-500 animate-pulse">
        Loading checkout gateway...
      </div>
    ),
  }
)

export function PricingModal() {
  const { isUpgradeModalOpen, closeUpgradeModal, selectedTemplateForUpgrade } = useSubscription()
  const { data: session } = useSession()

  if (!isUpgradeModalOpen) return null

  const isSignedIn = Boolean(session?.user)
  const firstName = session?.user?.name ? session.user.name.split(' ')[0] : 'Engineer'

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/75 backdrop-blur-md animate-fadeIn overflow-hidden"
      onClick={closeUpgradeModal}
    >
      <div
        className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl overflow-y-auto max-h-[90vh] my-auto animate-scaleUp border border-amber-200 dark:border-amber-500/40 scrollbar-thin"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={closeUpgradeModal}
          className="absolute top-2.5 right-3 z-20 p-1.5 text-slate-600 hover:text-slate-900 bg-white/95 hover:bg-white shadow-sm border border-slate-200 rounded-full transition-colors cursor-pointer"
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Dynamic Persona Ribbon */}
        {selectedTemplateForUpgrade ? (
          <div className="bg-gradient-to-r from-amber-500 to-orange-500 pl-5 pr-14 py-3 text-white text-xs font-semibold flex items-center gap-2">
            <Crown className="w-4 h-4 fill-current flex-shrink-0" />
            <span>You selected &quot;{selectedTemplateForUpgrade.name}&quot; — an ATS-Optimized Premium Template</span>
          </div>
        ) : isSignedIn ? (
          <div className="bg-gradient-to-r from-amber-400 via-orange-500 to-amber-500 pl-5 pr-14 py-3 text-slate-950 text-xs font-black flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Crown className="w-4 h-4 fill-current text-slate-950 flex-shrink-0" />
              <span className="truncate">👑 WELCOME BACK, {firstName.toUpperCase()}! UPGRADE YOUR ACCOUNT TO PRO (₹9)</span>
            </div>
            <span className="bg-slate-950 text-amber-400 text-[10px] px-2.5 py-0.5 rounded-full font-extrabold uppercase tracking-wide flex-shrink-0 whitespace-nowrap">
              MEMBER DEAL · 98% OFF
            </span>
          </div>
        ) : (
          <div className="bg-gradient-to-r from-amber-400 via-orange-500 to-amber-500 pl-5 pr-14 py-3 text-slate-950 text-xs font-black flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Sparkles className="w-4 h-4 fill-current text-slate-950 flex-shrink-0" />
              <span className="truncate">🚀 WELCOME TO KERNELCV · NEW VISITOR SPECIAL OFFER (SAVE 98%)</span>
            </div>
            <span className="bg-slate-950 text-amber-400 text-[10px] px-2.5 py-0.5 rounded-full font-extrabold uppercase tracking-wide flex-shrink-0 whitespace-nowrap">
              ₹9 LIFETIME
            </span>
          </div>
        )}

        <div className="p-4 sm:p-6">
          <PricingCard onSuccess={closeUpgradeModal} />
        </div>
      </div>
    </div>
  )
}
