'use client'

import React from 'react'
import Link from 'next/link'
import { Navbar } from '@/components/Navbar'
import { Footer } from '@/components/Footer'
import { TemplateGallery } from '@/components/premium/TemplateGallery'
import { PricingCard } from '@/components/premium/PricingCard'
import { PremiumBadge } from '@/components/premium/PremiumBadge'
import { useSubscription } from '@/contexts/SubscriptionContext'
import { ArrowLeft, Sparkles, ShieldCheck, Crown, ArrowRight, Home } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useRouter } from 'next/navigation'

export default function TemplatesPage() {
  const router = useRouter()
  const { isPremium, openUpgradeModal } = useSubscription()

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-16">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-600 bg-blue-50 px-2.5 py-1 rounded-full border border-blue-200">
                Professional Gallery
              </span>
              <PremiumBadge size="sm" showText text="PRO · ₹9" variant="gold" />
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              Resume Template Library
            </h1>
            <p className="text-sm sm:text-base text-slate-600 mt-2 max-w-2xl">
              Select from 10 professionally formatted templates. All 7 paid templates feature single-column,
              strict ATS-parseable layouts designed to pass Fortune 500 applicant screening.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link href="/">
              <button
                type="button"
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl border-2 border-slate-300 hover:border-blue-600 bg-white hover:bg-slate-50 text-slate-800 font-bold text-sm shadow-xs transition-all hover:scale-105"
              >
                <Home className="w-4 h-4 text-blue-600" />
                <span>Home</span>
              </button>
            </Link>
            <Link href="/builder">
              <button
                type="button"
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 !text-white font-bold text-sm shadow-md shadow-blue-500/20 transition-all hover:scale-105"
              >
                <span className="!text-white">Go to Builder</span>
                <ArrowRight className="w-4 h-4 !text-white" />
              </button>
            </Link>
          </div>
        </div>

        {/* Gallery */}
        <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-sm mb-12">
          <TemplateGallery
            onSelectTemplate={(template) => {
              router.push('/builder')
            }}
          />
        </div>

        {/* Dedicated Pricing Section */}
        <div className="max-w-3xl mx-auto">
          <PricingCard />
        </div>
      </main>

      <Footer />
    </div>
  )
}
