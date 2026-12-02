'use client'

import React from 'react'
import { ResumeTemplate } from '@/types/template'
import {
  X,
  CheckCircle2,
  ShieldCheck,
  Crown,
  Sparkles,
  ArrowRight,
  FileCheck2,
  Check,
} from 'lucide-react'
import { PremiumBadge } from './PremiumBadge'

interface TemplatePreviewModalProps {
  template: ResumeTemplate | null
  isOpen: boolean
  onClose: () => void
  onSelect: (template: ResumeTemplate) => void
  isPremiumUser: boolean
  onUpgrade: (template: ResumeTemplate) => void
}

export function TemplatePreviewModal({
  template,
  isOpen,
  onClose,
  onSelect,
  isPremiumUser,
  onUpgrade,
}: TemplatePreviewModalProps) {
  if (!isOpen || !template) return null

  const isLocked = template.isPremium && !isPremiumUser
  const primaryColor = template.styles?.primaryColor || '#1e293b'
  const accentColor = template.styles?.accentColor || '#2563eb'
  const fontFamily = template.styles?.fontFamily || 'Inter, sans-serif'

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 md:p-6 animate-fadeIn overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl sm:rounded-3xl shadow-2xl w-full max-w-4xl h-[86vh] max-h-[850px] flex flex-col overflow-hidden border border-slate-200 animate-slideUp m-auto flex-shrink-0"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 1. MODAL TOP TOOLBAR - ALWAYS PINNED */}
        <div className="p-3.5 sm:p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50/90 flex-shrink-0 z-10">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-2xl flex items-center justify-center text-white shadow-sm font-bold text-sm"
              style={{ backgroundColor: primaryColor }}
            >
              ATS
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-black text-slate-900">{template.name}</h3>
                {template.isPremium ? (
                  <PremiumBadge size="xs" showText text="PRO · ₹9" variant="gold" />
                ) : (
                  <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-slate-200 text-slate-800">
                    Free Tier
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500">{template.subtitle} · Category: {template.category}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors"
              title="Close preview"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 2. MAIN PREVIEW BODY - STRICTLY CONTAINED WITH SINGLE SCROLLBAR */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 md:p-8 bg-slate-100/80 flex justify-center items-start scrollbar-thin">
          {/* Simulated High-Res A4 Sheet */}
          <div
            className="w-full max-w-2xl bg-white rounded-xl shadow-lg border border-slate-200/90 p-6 sm:p-10 text-slate-800 space-y-6 my-2 transition-all"
            style={{ fontFamily }}
          >
            {/* Header */}
            <div className="border-b-2 pb-4" style={{ borderColor: `${primaryColor}30` }}>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight" style={{ color: primaryColor }}>
                {template.name === 'Scholar & Research' ? 'Dr. Aris Thorne, Ph.D.' : template.name === 'Fortune Executive' ? 'Richard W. Kensington' : 'Alexander Vance'}
              </h1>
              <p className="text-sm font-bold mt-1" style={{ color: accentColor }}>
                {template.recommendedFor[0]} · Fortune 500 Ready
              </p>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 mt-2 font-medium">
                <span>San Francisco, CA</span>
                <span>•</span>
                <span>alexander.vance@workmail.com</span>
                <span>•</span>
                <span>+1 (555) 234-5678</span>
                <span>•</span>
                <span>linkedin.com/in/alex-vance</span>
              </div>
            </div>

            {/* Professional Summary */}
            <div className="space-y-2">
              <h2
                className="text-xs font-black uppercase tracking-wider flex items-center gap-2"
                style={{ color: primaryColor }}
              >
                <span>Professional Summary</span>
                <span className="flex-1 h-px bg-slate-200" style={{ backgroundColor: `${primaryColor}25` }} />
              </h2>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                Accomplished {template.recommendedFor[0]} with 7+ years of verifiable experience delivering high-impact initiatives. Proven track record leading cross-functional teams, reducing operational bottlenecks by 35%, and managing critical stakeholder relationships across multi-million dollar portfolios.
              </p>
            </div>

            {/* Work Experience */}
            <div className="space-y-3">
              <h2
                className="text-xs font-black uppercase tracking-wider flex items-center gap-2"
                style={{ color: primaryColor }}
              >
                <span>Work Experience</span>
                <span className="flex-1 h-px bg-slate-200" style={{ backgroundColor: `${primaryColor}25` }} />
              </h2>

              <div className="space-y-3">
                <div>
                  <div className="flex items-center justify-between text-xs sm:text-sm font-bold">
                    <span style={{ color: primaryColor }}>Lead Principal Architect</span>
                    <span className="text-xs text-slate-500 font-mono">2021 – Present</span>
                  </div>
                  <div className="text-xs font-bold" style={{ color: accentColor }}>
                    Stripe / Global Infrastructure Hub · San Francisco, CA
                  </div>
                  <ul className="list-disc list-outside pl-4 text-xs text-slate-700 space-y-1 mt-1.5 leading-relaxed">
                    <li>Architected real-time transactional pipeline scaling to 15,000+ operations/sec with 99.99% availability.</li>
                    <li>Orchestrated cross-departmental migration saving $4.2M in annual cloud hosting compute costs.</li>
                    <li>Mentored 12 mid-level and junior engineers with 100% team retention rate over 24 consecutive months.</li>
                  </ul>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs sm:text-sm font-bold">
                    <span style={{ color: primaryColor }}>Senior Systems Consultant</span>
                    <span className="text-xs text-slate-500 font-mono">2018 – 2021</span>
                  </div>
                  <div className="text-xs font-bold" style={{ color: accentColor }}>
                    McKinsey & Company / Tech Practice · Boston, MA
                  </div>
                  <ul className="list-disc list-outside pl-4 text-xs text-slate-700 space-y-1 mt-1.5 leading-relaxed">
                    <li>Led operational review for 6 Fortune 500 enterprises, identifying average $12M annual efficiency opportunities.</li>
                    <li>Created automated testing suite reducing release defect escape rate by 44%.</li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Education & Certifications */}
            <div className="space-y-2">
              <h2
                className="text-xs font-black uppercase tracking-wider flex items-center gap-2"
                style={{ color: primaryColor }}
              >
                <span>Education & Credentials</span>
                <span className="flex-1 h-px bg-slate-200" style={{ backgroundColor: `${primaryColor}25` }} />
              </h2>
              <div className="flex items-center justify-between text-xs font-bold">
                <span style={{ color: primaryColor }}>Harvard University / UC Berkeley</span>
                <span className="text-slate-500 font-mono">2014 – 2018</span>
              </div>
              <p className="text-xs text-slate-600">Bachelor of Science in Computer Science & Economics · Magna Cum Laude</p>
            </div>

            {/* Skills Badges */}
            <div className="space-y-2">
              <h2
                className="text-xs font-black uppercase tracking-wider flex items-center gap-2"
                style={{ color: primaryColor }}
              >
                <span>Key Competencies</span>
                <span className="flex-1 h-px bg-slate-200" style={{ backgroundColor: `${primaryColor}25` }} />
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {['Strategic Planning', 'Distributed Systems', 'Cloud Architecture', 'Agile Leadership', 'P&L Optimization', 'Stakeholder Management', 'Python', 'TypeScript', 'SQL'].map((skill) => (
                  <span
                    key={skill}
                    className="text-xs font-bold px-2.5 py-1 rounded-md"
                    style={{ backgroundColor: `${accentColor}15`, color: primaryColor }}
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* 3. MODAL FOOTER ACTIONS - ALWAYS PINNED */}
        <div className="p-3.5 sm:p-5 border-t border-slate-200 bg-white flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4 flex-shrink-0 z-10">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800 bg-emerald-100 px-3 py-1 rounded-full border border-emerald-300">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>ATS Baseline Score: {template.atsBaselineScore}/100</span>
            </div>
            <span className="text-xs text-slate-500 hidden md:inline">Single-column parse-safe guarantee</span>
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <button
              onClick={onClose}
              className="w-full sm:w-auto px-4 py-2.5 rounded-xl border-2 border-slate-300 hover:border-slate-400 text-slate-800 font-bold text-xs sm:text-sm transition-all"
            >
              Cancel
            </button>

            {isLocked ? (
              <button
                onClick={() => onUpgrade(template)}
                className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-bold text-xs sm:text-sm shadow-md flex items-center justify-center gap-2 transition-all hover:scale-105"
              >
                <Crown className="w-4 h-4 fill-current" />
                <span>Unlock for ₹9 (Lifetime)</span>
              </button>
            ) : (
              <button
                onClick={() => onSelect(template)}
                className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 !text-white font-bold text-xs sm:text-sm shadow-md flex items-center justify-center gap-2 transition-all hover:scale-105"
              >
                <Check className="w-4 h-4 stroke-[3]" />
                <span className="!text-white">Use This Template</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

