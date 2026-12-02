'use client'

import React, { useState } from 'react'
import { useResume } from '@/contexts/ResumeContext'
import { useSubscription } from '@/contexts/SubscriptionContext'
import { PremiumBadge } from './PremiumBadge'
import {
  Type,
  Palette,
  Camera,
  GripVertical,
  Lock,
  Eye,
  EyeOff,
  RotateCcw,
  Sparkles,
  Check,
  UploadCloud,
  Sliders,
  Brain,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core'
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'

// 1. Sortable Section Item Component for drag-and-drop
interface SortableItemProps {
  id: string
  label: string
  index: number
  isLocked: boolean
  onLockClick: () => void
}

function SortableSectionItem({ id, label, index, isLocked, onLockClick }: SortableItemProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 20 : 1,
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`flex items-center justify-between p-2.5 rounded-xl border-2 transition-all ${
        isDragging
          ? 'bg-blue-50 border-blue-500 shadow-lg'
          : 'bg-white border-slate-200 hover:border-slate-300'
      }`}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          {...attributes}
          {...listeners}
          className="cursor-grab active:cursor-grabbing text-slate-400 hover:text-slate-700 p-1 rounded hover:bg-slate-100 flex-shrink-0"
          title="Drag to reorder"
          disabled={isLocked}
        >
          <GripVertical className="w-4 h-4" />
        </button>
        <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold flex items-center justify-center flex-shrink-0">
          {index + 1}
        </span>
        <span className="text-xs font-bold text-slate-900 truncate">{label}</span>
      </div>

      {isLocked && (
        <button
          onClick={onLockClick}
          className="flex items-center gap-1 text-[10px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full border border-amber-300 flex-shrink-0 ml-2"
        >
          <Lock className="w-2.5 h-2.5 text-amber-600" />
          <span>Locked (₹9)</span>
        </button>
      )}
    </div>
  )
}

export function CustomizationPanel() {
  const { state, updateTemplateSettings, updatePersonalInfo } = useResume()
  const { isPremium, openUpgradeModal } = useSubscription()
  const { resume } = state
  const settings = resume.templateSettings || {
    template: 'classic',
    colorScheme: 'blue',
    fontSize: 'base',
    fontFamily: 'sans',
    layout: 'single',
    showDividers: true,
    showIcons: true,
    compactMode: false,
    convertToBullets: true,
    bulletStyle: 'dot',
    showPhoto: false,
  }

  const [activeTab, setActiveTab] = useState<'fonts' | 'colors' | 'photo' | 'sections'>('colors')

  // Setup DnD sensors
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  const defaultSections = [
    { id: 'summary', label: 'Professional Summary' },
    { id: 'experience', label: 'Work Experience' },
    { id: 'education', label: 'Education' },
    { id: 'skills', label: 'Skills & Competencies' },
    { id: 'projects', label: 'Projects & Portfolio' },
  ]

  const [sectionsOrder, setSectionsOrder] = useState<string[]>(
    settings.sectionOrder && settings.sectionOrder.length > 0
      ? settings.sectionOrder
      : defaultSections.map((s) => s.id)
  )

  const fontOptions = [
    { id: 'Inter, sans-serif', name: 'Inter (Modern Sans)', preview: 'Clean tech & startup standard' },
    { id: 'Roboto, sans-serif', name: 'Roboto (Google Standard)', preview: 'Geometric and hyper-legible' },
    { id: 'Merriweather, serif', name: 'Merriweather (Executive)', preview: 'Prestigious serif for managers' },
    { id: '"Times New Roman", Times, serif', name: 'Times New Roman (Academic)', preview: 'Conservative 100% ATS score' },
    { id: 'Georgia, serif', name: 'Georgia (Editorial)', preview: 'Warm, human & professional' },
    { id: '"Plus Jakarta Sans", sans-serif', name: 'Plus Jakarta Sans (Nordic)', preview: 'Sleek design hierarchy' },
    { id: 'Outfit, sans-serif', name: 'Outfit (Vanguard)', preview: 'Bold and contemporary' },
    { id: 'ui-monospace, monospace', name: 'Monospace (Code Focus)', preview: 'Software Engineers & SREs' },
  ]

  // COLOR PSYCHOLOGY THEMES - High perception palettes
  const colorPalettes = [
    { 
      name: 'Trustworthy Blue', 
      meaning: 'Calm · Reliable · Approachable', 
      primary: '#2563eb', 
      accent: '#3b82f6', 
      heading: '#1e3a8a',
      tag: 'Tech / Corporate'
    },
    { 
      name: 'Formal Slate & Grey', 
      meaning: 'Authoritative · Elegant · Balanced', 
      primary: '#1e293b', 
      accent: '#475569', 
      heading: '#0f172a',
      tag: 'Executive / Finance'
    },
    { 
      name: 'Harmonious Green', 
      meaning: 'Healthy · Balanced · Sustainable', 
      primary: '#059669', 
      accent: '#10b981', 
      heading: '#064e3b',
      tag: 'Healthcare / Science'
    },
    { 
      name: 'Creative Purple', 
      meaning: 'Luxurious · Imaginative · Sophisticated', 
      primary: '#7c3aed', 
      accent: '#a855f7', 
      heading: '#581c87',
      tag: 'Design / Product'
    },
    { 
      name: 'Energetic Crimson', 
      meaning: 'Bold · Assertive · Passionate', 
      primary: '#dc2626', 
      accent: '#ef4444', 
      heading: '#991b1b',
      tag: 'Sales / Marketing'
    },
    { 
      name: 'Confident Orange', 
      meaning: 'Enthusiastic · Warm · High-Energy', 
      primary: '#ea580c', 
      accent: '#f97316', 
      heading: '#9a3412',
      tag: 'Startups / Media'
    },
    { 
      name: 'Traditional Brown', 
      meaning: 'Grounded · Dependable · Stable', 
      primary: '#78350f', 
      accent: '#b45309', 
      heading: '#451a03',
      tag: 'Legal / Consulting'
    },
    { 
      name: 'Modern Teal', 
      meaning: 'Clear · Focused · Innovative', 
      primary: '#0d9488', 
      accent: '#14b8a6', 
      heading: '#134e4a',
      tag: 'Engineering / Ops'
    },
  ]

  const handleFontChange = (fontFamily: string) => {
    if (!isPremium) {
      openUpgradeModal()
      return
    }
    updateTemplateSettings({ ...settings, fontFamily })
  }

  const handlePaletteSelect = (palette: (typeof colorPalettes)[0]) => {
    if (!isPremium) {
      openUpgradeModal()
      return
    }
    updateTemplateSettings({
      ...settings,
      customColor: palette.primary,
      accentColor: palette.accent,
      headingColor: palette.heading,
    })
  }

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!isPremium) {
      openUpgradeModal()
      return
    }
    const file = e.target.files?.[0]
    if (file) {
      const reader = new FileReader()
      reader.onload = (event) => {
        const photoUrl = event.target?.result as string
        updatePersonalInfo({
          ...(resume.personalInfo || { firstName: '', lastName: '', email: '' }),
          photoUrl,
          showPhoto: true,
        })
        updateTemplateSettings({
          ...settings,
          photoUrl,
          showPhoto: true,
        })
      }
      reader.readAsDataURL(file)
    }
  }

  const togglePhotoVisibility = () => {
    if (!isPremium) {
      openUpgradeModal()
      return
    }
    const nextVal = !(settings.showPhoto ?? false)
    updateTemplateSettings({ ...settings, showPhoto: nextVal })
    if (resume.personalInfo) {
      updatePersonalInfo({ ...resume.personalInfo, showPhoto: nextVal })
    }
  }

  const handleDragEnd = (event: any) => {
    if (!isPremium) {
      openUpgradeModal()
      return
    }
    const { active, over } = event
    if (active && over && active.id !== over.id) {
      const oldIndex = sectionsOrder.indexOf(active.id)
      const newIndex = sectionsOrder.indexOf(over.id)
      const newOrder = arrayMove(sectionsOrder, oldIndex, newIndex)
      setSectionsOrder(newOrder)
      updateTemplateSettings({
        ...settings,
        sectionOrder: newOrder,
      })
    }
  }

  const tabs = [
    { id: 'colors' as const, label: 'Colors', icon: Palette },
    { id: 'fonts' as const, label: 'Fonts', icon: Type },
    { id: 'sections' as const, label: 'Sections', icon: GripVertical },
    { id: 'photo' as const, label: 'Photo', icon: Camera },
  ]

  return (
    <div className="space-y-4">
      {/* Status banner */}
      <div className="p-3 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-slate-800/90 dark:to-indigo-950/60 border border-blue-200/80 dark:border-indigo-700/50 rounded-xl flex items-center justify-between">
        <div className="flex items-center gap-2 min-w-0">
          <div className="p-1.5 bg-blue-600 text-white rounded-lg shadow-xs flex-shrink-0">
            <Sliders className="w-3.5 h-3.5" />
          </div>
          <div className="min-w-0">
            <h4 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5 truncate">
              <span>Styles Engine</span>
              <PremiumBadge text="₹9 PRO" size="xs" />
            </h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-300 truncate">Color psychology & layout</p>
          </div>
        </div>

        {!isPremium && (
          <button
            onClick={() => openUpgradeModal()}
            className="text-[11px] font-extrabold !text-white bg-blue-600 hover:bg-blue-700 px-2.5 py-1 rounded-lg shadow-xs transition-all whitespace-nowrap ml-2 flex-shrink-0 cursor-pointer"
          >
            Unlock ₹9
          </button>
        )}
      </div>

      {/* Tabs Bar - 1 Row, Zero Horizontal Scroll */}
      <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700">
        {tabs.map((tab) => {
          const Icon = tab.icon
          const isActive = activeTab === tab.id
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 min-w-0 flex items-center justify-center gap-1.5 py-2 px-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                isActive
                  ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-300 shadow-sm border border-slate-200/80 dark:border-slate-700'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-white/50 dark:hover:bg-slate-700/60'
              }`}
            >
              <Icon className="w-3.5 h-3.5 flex-shrink-0" />
              <span className="truncate">{tab.label}</span>
              {!isPremium && <Lock className="w-2.5 h-2.5 text-amber-600 dark:text-amber-400 flex-shrink-0" />}
            </button>
          )
        })}
      </div>

      {/* Tab Panels */}
      <div className="space-y-4">
        {/* ================= 1. COLOR PSYCHOLOGY TAB ================= */}
        {activeTab === 'colors' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <label className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                  <Brain className="w-3.5 h-3.5 text-blue-600" />
                  <span>Color Psychology</span>
                </label>
                <p className="text-[11px] text-slate-500">
                  Perception palettes for recruiter evaluation
                </p>
              </div>
              {!isPremium && (
                <span className="text-[10px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full flex items-center gap-1 border border-amber-300">
                  <Lock className="w-2.5 h-2.5 text-amber-600" /> ₹9 Pro
                </span>
              )}
            </div>

            {/* Single column stacked list - zero truncation */}
            <div className="flex flex-col gap-2">
              {colorPalettes.map((palette) => {
                const isSelected = settings.customColor === palette.primary
                return (
                  <button
                    key={palette.name}
                    onClick={() => handlePaletteSelect(palette)}
                    className={`w-full p-2.5 rounded-xl border-2 text-left bg-white dark:bg-slate-900 transition-all hover:shadow-xs relative flex items-center gap-3 group ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50/40 dark:bg-blue-950/50 ring-2 ring-blue-100 dark:ring-blue-500/40'
                        : 'border-slate-200 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600'
                    }`}
                  >
                    {/* Swatch Trio */}
                    <div className="flex -space-x-1.5 flex-shrink-0 p-1 bg-slate-50 rounded-lg border border-slate-200/80">
                      <div
                        className="w-5 h-5 rounded-full border-2 border-white shadow-xs"
                        style={{ backgroundColor: palette.primary }}
                        title="Primary Color"
                      />
                      <div
                        className="w-5 h-5 rounded-full border-2 border-white shadow-xs"
                        style={{ backgroundColor: palette.accent }}
                        title="Accent Color"
                      />
                      <div
                        className="w-5 h-5 rounded-full border-2 border-white shadow-xs"
                        style={{ backgroundColor: palette.heading }}
                        title="Heading Color"
                      />
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1 mb-0.5">
                        <span className="text-xs font-bold text-slate-900 group-hover:text-blue-600 transition-colors truncate">
                          {palette.name}
                        </span>
                        <span className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 flex-shrink-0 whitespace-nowrap">
                          {palette.tag}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 leading-tight">
                        {palette.meaning}
                      </p>
                    </div>

                    {/* Selected checkmark or Pro lock */}
                    {isSelected ? (
                      <div className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center flex-shrink-0 shadow-xs">
                        <Check className="w-3 h-3 stroke-[3]" />
                      </div>
                    ) : !isPremium ? (
                      <div className="flex-shrink-0 text-slate-400 group-hover:text-amber-600 transition-colors">
                        <Lock className="w-3.5 h-3.5" />
                      </div>
                    ) : null}
                  </button>
                )
              })}
            </div>

            {/* Custom Hex Color */}
            <div className="pt-3 border-t border-slate-200">
              <label className="text-xs font-bold text-slate-800 mb-2 block">Custom Accent Hex</label>
              <div className="flex items-center gap-2.5">
                <input
                  type="color"
                  value={settings.customColor || '#2563eb'}
                  onChange={(e) => {
                    if (!isPremium) return openUpgradeModal()
                    updateTemplateSettings({ ...settings, customColor: e.target.value })
                  }}
                  className="w-9 h-9 rounded-lg cursor-pointer border-2 border-slate-300 p-0.5 bg-white flex-shrink-0"
                />
                <input
                  type="text"
                  value={settings.customColor || '#2563eb'}
                  onChange={(e) => {
                    if (!isPremium) return openUpgradeModal()
                    updateTemplateSettings({ ...settings, customColor: e.target.value })
                  }}
                  placeholder="#2563eb"
                  className="text-xs font-mono font-bold uppercase px-2.5 py-1.5 border-2 border-slate-300 rounded-lg w-24"
                />
                <span className="text-[11px] text-slate-500 font-medium">Applied to resume accents</span>
              </div>
            </div>
          </div>
        )}

        {/* ================= 2. FONTS TAB ================= */}
        {activeTab === 'fonts' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-black uppercase tracking-wider text-slate-800">
                Typography Selection
              </label>
              {!isPremium && (
                <span className="text-[10px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full flex items-center gap-1 border border-amber-300">
                  <Lock className="w-2.5 h-2.5 text-amber-600" /> ₹9 Pro
                </span>
              )}
            </div>

            {/* Single column stacked font cards */}
            <div className="flex flex-col gap-2">
              {fontOptions.map((font) => {
                const isSelected = settings.fontFamily === font.id
                return (
                  <button
                    key={font.id}
                    onClick={() => handleFontChange(font.id)}
                    className={`w-full p-2.5 rounded-xl border-2 text-left transition-all relative flex items-center justify-between gap-3 group ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50/40 ring-2 ring-blue-100'
                        : 'border-slate-200 hover:border-slate-300 bg-white hover:shadow-xs'
                    }`}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="text-sm font-bold text-slate-900 group-hover:text-blue-600 transition-colors" style={{ fontFamily: font.id }}>
                          {font.name}
                        </span>
                      </div>
                      <span className="text-xs text-slate-500 block truncate">
                        {font.preview}
                      </span>
                    </div>

                    {isSelected ? (
                      <div className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center flex-shrink-0">
                        <Check className="w-3 h-3 stroke-[3]" />
                      </div>
                    ) : !isPremium ? (
                      <div className="flex items-center gap-1 text-[10px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full border border-amber-300 flex-shrink-0">
                        <Lock className="w-2.5 h-2.5 text-amber-600" />
                        <span>₹9</span>
                      </div>
                    ) : null}
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {/* ================= 3. SECTIONS REORDER TAB ================= */}
        {activeTab === 'sections' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <label className="text-xs font-black uppercase tracking-wider text-slate-800">
                  Section Order
                </label>
                <p className="text-[11px] text-slate-500">Drag items to change flow on canvas</p>
              </div>
              {!isPremium && (
                <span className="text-[10px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full flex items-center gap-1 border border-amber-300">
                  <Lock className="w-2.5 h-2.5 text-amber-600" /> ₹9 Pro
                </span>
              )}
            </div>

            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
              <SortableContext items={sectionsOrder} strategy={verticalListSortingStrategy}>
                <div className="space-y-2">
                  {sectionsOrder.map((sectionId, idx) => {
                    const found = defaultSections.find((s) => s.id === sectionId)
                    return (
                      <SortableSectionItem
                        key={sectionId}
                        id={sectionId}
                        index={idx}
                        label={found?.label || sectionId}
                        isLocked={!isPremium}
                        onLockClick={openUpgradeModal}
                      />
                    )
                  })}
                </div>
              </SortableContext>
            </DndContext>
          </div>
        )}

        {/* ================= 4. PHOTO & ATS TAB ================= */}
        {activeTab === 'photo' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <label className="text-xs font-black uppercase tracking-wider text-slate-800">
                  Headshot & ATS Settings
                </label>
                <p className="text-[11px] text-slate-500">
                  Toggle photo visibility for ATS compliance
                </p>
              </div>
              {!isPremium && (
                <span className="text-[10px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full flex items-center gap-1 border border-amber-300">
                  <Lock className="w-2.5 h-2.5 text-amber-600" /> ₹9 Pro
                </span>
              )}
            </div>

            <div className="flex items-center gap-3.5 p-3.5 bg-slate-50 rounded-xl border-2 border-slate-200">
              <div className="w-14 h-14 rounded-full bg-slate-200 flex items-center justify-center overflow-hidden border-2 border-white shadow-xs flex-shrink-0">
                {settings.photoUrl ? (
                  <img src={settings.photoUrl} alt="Profile" className="w-full h-full object-cover" />
                ) : (
                  <Camera className="w-5 h-5 text-slate-500" />
                )}
              </div>

              <div className="flex-1 space-y-2 min-w-0">
                <div className="flex flex-wrap gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 !text-white rounded-lg text-xs font-bold cursor-pointer transition-colors shadow-xs">
                    <UploadCloud className="w-3.5 h-3.5 !text-white" />
                    <span className="!text-white">Upload</span>
                    <input type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} />
                  </label>

                  {settings.photoUrl && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={togglePhotoVisibility}
                      className="text-xs gap-1.5 font-bold h-7 px-2.5"
                    >
                      {settings.showPhoto ? (
                        <>
                          <EyeOff className="w-3.5 h-3.5 text-amber-600" /> Hide Photo
                        </>
                      ) : (
                        <>
                          <Eye className="w-3.5 h-3.5 text-emerald-600" /> Show Photo
                        </>
                      )}
                    </Button>
                  )}
                </div>

                <p className="text-[10px] text-slate-500 font-medium">
                  *ATS parsers recommend omitting photos for blind screening.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
