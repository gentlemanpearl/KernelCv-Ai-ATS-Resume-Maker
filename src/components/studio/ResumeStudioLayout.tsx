'use client'

import React, { useState } from 'react'
import { useResume } from '@/contexts/ResumeContext'
import { useSubscription } from '@/contexts/SubscriptionContext'
import { RESUME_TEMPLATES } from '@/lib/templates-data'
import { TemplateGallery } from '@/components/premium/TemplateGallery'
import { CustomizationPanel } from '@/components/premium/CustomizationPanel'
import { ATSScoreChecker } from '@/components/premium/ATSScoreChecker'
import { PricingCard } from '@/components/premium/PricingCard'
import { ResumePreview } from '@/components/preview/ResumePreview'
import { ExportDropdown } from '@/components/export/ExportDropdown'
import {
  LayoutTemplate,
  Sliders,
  FileCheck2,
  Crown,
  Download,
  ZoomIn,
  ZoomOut,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import Link from 'next/link'
import { computeA4PageAllocation, compactTemplateSettings } from '@/lib/a4-page-allocator'
import { ThemeToggle } from '@/components/ui/ThemeToggle'

interface ResumeStudioLayoutProps {
  onBackToBuilder?: () => void
  onExport?: () => void
  resumeRef?: React.RefObject<HTMLDivElement | null>
}

export function ResumeStudioLayout({ onBackToBuilder, onExport, resumeRef }: ResumeStudioLayoutProps) {
  const { state, updateTemplateSettings } = useResume()
  const { isPremium, openUpgradeModal } = useSubscription()
  const { resume } = state

  const [activeTool, setActiveTool] = useState<'templates' | 'customize' | 'ats' | 'pricing'>('templates')
  const [zoomLevel, setZoomLevel] = useState<number>(100)
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(false)

  const currentTemplate = RESUME_TEMPLATES.find((t) => t.id === resume.template) || RESUME_TEMPLATES[0]
  const pageAllocation = computeA4PageAllocation(resume, resume.templateSettings)

  const toolTabs = [
    { id: 'templates', label: 'Templates', icon: LayoutTemplate, count: '10' },
    { id: 'customize', label: 'Styles', icon: Sliders, isPro: true },
    { id: 'ats', label: 'ATS Score', icon: FileCheck2, isPro: true },
    { id: 'pricing', label: 'Pro (₹9)', icon: Crown, highlight: !isPremium },
  ]

  return (
    <div className="flex flex-col h-screen min-h-[600px] bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 overflow-hidden font-sans transition-colors">
      {/* 1. TOP TOOLBAR - Fully responsive, zero clipping */}
      <header className="h-14 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-3 sm:px-4 flex items-center justify-between gap-2 flex-shrink-0 z-30 shadow-xs min-w-0">
        {/* Left: Brand + Back to Form + Title */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-shrink">
          <Link href="/" className="flex items-center gap-1.5 pr-2.5 border-r border-slate-200 dark:border-slate-800 flex-shrink-0 hover:opacity-80 transition-opacity" title="KernelCV Home">
            <div className="w-7 h-7 rounded-lg bg-blue-600 flex items-center justify-center text-white font-black text-xs shadow-xs">
              K
            </div>
            <span className="font-extrabold text-xs text-slate-900 dark:text-white tracking-tight hidden sm:inline">
              Kernel<span className="text-blue-600 dark:text-blue-400">CV</span>
            </span>
          </Link>

          {onBackToBuilder ? (
            <Button
              variant="outline"
              size="sm"
              onClick={onBackToBuilder}
              className="text-xs font-semibold gap-1.5 h-8 text-slate-700 px-2.5 sm:px-3 flex-shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Back to Form</span>
              <span className="sm:hidden">Back</span>
            </Button>
          ) : (
            <Link href="/builder">
              <Button variant="outline" size="sm" className="text-xs font-semibold gap-1.5 h-8 text-slate-700 px-2.5 sm:px-3 flex-shrink-0">
                <ArrowLeft className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Builder</span>
                <span className="sm:hidden">Back</span>
              </Button>
            </Link>
          )}

          <div className="h-4 w-px bg-slate-200 hidden sm:block flex-shrink-0" />

          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xs font-bold text-slate-900 truncate max-w-[110px] sm:max-w-[170px] md:max-w-[210px]">
              {resume.title || `${resume.personalInfo?.firstName || 'My'} Resume`}
            </span>
            <span className="text-[10px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded border border-slate-200 hidden lg:inline flex-shrink-0">
              Template: {currentTemplate.name}
            </span>
          </div>
        </div>

        {/* Center: A4 Page Frame Budget & Zoom Controls (Hidden on narrow screens to prevent right cutoff) */}
        <div className="hidden xl:flex items-center gap-3 flex-shrink-0">
          {/* A4 Memory Frame Budget Indicator */}
          <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs">
            <span className="text-[10px] uppercase font-mono font-extrabold text-slate-500">A4 Budget</span>
            <div className="w-16 bg-slate-200 h-2 rounded-full overflow-hidden flex">
              <div
                className={`h-full transition-all duration-300 ${
                  pageAllocation.isOverflowing
                    ? 'bg-rose-500'
                    : pageAllocation.usagePercentage > 85
                    ? 'bg-amber-500'
                    : 'bg-emerald-500'
                }`}
                style={{ width: `${Math.min(100, pageAllocation.usagePercentage)}%` }}
              />
            </div>
            <span
              className={`font-mono font-bold text-[11px] ${
                pageAllocation.isOverflowing ? 'text-rose-600' : 'text-slate-700'
              }`}
            >
              {pageAllocation.usagePercentage}%
            </span>

            {pageAllocation.isOverflowing && (
              <button
                type="button"
                onClick={() => {
                  const baseSettings: any = resume.templateSettings || {
                    template: resume.template || 'default_v1',
                    colorScheme: 'blue',
                    fontSize: 'base',
                    fontFamily: 'sans',
                    layout: 'single',
                    showDividers: true,
                    showIcons: true,
                    compactMode: false,
                    convertToBullets: true,
                    bulletStyle: 'dot',
                  }
                  updateTemplateSettings(compactTemplateSettings(baseSettings))
                }}
                className="ml-1 text-[10px] font-extrabold bg-rose-100 hover:bg-rose-200 text-rose-800 px-2 py-0.5 rounded border border-rose-300 transition-all flex items-center gap-1 shadow-xs"
                title="Defragment and compact vertical spacing to fit onto 1 page"
              >
                <span>⚡ Auto-Compact</span>
              </button>
            )}
          </div>

          {/* Zoom Controls */}
          <div className="hidden 2xl:flex items-center gap-2 bg-slate-100 dark:bg-slate-800 rounded-lg p-1 border border-slate-200 dark:border-slate-700">
            <button
              onClick={() => setZoomLevel((z) => Math.max(50, z - 10))}
              className="p-1 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded hover:bg-white dark:hover:bg-slate-700 transition-colors cursor-pointer"
              title="Zoom Out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="text-xs font-mono font-medium text-slate-700 dark:text-slate-200 px-2 select-none">{zoomLevel}%</span>
            <button
              onClick={() => setZoomLevel((z) => Math.min(150, z + 10))}
              className="p-1 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded hover:bg-white dark:hover:bg-slate-700 transition-colors cursor-pointer"
              title="Zoom In"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setZoomLevel(100)}
              className="text-[10px] font-bold text-slate-500 dark:text-slate-300 hover:text-slate-800 dark:hover:text-white px-1.5 py-0.5 rounded hover:bg-white dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
              Reset
            </button>
          </div>
        </div>

        {/* Right: Pro Pill & Export Dropdown (Always visible, ml-auto & flex-shrink-0) */}
        <div className="flex items-center gap-2 sm:gap-2.5 flex-shrink-0 ml-auto">
          {!isPremium ? (
            <button
              onClick={() => openUpgradeModal()}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 text-slate-950 font-bold text-xs rounded-full shadow-xs hover:scale-105 active:scale-95 transition-all flex-shrink-0 whitespace-nowrap"
            >
              <Crown className="w-3.5 h-3.5 fill-current" />
              <span>Unlock Pro (₹9)</span>
            </button>
          ) : (
            <div className="flex items-center gap-1.5 px-2.5 py-1 bg-emerald-100 text-emerald-800 font-bold text-xs rounded-full border border-emerald-300 flex-shrink-0 whitespace-nowrap">
              <Crown className="w-3.5 h-3.5 text-amber-500 fill-current" />
              <span>PRO ACTIVE</span>
            </div>
          )}

          <ThemeToggle size="sm" />

          <div className="flex-shrink-0">
            <ExportDropdown resumeRef={resumeRef} />
          </div>
        </div>
      </header>

      {/* 2. BODY: LEFT SIDEBAR + CENTRAL LIVE CANVAS */}
      <div className="flex flex-1 overflow-hidden relative">
        {/* Left Icon Rail */}
        <div className="w-16 bg-slate-900 text-slate-300 flex flex-col items-center py-3 gap-2 flex-shrink-0 z-20 shadow-md">
          {toolTabs.map((tab) => {
            const Icon = tab.icon
            const isActive = activeTool === tab.id
            return (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTool(tab.id as any)
                  setIsSidebarCollapsed(false)
                }}
                className={`w-12 h-12 flex flex-col items-center justify-center rounded-xl text-[10px] font-semibold transition-all ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800'
                } ${tab.highlight ? 'relative text-amber-400 font-bold' : ''}`}
                title={tab.label}
              >
                <div className="relative">
                  <Icon className="w-5 h-5 mb-0.5" />
                  {tab.isPro && !isPremium && (
                    <Crown className="w-2.5 h-2.5 text-amber-400 fill-current absolute -top-1 -right-1" />
                  )}
                </div>
                <span className="text-[10px] truncate max-w-[48px]">{tab.label}</span>
              </button>
            )
          })}
        </div>

        {/* Sliding Sub-panel Drawer */}
        {!isSidebarCollapsed && (
          <aside className="w-84 sm:w-96 lg:w-[410px] bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 overflow-y-auto flex-shrink-0 z-10 p-3.5 sm:p-4 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100 dark:border-slate-800">
                <h3 className="font-bold text-slate-900 dark:text-white text-sm capitalize flex items-center gap-1.5">
                  {activeTool === 'templates' && <LayoutTemplate className="w-4 h-4 text-blue-600" />}
                  {activeTool === 'customize' && <Sliders className="w-4 h-4 text-indigo-600" />}
                  {activeTool === 'ats' && <FileCheck2 className="w-4 h-4 text-emerald-600" />}
                  {activeTool === 'pricing' && <Crown className="w-4 h-4 text-amber-500 fill-current" />}
                  {activeTool === 'templates' && 'Templates Gallery'}
                  {activeTool === 'customize' && 'Design & Styles'}
                  {activeTool === 'ats' && 'ATS Score & Diagnostics'}
                  {activeTool === 'pricing' && 'KernelCV Pro (₹9)'}
                </h3>

                <button
                  onClick={() => setIsSidebarCollapsed(true)}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  title="Collapse side panel"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
              </div>

              {/* Drawer Content Switcher */}
              {activeTool === 'templates' && (
                <div className="space-y-4">
                  <p className="text-xs text-slate-500">
                    Choose from 10 professionally formatted templates. Click any template to apply immediately.
                  </p>
                  <TemplateGallery compact={true} />
                </div>
              )}

              {activeTool === 'customize' && (
                <div className="space-y-4">
                  <CustomizationPanel />
                </div>
              )}

              {activeTool === 'ats' && (
                <div className="space-y-4">
                  <ATSScoreChecker />
                </div>
              )}

              {activeTool === 'pricing' && (
                <div className="space-y-4">
                  <PricingCard />
                </div>
              )}
            </div>
          </aside>
        )}

        {/* Toggle Collapse Pill when collapsed */}
        {isSidebarCollapsed && (
          <button
            onClick={() => setIsSidebarCollapsed(false)}
            className="absolute left-16 top-4 z-20 p-2 bg-white dark:bg-slate-900 rounded-r-xl border border-l-0 border-slate-200 dark:border-slate-700 shadow-md text-slate-700 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer"
            title="Expand tool panel"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        )}

        {/* 3. CENTRAL LIVE A4 CANVAS */}
        <main className="flex-1 bg-slate-200/80 dark:bg-slate-950 overflow-y-auto p-4 sm:p-8 flex justify-center items-start">
          <div
            className="transition-transform duration-200 origin-top shadow-2xl bg-white-keep rounded-sm overflow-hidden"
            style={{
              transform: `scale(${zoomLevel / 100})`,
              width: '210mm',
              minHeight: '297mm',
              boxSizing: 'border-box',
            }}
          >
            {/* Live Resume Preview */}
            <div ref={resumeRef} className="w-full min-h-[297mm]">
              <ResumePreview />
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}
