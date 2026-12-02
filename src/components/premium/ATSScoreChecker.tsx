'use client'

import React, { useState } from 'react'
import { useResume } from '@/contexts/ResumeContext'
import { useSubscription } from '@/contexts/SubscriptionContext'
import { RESUME_TEMPLATES } from '@/lib/templates-data'
import { PremiumBadge } from './PremiumBadge'
import {
  CheckCircle2,
  AlertTriangle,
  Lightbulb,
  Sparkles,
  Lock,
  RefreshCw,
  TrendingUp,
  FileCheck2,
  FileSearch,
  BookOpen,
  Layout,
  Check,
  Terminal,
  Cpu,
  Code2,
  Download,
  ShieldCheck,
  Zap,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { analyzeResumeForAts } from '@/lib/ats-algorithm'
import { mergeSkillsIntoSelected } from '@/data/skillsDatabase'
import { runCompilerDiagnostics, compileResumeAst } from '@/lib/ats-compiler'
import { atsKeywordCache } from '@/lib/lru-cache'
import { DEFAULT_RESUME_SECTIONS } from '@/lib/storage'
import { Resume } from '@/types'

export function ATSScoreChecker() {
  const { state, updateSelectedSkills } = useResume()
  const { isPremium, openUpgradeModal } = useSubscription()
  const { resume } = state
  const [targetJobTitle, setTargetJobTitle] = useState('')
  const [activeSubTab, setActiveSubTab] = useState<'tips' | 'strengths' | 'compiler'>('tips')

  // When personal info is empty, evaluate sample resume for authentic preview
  const hasUserContent = Boolean(resume.personalInfo?.firstName || resume.personalInfo?.lastName)

  const samplePersonalInfo = {
    firstName: 'Alex',
    lastName: 'Rivers',
    title: 'Principal Software Engineer & Cloud Architect',
    email: 'alex.rivers@kernelcv.io',
    phone: '+1 (555) 234-5678',
    location: 'San Francisco, CA',
    website: 'https://alexrivers.dev',
    linkedin: 'https://linkedin.com/in/alexrivers',
    github: 'https://github.com/alexrivers',
    summary: DEFAULT_RESUME_SECTIONS.summary,
  }

  const effectiveResume: Resume = !hasUserContent
    ? {
        ...resume,
        title: resume.title || 'Principal Software Engineer Resume',
        personalInfo: samplePersonalInfo,
        experiences: DEFAULT_RESUME_SECTIONS.experiences,
        education: DEFAULT_RESUME_SECTIONS.education,
        skills: DEFAULT_RESUME_SECTIONS.skills,
        technicalSkills: DEFAULT_RESUME_SECTIONS.technicalSkills,
        selectedSkills: DEFAULT_RESUME_SECTIONS.selectedSkills,
        projects: DEFAULT_RESUME_SECTIONS.projects,
      }
    : resume

  // Current template metadata
  const currentTemplate = RESUME_TEMPLATES.find((t) => t.id === resume.template) || RESUME_TEMPLATES[0]
  const diagnostics = runCompilerDiagnostics(effectiveResume)
  const cacheStats = atsKeywordCache.getStats()

  // Calculate live ATS score metrics using the ATS analysis engine
  const calculateATS = () => {
    const analysis = analyzeResumeForAts(effectiveResume, targetJobTitle)
    const formatting = Math.min(25, analysis.categories.formatting.score + (currentTemplate.atsFriendly ? 3 : 0))
    const keywords = analysis.categories.skills.score
    const headings = analysis.categories.experience.score
    const readability = Math.min(25, analysis.categories.contactInfo.score + analysis.categories.education.score)

    const suggestions = analysis.recommendations.map((r) => ({
      id: r.id,
      category: r.title,
      message: r.description,
      impact: r.priority.toLowerCase(),
    }))

    const strengths: string[] = [
      ...analysis.categories.formatting.feedback,
      ...analysis.categories.experience.feedback.filter((f) => f.includes('Strong') || f.includes('Excellent') || f.includes('record')),
      ...analysis.categories.skills.feedback.filter((f) => f.includes('Comprehensive') || f.includes('verified')),
    ]

    const totalScore = analysis.overallScore

    return {
      overallScore: totalScore,
      breakdown: {
        formatting: Math.round(formatting),
        keywords: Math.round(keywords),
        headings: Math.round(headings),
        readability: Math.round(readability),
      },
      strengths: strengths.length > 0 ? strengths : ['Standard ATS-compatible text hierarchy.'],
      suggestions,
      recommendedSkills: analysis.recommendedSkills,
    }
  }

  const evaluation = calculateATS()

  return (
    <div className="space-y-3.5">
      {/* 1. Header Card - Compact, high-density */}
      <div className="bg-white rounded-xl border border-slate-200 p-3.5 shadow-xs space-y-3">
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
          <div className="flex items-center gap-1.5 min-w-0">
            <div className="p-1.5 bg-emerald-100 text-emerald-700 rounded-lg flex-shrink-0">
              <FileCheck2 className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <span>ATS Score Checker</span>
                <PremiumBadge size="xs" text="PRO" />
              </h3>
              <p className="text-[10px] text-slate-500 truncate">
                {hasUserContent ? 'Real-time candidate profile audit' : 'Evaluating preview profile'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-shrink-0">
            <span className="text-[10px] font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md border border-slate-200">
              {currentTemplate.name}
            </span>
          </div>
        </div>

        {/* 2. Main Score Gauge + 4 Pillars (Integrated Horizontal Cockpit) */}
        <div className="flex items-center gap-3 bg-gradient-to-br from-slate-50 to-blue-50/40 dark:from-slate-800/80 dark:to-slate-900 p-3 rounded-xl border border-slate-200/80 dark:border-slate-700">
          {/* Circular Score Gauge */}
          <div className="relative flex items-center justify-center flex-shrink-0">
            <svg className="w-20 h-20 transform -rotate-90">
              <circle
                cx="40"
                cy="40"
                r="32"
                className="stroke-slate-200 dark:stroke-slate-700"
                strokeWidth="7"
                fill="transparent"
              />
              <circle
                cx="40"
                cy="40"
                r="32"
                className={`${
                  evaluation.overallScore >= 85
                    ? 'stroke-emerald-500'
                    : evaluation.overallScore >= 70
                    ? 'stroke-amber-500'
                    : 'stroke-rose-500'
                } transition-all duration-700 ease-out`}
                strokeWidth="7"
                strokeDasharray={2 * Math.PI * 32}
                strokeDashoffset={2 * Math.PI * 32 * (1 - evaluation.overallScore / 100)}
                strokeLinecap="round"
                fill="transparent"
              />
            </svg>
            <div className="absolute flex flex-col items-center justify-center">
              <span className="text-xl font-black text-slate-900 leading-none">
                {evaluation.overallScore}
              </span>
              <span className="text-[8px] font-extrabold text-slate-500 uppercase tracking-wider mt-0.5">
                / 100
              </span>
            </div>
          </div>

          {/* 4 Pillars Mini-Bars */}
          <div className="flex-1 space-y-1.5 min-w-0">
            {/* Formatting */}
            <div>
              <div className="flex justify-between text-[10px] font-bold text-slate-700 mb-0.5">
                <span className="truncate flex items-center gap-1">
                  <Layout className="w-3 h-3 text-blue-600 flex-shrink-0" /> Formatting
                </span>
                <span className="font-mono text-slate-900">{evaluation.breakdown.formatting}/25</span>
              </div>
              <div className="w-full bg-slate-200/80 dark:bg-slate-700/80 rounded-full h-1.5">
                <div
                  className="bg-blue-600 h-1.5 rounded-full transition-all duration-500"
                  style={{ width: `${(evaluation.breakdown.formatting / 25) * 100}%` }}
                />
              </div>
            </div>

            {/* Keywords */}
            <div>
              <div className="flex justify-between text-[10px] font-bold text-slate-700 mb-0.5">
                <span className="truncate flex items-center gap-1">
                  <FileSearch className="w-3 h-3 text-indigo-600 flex-shrink-0" /> Keywords
                </span>
                <span className="font-mono text-slate-900">{evaluation.breakdown.keywords}/25</span>
              </div>
              <div className="w-full bg-slate-200/80 dark:bg-slate-700/80 rounded-full h-1.5">
                <div
                  className="bg-indigo-600 h-1.5 rounded-full transition-all duration-500"
                  style={{ width: `${(evaluation.breakdown.keywords / 25) * 100}%` }}
                />
              </div>
            </div>

            {/* Headings */}
            <div>
              <div className="flex justify-between text-[10px] font-bold text-slate-700 mb-0.5">
                <span className="truncate flex items-center gap-1">
                  <FileCheck2 className="w-3 h-3 text-emerald-600 flex-shrink-0" /> Headings
                </span>
                <span className="font-mono text-slate-900">{evaluation.breakdown.headings}/25</span>
              </div>
              <div className="w-full bg-slate-200/80 dark:bg-slate-700/80 rounded-full h-1.5">
                <div
                  className="bg-emerald-600 h-1.5 rounded-full transition-all duration-500"
                  style={{ width: `${(evaluation.breakdown.headings / 25) * 100}%` }}
                />
              </div>
            </div>

            {/* Readability */}
            <div>
              <div className="flex justify-between text-[10px] font-bold text-slate-700 mb-0.5">
                <span className="truncate flex items-center gap-1">
                  <BookOpen className="w-3 h-3 text-amber-600 flex-shrink-0" /> Metrics
                </span>
                <span className="font-mono text-slate-900">{evaluation.breakdown.readability}/25</span>
              </div>
              <div className="w-full bg-slate-200/80 dark:bg-slate-700/80 rounded-full h-1.5">
                <div
                  className="bg-amber-600 h-1.5 rounded-full transition-all duration-500"
                  style={{ width: `${(evaluation.breakdown.readability / 25) * 100}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Sub-Tabs Toggle - Optimization Tips, Strengths, Compiler AST */}
      <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700">
        <button
          onClick={() => setActiveSubTab('tips')}
          className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1 cursor-pointer ${
            activeSubTab === 'tips'
              ? 'bg-white dark:bg-slate-900 text-amber-800 dark:text-amber-300 shadow-xs border border-slate-200/80 dark:border-slate-700'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
          <span>Tips ({evaluation.suggestions.length})</span>
        </button>

        <button
          onClick={() => setActiveSubTab('strengths')}
          className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1 cursor-pointer ${
            activeSubTab === 'strengths'
              ? 'bg-white dark:bg-slate-900 text-emerald-800 dark:text-emerald-300 shadow-xs border border-slate-200/80 dark:border-slate-700'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
          <span>Strengths ({evaluation.strengths.length})</span>
        </button>

        <button
          onClick={() => setActiveSubTab('compiler')}
          className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1 cursor-pointer ${
            activeSubTab === 'compiler'
              ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-300 shadow-xs border border-slate-200/80 dark:border-slate-700'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Terminal className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
          <span>AST ({diagnostics.length})</span>
        </button>
      </div>

      {/* 4. Sub-Tab Panels */}
      {/* Tab A: Actionable Tips */}
      {activeSubTab === 'tips' && (
        <div className="space-y-2.5">
          {evaluation.suggestions.length === 0 ? (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2 text-xs text-emerald-800 font-medium">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span>Perfect! No critical ATS errors detected in this resume.</span>
            </div>
          ) : (
            evaluation.suggestions.map((item) => (
              <div
                key={item.id}
                className="p-3 bg-amber-50/70 border border-amber-200/90 rounded-xl flex items-start gap-2.5 text-xs text-amber-950"
              >
                <Lightbulb className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <span className="font-bold uppercase tracking-wider text-[10px] text-amber-800 truncate">
                      {item.category}
                    </span>
                    <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-amber-200/80 text-amber-900 flex-shrink-0">
                      {item.impact}
                    </span>
                  </div>
                  <p className="text-[11px] text-amber-900/90 leading-relaxed">{item.message}</p>
                </div>
              </div>
            ))
          )}

          {evaluation.recommendedSkills.length > 0 && (
            <div className="p-3 bg-indigo-50/70 dark:bg-indigo-950/45 border border-indigo-200 dark:border-indigo-800/60 rounded-xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-indigo-950 dark:text-indigo-200 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                  Recommended Skills
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const skillNames = evaluation.recommendedSkills.map((s) => s.skill)
                    updateSelectedSkills(mergeSkillsIntoSelected(resume.selectedSkills, skillNames))
                  }}
                  className="text-[10px] font-bold bg-indigo-600 hover:bg-indigo-700 !text-white px-2 py-0.5 rounded transition-colors cursor-pointer"
                >
                  + Add to Resume
                </button>
              </div>
              <div className="flex flex-wrap gap-1">
                {evaluation.recommendedSkills.map((rec) => (
                  <span key={rec.skill} className="text-[10px] font-semibold bg-white dark:bg-slate-800 text-indigo-700 dark:text-indigo-200 px-2 py-0.5 rounded border border-indigo-200 dark:border-indigo-700/70" title={rec.reason}>
                    {rec.skill}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab B: Verified Strengths */}
      {activeSubTab === 'strengths' && (
        <div className="space-y-2">
          {evaluation.strengths.map((str, index) => (
            <div
              key={index}
              className="p-2.5 bg-emerald-50/60 border border-emerald-200/70 rounded-xl flex items-start gap-2.5 text-xs text-emerald-950"
            >
              <Check className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
              <p className="text-[11px] leading-relaxed">{str}</p>
            </div>
          ))}
        </div>
      )}

      {/* Tab C: KernelCV AST Compiler Diagnostics & Linter */}
      {activeSubTab === 'compiler' && (
        <div className="bg-slate-900 text-slate-100 rounded-xl p-3.5 shadow-md border border-slate-800 space-y-3">
          {/* Header */}
          <div className="space-y-2 pb-2.5 border-b border-slate-800">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Terminal className="w-4 h-4 text-emerald-400" />
                <h4 className="font-mono font-bold text-xs text-white">AST Linter Diagnostics</h4>
              </div>
              <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-800">
                v2026.1
              </span>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-mono text-slate-400 bg-slate-800 px-2 py-0.5 rounded border border-slate-700 flex items-center gap-1">
                <Cpu className="w-3 h-3 text-blue-400" />
                <span>LRU: {cacheStats.size}/{cacheStats.capacity}</span>
              </span>

              <button
                type="button"
                onClick={() => {
                  const ast = compileResumeAst(effectiveResume)
                  const blob = new Blob([JSON.stringify(ast, null, 2)], { type: 'application/json' })
                  const url = URL.createObjectURL(blob)
                  const a = document.createElement('a')
                  a.href = url
                  a.download = `${effectiveResume.personalInfo?.firstName || 'KernelCV'}_ATS_AST.json`
                  a.click()
                  URL.revokeObjectURL(url)
                }}
                className="text-[10px] font-mono font-bold px-2 py-0.5 bg-blue-600 hover:bg-blue-500 text-white rounded flex items-center gap-1 transition-all shadow-xs"
                title="Export ATS Abstract Syntax Tree in JSON"
              >
                <Code2 className="w-3 h-3" />
                <span>Export AST</span>
              </button>
            </div>
          </div>

          {/* Diagnostics Item List */}
          {diagnostics.length === 0 ? (
            <div className="p-2.5 bg-emerald-950/60 border border-emerald-800/80 rounded-lg flex items-center gap-2 text-[11px] text-emerald-300 font-mono">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
              <span>0 Compiler Warnings: All nodes strictly comply with ATS parsing rules.</span>
            </div>
          ) : (
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {diagnostics.map((diag, idx) => (
                <div
                  key={`${diag.code}-${idx}`}
                  className={`p-2.5 rounded-lg border text-[11px] font-mono flex items-start gap-2 ${
                    diag.severity === 'error'
                      ? 'bg-rose-950/40 border-rose-800/70 text-rose-200'
                      : diag.severity === 'warning'
                      ? 'bg-amber-950/40 border-amber-800/70 text-amber-200'
                      : 'bg-slate-800/60 border-slate-700 text-slate-300'
                  }`}
                >
                  <span
                    className={`text-[9px] font-bold px-1.5 py-0.5 rounded uppercase flex-shrink-0 mt-0.5 ${
                      diag.severity === 'error'
                        ? 'bg-rose-900 text-rose-300 border border-rose-700'
                        : diag.severity === 'warning'
                        ? 'bg-amber-900 text-amber-300 border border-amber-700'
                        : 'bg-slate-700 text-slate-300'
                    }`}
                  >
                    [{diag.code}]
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-slate-100">{diag.message}</p>
                    <p className="text-[10px] opacity-80 mt-0.5">&rarr; Remedy: {diag.remedy}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
