'use client'

import React, { useState } from 'react'
import { RESUME_TEMPLATES } from '@/lib/templates-data'
import { ResumeTemplate, TemplateCategory } from '@/types/template'
import { useResume } from '@/contexts/ResumeContext'
import { useSubscription } from '@/contexts/SubscriptionContext'
import { PremiumBadge } from './PremiumBadge'
import { TemplateCardPreview } from './TemplateCardPreview'
import { TemplatePreviewModal } from './TemplatePreviewModal'
import { Check, Crown, Eye, Sparkles, Filter, CheckCircle2, ShieldCheck } from 'lucide-react'

interface TemplateGalleryProps {
  onSelectTemplate?: (template: ResumeTemplate) => void
  onPreviewTemplate?: (template: ResumeTemplate) => void
  className?: string
  compact?: boolean
}

export function TemplateGallery({
  onSelectTemplate,
  onPreviewTemplate,
  className = '',
  compact = false,
}: TemplateGalleryProps) {
  const { state, setTemplate, updateTemplateSettings } = useResume()
  const { isPremium, openUpgradeModal } = useSubscription()
  const { resume } = state

  const [activeCategory, setActiveCategory] = useState<TemplateCategory>('all')
  const [hoveredTemplateId, setHoveredTemplateId] = useState<string | null>(null)
  const [previewingTemplate, setPreviewingTemplate] = useState<ResumeTemplate | null>(null)

  const activeTemplateId = resume.template || 'default_v1'

  const filteredTemplates = RESUME_TEMPLATES.filter((template) => {
    if (activeCategory === 'free') return !template.isPremium
    if (activeCategory === 'premium') return template.isPremium
    if (activeCategory === 'ats') return template.atsBaselineScore >= 90
    return true
  })

  const handleTemplateClick = (template: ResumeTemplate) => {
    if (template.isPremium && !isPremium) {
      openUpgradeModal(template)
      return
    }

    setTemplate(template.id)

    // Sync template styles if configured
    if (template.styles) {
      updateTemplateSettings({
        template: template.id,
        colorScheme: resume.templateSettings?.colorScheme || 'blue',
        fontSize: template.styles.fontSize || 'base',
        fontFamily: template.styles.fontFamily || 'sans',
        layout: 'single',
        showDividers: true,
        showIcons: true,
        compactMode: false,
        convertToBullets: true,
        bulletStyle: 'dot',
        customColor: template.styles.primaryColor,
        accentColor: template.styles.accentColor,
        headingColor: template.styles.headingColor,
      })
    }

    if (onSelectTemplate) {
      onSelectTemplate(template)
    }
  }

  return (
    <div className={`${compact ? 'space-y-3' : 'space-y-6'} ${className}`}>
      {/* Category Filter Tabs */}
      <div className={`flex ${compact ? 'flex-col gap-2' : 'flex-col sm:flex-row sm:items-center justify-between gap-4'} pb-2 border-b border-slate-200`}>
        <div className={`flex items-center gap-1 overflow-x-auto p-1 bg-slate-100 rounded-xl ${compact ? 'w-full' : ''}`}>
          {[
            { id: 'all', label: 'All (10)' },
            { id: 'free', label: 'Free (3)' },
            { id: 'premium', label: '👑 Pro (7)' },
            { id: 'ats', label: '⚡ 90+ ATS' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveCategory(tab.id as TemplateCategory)}
              className={`${compact ? 'px-2.5 py-1 text-[11px]' : 'px-3.5 py-1.5 text-xs'} rounded-lg font-bold whitespace-nowrap transition-all duration-200 ${
                activeCategory === tab.id
                  ? 'bg-white text-slate-900 shadow-sm border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {!compact && (
          <div className="flex items-center gap-2 text-xs text-slate-600 font-medium">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>All 7 Pro templates strictly ATS single-column parse safe</span>
          </div>
        )}
      </div>

      {/* Grid of 10 Templates */}
      <div className={compact ? 'grid grid-cols-1 gap-3.5' : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6'}>
        {filteredTemplates.map((template) => {
          const isSelected = activeTemplateId === template.id
          const isLocked = template.isPremium && !isPremium

          return (
            <div
              key={template.id}
              onMouseEnter={() => setHoveredTemplateId(template.id)}
              onMouseLeave={() => setHoveredTemplateId(null)}
              onClick={() => handleTemplateClick(template)}
              className={`group relative flex flex-col rounded-2xl border-2 transition-all duration-300 cursor-pointer overflow-hidden bg-white shadow-sm hover:shadow-xl hover:-translate-y-1 ${
                isSelected
                  ? 'border-blue-600 ring-4 ring-blue-100 shadow-md'
                  : isLocked
                  ? 'border-slate-200 hover:border-amber-400'
                  : 'border-slate-200 hover:border-blue-500'
              }`}
            >
              {/* Thumbnail / Real Mini Resume Preview */}
              <div className={`relative ${compact ? 'aspect-[16/11]' : 'aspect-[3/4]'} w-full bg-slate-50 overflow-hidden border-b border-slate-200`}>
                {/* Real styled preview for each template */}
                <div className="absolute inset-0 transition-transform duration-300 group-hover:scale-[1.03]">
                  <TemplateCardPreview template={template} />
                </div>

                {/* Badges Overlay */}
                <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between z-10 pointer-events-none">
                  {/* ATS Score Badge */}
                  <span className="text-[10px] font-black bg-white/95 text-emerald-800 border-2 border-emerald-200 px-2.5 py-0.5 rounded-full shadow-md backdrop-blur-sm">
                    ATS {template.atsBaselineScore}
                  </span>

                  {/* Pro vs Free Badge */}
                  {template.isPremium ? (
                    <PremiumBadge size="xs" showText text="PRO · ₹9" variant="gold" />
                  ) : (
                    <span className="text-[10px] font-extrabold bg-slate-900 text-white px-2.5 py-0.5 rounded-full shadow-sm">
                      FREE
                    </span>
                  )}
                </div>

                {/* Selected Checkmark Indicator */}
                {isSelected && (
                  <div className="absolute inset-0 bg-blue-600/15 backdrop-blur-[1px] flex items-center justify-center z-10 pointer-events-none">
                    <div className="bg-blue-600 text-white p-2.5 rounded-full shadow-xl border-2 border-white">
                      <Check className="w-5 h-5 stroke-[3] !text-white" />
                    </div>
                  </div>
                )}

                {/* Hover Action Overlay with Preview & Apply Buttons */}
                <div className="absolute inset-0 bg-slate-950/60 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex flex-col items-center justify-center gap-2.5 p-4 text-center z-20">
                  {/* Quick Preview Button */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      setPreviewingTemplate(template)
                    }}
                    className="w-full max-w-[170px] py-2 px-3 rounded-xl bg-white/95 hover:bg-white text-slate-900 font-bold text-xs shadow-lg flex items-center justify-center gap-1.5 transition-all hover:scale-105"
                  >
                    <Eye className="w-3.5 h-3.5 text-blue-600" />
                    <span>Quick Preview</span>
                  </button>

                  {/* Apply or Unlock Button */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      handleTemplateClick(template)
                    }}
                    className={`w-full max-w-[170px] py-2 px-3 rounded-xl font-bold text-xs shadow-lg flex items-center justify-center gap-1.5 transition-all hover:scale-105 ${
                      isLocked
                        ? 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 text-white shadow-amber-500/25'
                        : isSelected
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                        : 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-500/25'
                    }`}
                  >
                    {isLocked ? (
                      <>
                        <Crown className="w-3.5 h-3.5 fill-current !text-white" />
                        <span className="!text-white">Unlock (₹9)</span>
                      </>
                    ) : isSelected ? (
                      <>
                        <Check className="w-3.5 h-3.5 !text-white" />
                        <span className="!text-white">Selected</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3.5 h-3.5 !text-white" />
                        <span className="!text-white">Apply Template</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Card Metadata Footer */}
              <div className="p-3.5 flex flex-col flex-1 justify-between bg-white">
                <div>
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <h3 className="font-bold text-slate-900 text-sm truncate">{template.name}</h3>
                    <span className="text-[10px] font-extrabold text-slate-600 uppercase tracking-wider flex-shrink-0 bg-slate-100 px-2 py-0.5 rounded">
                      {template.category}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">{template.description}</p>
                </div>

                <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] font-medium text-slate-600">
                  <span className="truncate max-w-[65%]">{template.recommendedFor[0]}</span>
                  {isLocked ? (
                    <span className="font-extrabold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                      ₹9 Lifetime
                    </span>
                  ) : (
                    <span className="font-bold text-emerald-700">Included Free</span>
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Full-Screen High-Resolution Template Preview Modal */}
      <TemplatePreviewModal
        template={previewingTemplate}
        isOpen={!!previewingTemplate}
        onClose={() => setPreviewingTemplate(null)}
        onSelect={(tpl) => {
          setPreviewingTemplate(null)
          handleTemplateClick(tpl)
        }}
        isPremiumUser={isPremium}
        onUpgrade={(tpl) => {
          setPreviewingTemplate(null)
          openUpgradeModal(tpl)
        }}
      />
    </div>
  )
}
