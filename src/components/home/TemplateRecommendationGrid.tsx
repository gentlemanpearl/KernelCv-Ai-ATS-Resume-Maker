'use client'

import React from 'react'
import Link from 'next/link'
import { Check, Star, ArrowRight, ShieldCheck, Sparkles, GraduationCap, Code, Palette, Briefcase, Building2 } from 'lucide-react'

interface TemplateRecommendation {
  id: string
  name: string
  subtitle: string
  targetUser: string
  userIcon: React.ElementType
  badge: string
  description: string
  atsScore: number
  traits: string[]
  accentColor: string
}

const RECOMMENDATIONS: TemplateRecommendation[] = [
  {
    id: 'default_v1',
    name: 'Clean Professional',
    subtitle: 'Standard Single-Column',
    targetUser: 'Student / Fresher',
    userIcon: GraduationCap,
    badge: 'Fresher Favorite',
    description: 'One-page layout with education and academic projects emphasized. High spacing clarity.',
    atsScore: 98,
    traits: ['Education & Coursework first', 'Clean single-column flow', 'Project highlights', 'Zero graphics clutter'],
    accentColor: '#2563eb'
  },
  {
    id: 'tech_minimalist',
    name: 'Tech Minimal',
    subtitle: 'Silicon Valley Developer Format',
    targetUser: 'Software Developer',
    userIcon: Code,
    badge: 'Tech Standard',
    description: 'Skills grid, GitHub / portfolio links, and measurable technical impact metrics.',
    atsScore: 99,
    traits: ['Categorized tech stack', 'GitHub deep links', 'Dense metric-driven bullets', 'Tailored for Greenhouse & Lever'],
    accentColor: '#0ea5e9'
  },
  {
    id: 'nordic_clean',
    name: 'Portfolio-First',
    subtitle: 'Design & Product Caliber',
    targetUser: 'Designer / Creator',
    userIcon: Palette,
    badge: 'Visual Minimalist',
    description: 'Visual case study summaries, live project URLs, and restrained modern color accents.',
    atsScore: 94,
    traits: ['Project showcase area', 'Live case study links', 'Elegant typography', '100% OCR parseable'],
    accentColor: '#475569'
  },
  {
    id: 'corporate_leader',
    name: 'Executive Leader',
    subtitle: 'C-Suite & Director Caliber',
    targetUser: 'Senior Professional',
    userIcon: Briefcase,
    badge: 'Executive',
    description: 'Emphasis on leadership accomplishments, P&L growth, and conservative typography.',
    atsScore: 97,
    traits: ['Leadership metrics & scale', 'Revenue & impact indicators', 'Distinguished serif hierarchy', 'Board-ready structure'],
    accentColor: '#1e40af'
  },
  {
    id: 'classic',
    name: 'ATS-Safe Classic',
    subtitle: 'Corporate Heritage Format',
    targetUser: 'Corporate Job Seeker',
    userIcon: Building2,
    badge: 'Highest ATS Pass',
    description: 'Single-column, standard headings, no decorative elements. Battle-tested for Fortune 500.',
    atsScore: 99,
    traits: ['Pure text hierarchy', 'Zero tables or textboxes', 'Standard section headers', 'Universal Workday parsing'],
    accentColor: '#18181b'
  }
]

export function TemplateRecommendationGrid() {
  return (
    <section id="template-gallery" className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-bold uppercase tracking-wider mb-3">
            <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
            Curated For Every Role
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            Choose the Best Template For Your Career Stage
          </h2>
          <p className="mt-4 text-base sm:text-lg text-slate-600">
            Every template is built with selectable text, standard headings, and single-column reading order to ensure 100% ATS compliance.
          </p>
        </div>

        {/* 5-Column / Responsive Recommendation Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
          {RECOMMENDATIONS.map((tmpl) => {
            const Icon = tmpl.userIcon
            return (
              <div
                key={tmpl.id}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200 hover:border-blue-500 bg-white hover:shadow-xl transition-all duration-300 p-5 hover:-translate-y-1 relative"
              >
                {/* Header / Target Role Pill */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 text-xs font-bold">
                      <Icon className="w-3.5 h-3.5 text-blue-600" />
                      {tmpl.targetUser}
                    </span>
                    <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full flex items-center gap-1">
                      <Check className="w-3 h-3 text-emerald-600" />
                      {tmpl.atsScore}% ATS
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                    {tmpl.name}
                  </h3>
                  <p className="text-xs font-medium text-slate-500 mb-3">{tmpl.subtitle}</p>

                  <p className="text-xs text-slate-600 leading-relaxed mb-4">
                    {tmpl.description}
                  </p>

                  {/* Bullet checklist */}
                  <ul className="space-y-1.5 mb-6 border-t border-slate-100 pt-3">
                    {tmpl.traits.map((trait, i) => (
                      <li key={i} className="text-[11px] text-slate-600 flex items-start gap-1.5">
                        <Check className="w-3 h-3 text-blue-500 flex-shrink-0 mt-0.5" />
                        <span>{trait}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Card Action */}
                <Link href={`/builder?template=${tmpl.id}`} className="block w-full">
                  <button
                    type="button"
                    className="w-full py-2.5 px-3 rounded-xl bg-slate-50 group-hover:bg-blue-600 text-slate-700 group-hover:text-white font-bold text-xs border border-slate-200 group-hover:border-blue-600 flex items-center justify-center gap-1.5 transition-all shadow-xs"
                  >
                    <span>Use Template</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </button>
                </Link>
              </div>
            )
          })}
        </div>

        {/* Bottom Banner */}
        <div className="mt-12 bg-slate-50 border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-blue-600 text-white flex items-center justify-center flex-shrink-0 shadow-md">
              <Sparkles className="w-6 h-6 !text-white" />
            </div>
            <div>
              <h4 className="text-base font-bold text-slate-900">
                Want custom colors, fonts & instant ATS scoring?
              </h4>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                Switch between all templates inside the builder anytime with one click.
              </p>
            </div>
          </div>
          <Link href="/builder">
            <button
              type="button"
              className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-md shadow-blue-500/25 flex items-center gap-2 transition-all hover:scale-105 whitespace-nowrap"
            >
              <span>Start Building Free</span>
              <ArrowRight className="w-4 h-4 !text-white" />
            </button>
          </Link>
        </div>
      </div>
    </section>
  )
}
