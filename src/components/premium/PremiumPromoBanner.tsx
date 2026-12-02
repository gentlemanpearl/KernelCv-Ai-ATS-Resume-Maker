'use client'

import React, { useState, useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { useSubscription } from '@/contexts/SubscriptionContext'
import {
  Crown,
  Sparkles,
  CheckCircle2,
  X,
  Zap,
  ArrowRight,
  ShieldCheck,
  FileCheck2,
  Sliders,
  Download,
  Lock,
} from 'lucide-react'

export function PremiumPromoBanner() {
  const { isPremium, openUpgradeModal } = useSubscription()
  const { data: session } = useSession()
  const pathname = usePathname()
  const [isVisible, setIsVisible] = useState(false)
  const [isMinimized, setIsMinimized] = useState(false)

  const isSignedIn = Boolean(session?.user)
  const firstName = session?.user?.name ? session.user.name.split(' ')[0] : ''

  useEffect(() => {
    // Only show if user is on free tier
    if (isPremium) {
      setIsVisible(false)
      return
    }

    const isStudio = typeof window !== 'undefined' && (window.location.search.includes('studio') || window.location.search.includes('mode=studio'))

    // On narrow mobile devices or in visual studio mode, start minimized to prevent obstructing work
    if (typeof window !== 'undefined' && (window.innerWidth < 768 || isStudio)) {
      setIsMinimized(true)
    }

    // Check if dismissed in this session
    const dismissedTime = sessionStorage.getItem('kernelcv_promo_dismissed')
    if (dismissedTime && Date.now() - parseInt(dismissedTime, 10) < 1000 * 60 * 15) {
      setIsMinimized(true)
      setIsVisible(true)
      return
    }

    // Show banner after brief delay
    const timer = setTimeout(() => {
      setIsVisible(true)
    }, 800)

    return () => clearTimeout(timer)
  }, [isPremium])

  if (!isVisible || isPremium) return null

  const handleDismiss = () => {
    setIsMinimized(true)
    sessionStorage.setItem('kernelcv_promo_dismissed', Date.now().toString())
  }

  const handleOpenCheckout = () => {
    openUpgradeModal()
  }

  const positionClass = 'bottom-5 right-5 sm:right-6'

  // 1. Minimized Floating Pill in bottom corner
  if (isMinimized) {
    return (
      <aside aria-label="Special Offers" className={`fixed ${positionClass} z-40 animate-in fade-in slide-in-from-bottom-4 duration-300`}>
        <button
          onClick={handleOpenCheckout}
          className="group flex items-center gap-2.5 px-4 py-2.5 rounded-full bg-gradient-to-r from-amber-400 via-orange-500 to-amber-500 text-slate-950 font-black text-xs shadow-xl shadow-amber-500/30 hover:scale-105 active:scale-95 transition-all border border-amber-300 cursor-pointer"
          title="Click to Unlock KernelCV Pro for ₹9"
        >
          <Crown className="w-4 h-4 fill-slate-950 text-slate-950 group-hover:rotate-12 transition-transform" />
          <span>{isSignedIn ? `Upgrade ${firstName ? `${firstName}'s Plan` : 'Plan'} · ₹9` : 'Unlock Pro · ₹9 Only'}</span>
          <span className="bg-slate-950 text-amber-400 text-[10px] px-1.5 py-0.5 rounded-full font-extrabold">
            98% OFF
          </span>
        </button>
      </aside>
    )
  }

  // 2. Full Popup Benefit Banner with Differentiated Messaging for Guest vs Signed-In
  return (
    <aside aria-label="Premium Membership Benefits" className={`fixed ${positionClass} z-40 max-w-md w-[calc(100vw-2rem)] sm:w-auto animate-in fade-in slide-in-from-bottom-6 duration-300`}>
      <div className="relative rounded-3xl bg-slate-900 text-white p-5 sm:p-6 shadow-2xl border-2 border-amber-400/40 backdrop-blur-xl overflow-hidden ring-1 ring-white/10">
        {/* Subtle Ambient Glow Background */}
        <div className="absolute -top-16 -right-16 w-36 h-36 bg-amber-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-16 -left-16 w-36 h-36 bg-blue-600/20 rounded-full blur-3xl pointer-events-none" />

        {/* Top Controls: Pro Badge & Close/Minimize Button */}
        <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 font-black text-[11px] tracking-wide shadow-md">
              <Crown className="w-3.5 h-3.5 fill-current" />
              {isSignedIn ? 'MEMBER SPECIAL DEAL' : 'SPECIAL LAUNCH OFFER'}
            </span>
            <span className="text-[11px] font-bold text-amber-400 bg-amber-950/60 px-2 py-0.5 rounded-full border border-amber-500/30">
              Save 98%
            </span>
          </div>

          <button
            onClick={handleDismiss}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
            title="Minimize"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Title & Value Proposition */}
        <div className="mb-4">
          <h4 className="text-base sm:text-lg font-black tracking-tight text-white flex items-center gap-1.5">
            {isSignedIn ? (
              <span>Hi {firstName || 'Engineer'}, Upgrade to KernelCV Pro</span>
            ) : (
              <span>Pass Fortune 500 Screening with Pro</span>
            )}
            <Sparkles className="w-4 h-4 text-amber-400 fill-current animate-pulse flex-shrink-0" />
          </h4>
          <p className="text-xs text-slate-300 mt-1 leading-relaxed">
            {isSignedIn ? (
              <span>Your free account (<strong className="text-amber-300">{session?.user?.email}</strong>) is ready to unlock 10 Ivy templates & AST diagnostics.</span>
            ) : (
              <span>Upgrade your resume with battle-tested ATS templates, custom fonts, and vector exports.</span>
            )}
          </p>
        </div>

        {/* 4 Core Value Benefits */}
        <div className="grid grid-cols-2 gap-2.5 mb-5 text-xs">
          <div className="flex items-start gap-2 bg-slate-800/80 p-2.5 rounded-xl border border-slate-700/60">
            <ShieldCheck className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-white text-[11px]">7 Pro Templates</p>
              <p className="text-[10px] text-slate-400">Strict ATS Single-Column</p>
            </div>
          </div>

          <div className="flex items-start gap-2 bg-slate-800/80 p-2.5 rounded-xl border border-slate-700/60">
            <Sliders className="w-4 h-4 text-blue-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-white text-[11px]">Color Psychology</p>
              <p className="text-[10px] text-slate-400">8 Curated Palettes & Fonts</p>
            </div>
          </div>

          <div className="flex items-start gap-2 bg-slate-800/80 p-2.5 rounded-xl border border-slate-700/60">
            <Download className="w-4 h-4 text-purple-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-white text-[11px]">Word, PDF & JSON</p>
              <p className="text-[10px] text-slate-400">Direct Local Saving</p>
            </div>
          </div>

          <div className="flex items-start gap-2 bg-slate-800/80 p-2.5 rounded-xl border border-slate-700/60">
            <FileCheck2 className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-white text-[11px]">ATS Score 90+</p>
              <p className="text-[10px] text-slate-400">Real-Time Keyword Audit</p>
            </div>
          </div>
        </div>

        {/* Pricing & Callout Button */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-slate-800">
          <div className="flex items-baseline gap-2 self-start sm:self-auto">
            <span className="text-2xl font-black text-amber-400 tracking-tight">₹9</span>
            <span className="text-xs text-slate-500 line-through">₹499</span>
            <span className="text-[10px] font-bold text-emerald-400 bg-emerald-950/60 px-1.5 py-0.5 rounded border border-emerald-800/60">
              One-Time · Lifetime
            </span>
          </div>

          {/* Differentiated CTA Button */}
          <button
            onClick={handleOpenCheckout}
            className="w-full sm:w-auto relative group overflow-hidden px-5 py-3 rounded-2xl bg-gradient-to-r from-amber-400 via-orange-500 to-amber-500 hover:from-amber-500 hover:to-orange-600 text-slate-950 font-black text-xs tracking-wide shadow-xl shadow-amber-500/25 hover:shadow-amber-500/40 hover:scale-[1.03] active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer border border-amber-300"
          >
            {/* Shimmer Sweep Animation */}
            <span className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-white/40 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-out" />

            <Crown className="w-4 h-4 fill-slate-950 text-slate-950 group-hover:rotate-12 transition-transform" />
            <span className="relative z-10 text-slate-950 font-black">
              {isSignedIn ? 'Upgrade Account (₹9)' : 'Unlock Pro (₹9)'}
            </span>
            <ArrowRight className="w-4 h-4 text-slate-950 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>

        {/* Micro-Trust Footer */}
        <p className="text-[10px] text-center text-slate-400 mt-3">
          🔒 Secure UPI / Cards · Instant Activation · No Recurring Subscriptions
        </p>
      </div>
    </aside>
  )
}
