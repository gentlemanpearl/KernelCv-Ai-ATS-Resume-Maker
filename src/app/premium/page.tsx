'use client'

import React from 'react'
import Link from 'next/link'
import { Navbar } from '@/components/Navbar'
import { Footer } from '@/components/Footer'
import { PricingCard } from '@/components/premium/PricingCard'
import { PremiumBadge } from '@/components/premium/PremiumBadge'
import { useSubscription } from '@/contexts/SubscriptionContext'
import {
  Crown,
  CheckCircle2,
  FileCheck2,
  Sliders,
  Sparkles,
  Lock,
  ArrowRight,
  ShieldCheck,
  Zap,
  Star,
  Home,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'

export default function PremiumPage() {
  const { isPremium } = useSubscription()

  const featureComparison = [
    {
      feature: 'Resume Templates',
      free: '3 Basic Templates',
      pro: 'All 10 Templates (7 ATS-Optimized Pro)',
      proHighlight: true,
    },
    {
      feature: 'ATS Score Checker & Audit',
      free: 'Basic score only',
      pro: 'Full 4-Pillar Breakdown & Actionable Fixes',
      proHighlight: true,
    },
    {
      feature: 'Custom Typography (8 Fonts)',
      free: 'Standard Sans only',
      pro: 'Inter, Merriweather, Georgia, Outfit, etc.',
      proHighlight: true,
    },
    {
      feature: 'Custom Colors & Accent Palette',
      free: 'Blue & Gray only',
      pro: '6 Curated Palettes + Custom Hex Picker',
      proHighlight: false,
    },
    {
      feature: 'Drag & Drop Section Reordering',
      free: 'Fixed section order',
      pro: 'Full live reordering on canvas',
      proHighlight: false,
    },
    {
      feature: 'Profile Headshot Uploader',
      free: 'No photo support',
      pro: 'Upload + ATS-Hide toggle mode',
      proHighlight: false,
    },
    {
      feature: 'Export Formats',
      free: 'PDF only',
      pro: 'High-Res PDF, Word (.DOCX), and JSON',
      proHighlight: false,
    },
    {
      feature: 'AI Summary & Bullet Generator',
      free: 'Supported (Gemini)',
      pro: 'Priority Gemini processing',
      proHighlight: false,
    },
  ]

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-20">
        {/* Value Proposition Header */}
        <div className="text-center max-w-3xl mx-auto mb-12">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-700/60 text-xs font-bold mb-4 shadow-sm">
            <Crown className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 fill-current" />
            <span>UNLIMITED LIFETIME ACCESS · JUST ₹9</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-black text-slate-900 dark:text-white tracking-tight leading-tight">
            Supercharge Your Job Search with{' '}
            <span className="bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 bg-clip-text text-transparent">
              KernelCV Pro
            </span>
          </h1>

          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 mt-4 leading-relaxed">
            Get instant access to 7 ATS-engineered templates, advanced visual customization (fonts, colors, section ordering),
            and live ATS score checking for just <strong>₹9 (one-time payment)</strong>.
          </p>
        </div>

        {/* Pricing Card Section */}
        <div className="max-w-2xl mx-auto mb-16">
          <PricingCard />
        </div>

        {/* Feature Comparison Table */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">Free vs. Pro (₹9) Comparison</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">See exactly what unlocks with your ₹9 upgrade</p>
            </div>
            <div className="flex items-center gap-2">
              <Link href="/">
                <button
                  type="button"
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border-2 border-slate-300 dark:border-slate-700 hover:border-blue-600 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-bold text-xs shadow-xs transition-all cursor-pointer"
                >
                  <Home className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                  <span>Home</span>
                </button>
              </Link>
              <Link href="/builder">
                <button
                  type="button"
                  className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 !text-white font-bold text-xs shadow-sm transition-all cursor-pointer"
                >
                  <span className="!text-white">Builder</span>
                  <ArrowRight className="w-3.5 h-3.5 !text-white" />
                </button>
              </Link>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 text-xs font-bold uppercase tracking-wider">
                  <th className="py-3 px-4">Feature</th>
                  <th className="py-3 px-4">Free Plan</th>
                  <th className="py-3 px-4 text-amber-700 dark:text-amber-300 bg-amber-50/50 dark:bg-amber-950/40 rounded-t-xl">
                    <span className="flex items-center gap-1.5">
                      <Crown className="w-3.5 h-3.5 fill-current text-amber-500 dark:text-amber-400" />
                      <span>Pro Plan (₹9)</span>
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {featureComparison.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50 transition-colors">
                    <td className="py-3.5 px-4 font-semibold text-slate-800 dark:text-slate-100">{row.feature}</td>
                    <td className="py-3.5 px-4 text-slate-500 dark:text-slate-300">{row.free}</td>
                    <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-emerald-300 bg-amber-50/30 dark:bg-amber-950/20">
                      <span className="flex items-center gap-1.5 text-emerald-800 dark:text-emerald-300">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                        <span>{row.pro}</span>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  )
}

