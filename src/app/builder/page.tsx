'use client'

import React, { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useResume } from '@/contexts/ResumeContext'
import { useSubscription } from '@/contexts/SubscriptionContext'
import { useToast } from '@/contexts/ToastContext'
import { StepIndicator } from '@/components/StepIndicator'
import { PersonalInfoForm } from '@/components/forms/PersonalInfoForm'
import { ExperienceForm } from '@/components/forms/ExperienceForm'
import { EducationForm } from '@/components/forms/EducationForm'
import { TechnicalSkillsForm } from '@/components/forms/TechnicalSkillsForm'
import { ModernSkillsSelector } from '@/components/forms/ModernSkillsSelector'
import { ProjectsForm } from '@/components/forms/ProjectsForm'
import { ResumePreview } from '@/components/preview/ResumePreview'
import { TemplateSelector } from '@/components/TemplateSelector'
import { AdPlacement } from '@/components/AdPlacement'
import { AISuggestions } from '@/components/AISuggestions'
import { TemplateConfig } from '@/components/TemplateConfig'
import { ExportButtons } from '@/components/ExportButtons'
import { AIStatusBanner } from '@/components/AIStatusBanner'
import { ATSResumeGenerator } from '@/components/ATSResumeGenerator'
import { Step6Review } from '@/components/Step6Review'
import { ResumeStudioLayout } from '@/components/studio/ResumeStudioLayout'
import { ExportModal } from '@/components/export/ExportModal'
import { PremiumPromoBanner } from '@/components/premium/PremiumPromoBanner'
import { AnimatedNavButtons } from '@/components/ui/AnimatedNavButtons'
import { Footer } from '@/components/Footer'
import { Button } from '@/components/ui/Button'
import { IconButton } from '@/components/ui/IconButton'
import { ResponsiveActionBar } from '@/components/ResponsiveActionBar'
import { ResponsiveSidebar } from '@/components/ResponsiveSidebar'
import { Navbar } from '@/components/Navbar'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import Link from 'next/link'
import { ChevronLeft, ChevronRight, Download, Share2, Loader2, CheckCircle2, Menu, X, User, Briefcase, GraduationCap, Code, FolderOpen, Eye, EyeOff, Sparkles, Crown, Home } from 'lucide-react'

const steps = [
  { id: 1, title: 'Personal Info', description: 'Basic information', icon: User },
  { id: 2, title: 'Experience', description: 'Work history', icon: Briefcase },
  { id: 3, title: 'Education', description: 'Academic background', icon: GraduationCap },
  { id: 4, title: 'Skills', description: 'Professional skills', icon: Code },
  { id: 5, title: 'Projects', description: 'Portfolio projects', icon: FolderOpen },
  { id: 6, title: 'Preview', description: 'Review & export', icon: Eye },
]

export default function ResumeBuilder() {
  const { data: session } = useSession()
  const { state, setStep } = useResume()
  const { verifyAndUnlockOrder, openUpgradeModal } = useSubscription()
  const { showSuccess: showToastSuccess, showError } = useToast()
  const { currentStep, resume } = state
  const resumeRef = React.useRef<HTMLDivElement>(null)
  const [isTransitioning, setIsTransitioning] = useState(false)
  const [showSuccess, setShowSuccess] = useState(false)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [showPreview, setShowPreview] = useState(false)
  const [highestStepReached, setHighestStepReached] = useState(1)
  const [isStudioMode, setIsStudioMode] = useState(false)
  const [isExportModalOpen, setIsExportModalOpen] = useState(false)
  const [mobileTab, setMobileTab] = useState<'content' | 'design' | 'preview'>('content')

  // Real-Time Dynamic ATS Readiness Score calculated live from user input
  const dynamicAtsScore = React.useMemo(() => {
    let score = 25
    if (resume.personalInfo?.firstName && resume.personalInfo?.lastName) score += 15
    if (resume.personalInfo?.email) score += 10
    if (resume.personalInfo?.phone) score += 5
    if (resume.personalInfo?.title) score += 10
    if (resume.personalInfo?.summary && resume.personalInfo.summary.length > 40) score += 15
    if (resume.experiences && resume.experiences.length > 0) score += Math.min(20, resume.experiences.length * 10)
    const totalSkills = (resume.skills?.length || 0) + (resume.selectedSkills ? Object.keys(resume.selectedSkills).length * 2 : 0)
    if (totalSkills > 0) score += Math.min(15, totalSkills * 3)
    if (resume.education && resume.education.length > 0) score += 10
    if (resume.projects && resume.projects.length > 0) score += 10
    return Math.min(99, score)
  }, [resume])

  // Listen for ?mode=studio / ?studio=true and ?youpi_order= return redirects from YouPI-PG Portal
  useEffect(() => {
    if (typeof window === 'undefined') return
    const params = new URLSearchParams(window.location.search)
    if (params.get('mode') === 'studio' || params.get('studio') === 'true') {
      setIsStudioMode(true)
    }

    const returnedOrderId = params.get('youpi_order')?.trim()
    if (returnedOrderId) {
      params.delete('youpi_order')
      const cleanedQuery = params.toString()
      const cleanUrl = `${window.location.pathname}${cleanedQuery ? `?${cleanedQuery}` : ''}${window.location.hash}`
      window.history.replaceState({}, '', cleanUrl)

      verifyAndUnlockOrder(returnedOrderId).then((res) => {
        if (res.paid) {
          showToastSuccess(
            `🎉 KernelCV Pro Activated!${res.invoiceNumber ? ` (${res.invoiceNumber})` : ''}`,
            'Your ₹9 UPI payment was verified and Lifetime Pro is unlocked.'
          )
        } else if (res.status === 'FAILED' || res.status === 'CANCELLED' || res.status === 'EXPIRED') {
          showError('UPI Payment Incomplete', res.failureReason || `Order ended with status: ${res.status}.`)
          openUpgradeModal()
        } else if (res.status === 'MANUAL_REVIEW') {
          showError(
            'Payment Under Verification',
            res.failureReason || 'Your ₹9 payment is queued for merchant verification.'
          )
          openUpgradeModal()
        } else if (res.status === 'ACTIVE' || res.status === 'PROCESSING') {
          openUpgradeModal()
        }
      }).catch(() => {})
    }
  }, [verifyAndUnlockOrder, openUpgradeModal, showToastSuccess, showError])

  // Update highest step reached when currentStep changes on mount
  useEffect(() => {
    if (currentStep > highestStepReached) {
      setHighestStepReached(currentStep)
    }
  }, [currentStep, highestStepReached])

  // Step validation functions
  const validatePersonalInfo = () => {
    const { personalInfo } = resume
    if (!personalInfo || !personalInfo.firstName?.trim()) {
      showError('First name is recommended', 'Please enter your name so employers know who you are.')
      // Allow continuing
      return true
    }
    return true
  }

  const validateEducation = () => {
    return true
  }

  const validateSkills = () => {
    return true
  }

  const validateProjects = () => {
    return true
  }

  const validateCurrentStep = () => {
    switch (currentStep) {
      case 1:
        return validatePersonalInfo()
      default:
        return true
    }
  }

  const handleNext = async () => {
    if (currentStep < steps.length) {
      validateCurrentStep()

      setIsTransitioning(true)
      await new Promise(resolve => setTimeout(resolve, 150))
      const nextStep = currentStep + 1
      setStep(nextStep)
      if (nextStep > highestStepReached) {
        setHighestStepReached(nextStep)
      }
      setIsTransitioning(false)
      
      if (currentStep < steps.length - 1) {
        setShowSuccess(true)
        setTimeout(() => setShowSuccess(false), 2000)
      }
    }
  }

  const handlePrevious = async () => {
    if (currentStep > 1) {
      setIsTransitioning(true)
      await new Promise(resolve => setTimeout(resolve, 150))
      setStep(currentStep - 1)
      setIsTransitioning(false)
    }
  }

  const handleStepClick = async (step: number) => {
    if (step !== currentStep && step >= 1 && step <= steps.length) {
      setIsTransitioning(true)
      await new Promise(resolve => setTimeout(resolve, 150))
      setStep(step)
      if (step > highestStepReached) {
        setHighestStepReached(step)
      }
      setIsTransitioning(false)
    }
  }

  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return <PersonalInfoForm />
      case 2:
        return <ExperienceForm />
      case 3:
        return <EducationForm />
      case 4:
        return <ModernSkillsSelector />
      case 5:
        return <ProjectsForm />
      case 6:
        return (
          <Step6Review 
            resumeRef={resumeRef}
            onPreviousStep={() => setStep(5)}
          />
        )
      default:
        return <PersonalInfoForm />
    }
  }

  const handleExport = () => {
    setIsExportModalOpen(true)
  }

  const handleShare = () => {
    if (currentStep === 6) {
      // Trigger export tab after a short delay to ensure component is mounted
      setTimeout(() => {
        const exportTab = document.querySelector('[data-tab="export"]') as HTMLElement
        if (exportTab) {
          exportTab.click()
        }
      }, 100)
    } else {
      // Share current URL
      if (navigator.share) {
        navigator.share({
          title: 'My Resume',
          text: 'Check out my professional resume',
          url: window.location.href,
        }).catch(() => {
          // Fallback: copy to clipboard
          navigator.clipboard.writeText(window.location.href)
        })
      }
    }
  }

  if (isStudioMode) {
    return (
      <div className="h-screen bg-slate-100 flex flex-col overflow-hidden">
        <ResumeStudioLayout
          onBackToBuilder={() => setIsStudioMode(false)}
          onExport={handleExport}
          resumeRef={resumeRef}
        />
        <ExportModal
          isOpen={isExportModalOpen}
          onClose={() => setIsExportModalOpen(false)}
          resumeRef={resumeRef}
        />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      {/* Modern Navbar */}
      <Navbar 
        onExport={handleExport}
        onShare={handleShare}
        showActions={true}
        actionsDisabled={currentStep !== 6}
      />
      
      {/* AI Status Banner - Adjusted for fixed navbar */}
      <div className="pt-24 sm:pt-28">
        <AIStatusBanner />
      </div>
      
      {/* Mobile Sidebar */}
      <ResponsiveSidebar
        isOpen={isMobileMenuOpen}
        onClose={() => setIsMobileMenuOpen(false)}
        title="Resume Steps"
      >
        <div className="space-y-4">
          <div className="space-y-2">
            {steps.map((step) => {
              const isCompleted = currentStep > step.id
              const isCurrent = currentStep === step.id
              const hasBeenVisited = step.id <= highestStepReached
              const isAccessible = hasBeenVisited && (step.id < 6 || highestStepReached >= 6)
              const Icon = step.icon
              
              return (
                <button
                  key={step.id}
                  onClick={() => {
                    handleStepClick(step.id)
                    setIsMobileMenuOpen(false)
                  }}
                  disabled={!isAccessible}
                  className={`
                    w-full flex items-center gap-3 p-3 rounded-lg text-left transition-all duration-200
                    ${isCurrent 
                      ? 'bg-violet-50 border border-violet-300 text-violet-900' 
                      : hasBeenVisited
                        ? 'bg-violet-50/50 border border-violet-200 text-violet-800 hover:bg-violet-100'
                        : 'bg-gray-50 border border-gray-200 text-gray-500 opacity-60 cursor-not-allowed'
                    }
                  `}
                >
                  <div className={`
                    flex items-center justify-center w-8 h-8 rounded-full border-2 transition-all duration-200
                    ${isCompleted && 'bg-gradient-to-br from-violet-600 to-violet-400 border-violet-600 text-white'}
                    ${isCurrent && 'bg-violet-500 border-white text-white'}
                    ${!isCompleted && !isCurrent && hasBeenVisited && 'bg-white border-violet-300 text-violet-600'}
                    ${!hasBeenVisited && 'bg-white border-gray-300 text-gray-400'}
                  `}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-sm">{step.title}</p>
                    <p className="text-xs opacity-75">{step.description}</p>
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      </ResponsiveSidebar>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8 pb-28">
        {/* Visual Studio Mode Switcher Banner */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mb-6 bg-gradient-to-r from-amber-500/10 via-purple-500/10 to-blue-500/10 dark:from-amber-500/15 dark:via-purple-500/15 dark:to-blue-500/15 p-3 sm:p-4 rounded-2xl border border-amber-200 dark:border-amber-700/50 shadow-sm">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 rounded-xl shadow-sm">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                Visual Resume Studio <span className="text-[10px] bg-amber-200 dark:bg-amber-900/60 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-600/50 px-2 py-0.5 rounded-full font-extrabold">₹9 Pro</span>
              </span>
              <p className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-300">
                10 templates · Custom fonts & accent colors · Drag & drop canvas · Live ATS score
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <Link href="/" className="w-full sm:w-auto">
              <button
                type="button"
                className="w-full sm:w-auto px-3.5 py-2 rounded-xl border-2 border-slate-300 dark:border-slate-700 hover:border-blue-600 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-bold text-xs shadow-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer"
              >
                <Home className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                <span>Home</span>
              </button>
            </Link>
            <button
              type="button"
              onClick={() => setIsStudioMode(true)}
              className="w-full sm:w-auto px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 !text-white font-bold text-xs shadow-md flex items-center justify-center gap-1.5 transition-all hover:scale-105"
            >
              <Crown className="w-3.5 h-3.5 fill-current !text-white" />
              <span className="!text-white">Switch to Visual Studio</span>
            </button>
          </div>
        </div>

        {/* Dynamic Account State & Cloud Sync Status Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-2.5 bg-white rounded-xl border border-slate-200/90 shadow-2xs mb-5 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            {session?.user ? (
              <span>
                Account: <strong className="text-slate-900">{session.user.email}</strong> · <span className="text-emerald-700 font-semibold">Synced to Supabase Cloud</span>
              </span>
            ) : (
              <span>
                Local Draft Mode · <span className="text-slate-700 dark:text-slate-300 font-medium">Autosaved</span> · <Link href="/auth/signin" className="text-blue-600 dark:text-blue-400 font-bold hover:underline">Sign in to cloud sync</Link>
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 font-medium">
            <span className="text-slate-400">Template:</span>
            <span className="font-semibold text-slate-800 capitalize">{resume.template || 'Clean Pro'}</span>
            <span className="text-slate-300">|</span>
            <span className="text-slate-400">Live ATS:</span>
            <span className="font-extrabold text-indigo-600">{dynamicAtsScore}%</span>
          </div>
        </div>

        {/* Step Indicator */}
        <div className="mb-6 sm:mb-8">
          <StepIndicator
            steps={steps}
            currentStep={currentStep}
            highestStepReached={highestStepReached}
            onStepClick={handleStepClick}
          />
        </div>

        {/* Mobile Tabs for Clean Single-Column Flow (Steps 1-5) */}
        {currentStep < 6 && (
          <div className="lg:hidden mb-6 flex rounded-xl bg-slate-200/80 p-1 text-xs font-semibold text-slate-700">
            <button
              type="button"
              onClick={() => setMobileTab('content')}
              className={`flex-1 py-2 text-center rounded-lg transition-all ${
                mobileTab === 'content'
                  ? 'bg-white text-blue-700 shadow-xs font-bold'
                  : 'hover:text-slate-900'
              }`}
            >
              📝 Content
            </button>
            <button
              type="button"
              onClick={() => setMobileTab('design')}
              className={`flex-1 py-2 text-center rounded-lg transition-all ${
                mobileTab === 'design'
                  ? 'bg-white text-blue-700 shadow-xs font-bold'
                  : 'hover:text-slate-900'
              }`}
            >
              🎨 Design
            </button>
            <button
              type="button"
              onClick={() => setMobileTab('preview')}
              className={`flex-1 py-2 text-center rounded-lg transition-all ${
                mobileTab === 'preview'
                  ? 'bg-white text-blue-700 shadow-xs font-bold'
                  : 'hover:text-slate-900'
              }`}
            >
              👁️ Preview & Download
            </button>
          </div>
        )}

        {/* Step 6 Review & Export: Full Width Experience */}
        {currentStep === 6 ? (
          <div className="w-full">
            <Card className="transition-all duration-300 hover:shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>Step 6: Review & Export</span>
                  {showSuccess && (
                    <CheckCircle2 className="w-5 h-5 text-green-500 animate-pulse" />
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {renderStepContent()}
              </CardContent>
            </Card>
          </div>
        ) : (
          /* Steps 1-5: Desktop Two-Pane (Form Left 7 cols / Sticky A4 Live Preview Right 5 cols) */
          <div className="lg:grid lg:grid-cols-12 lg:gap-8 items-start">
            {/* Left Pane: Interactive Form Inputs */}
            <div className={`lg:col-span-7 space-y-6 ${mobileTab !== 'content' ? 'hidden lg:block' : 'block'}`}>
              <Card className="transition-all duration-300 hover:shadow-lg">
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <span>
                      Step {currentStep}: {steps[currentStep - 1]?.title}
                    </span>
                    {showSuccess && (
                      <CheckCircle2 className="w-5 h-5 text-green-500 animate-pulse" />
                    )}
                  </CardTitle>
                </CardHeader>
                <CardContent className={`transition-opacity duration-300 ${isTransitioning ? 'opacity-50' : 'opacity-100'}`}>
                  {renderStepContent()}
                </CardContent>
              </Card>

              {/* Animated Navigation */}
              <div className="pt-2 pb-6">
                <AnimatedNavButtons
                  currentStep={currentStep}
                  totalSteps={steps.length}
                  stepTitle={steps[currentStep - 1]?.title}
                  nextStepTitle={steps[currentStep]?.title}
                  prevStepTitle={steps[currentStep - 2]?.title}
                  onPrevious={handlePrevious}
                  onNext={handleNext}
                  isLoading={isTransitioning}
                  onTogglePreview={() => setShowPreview(!showPreview)}
                  showPreview={showPreview}
                />
              </div>
            </div>

            {/* Mobile Design Tab (Template selection) */}
            <div className={`space-y-6 ${mobileTab === 'design' ? 'block lg:hidden' : 'hidden'}`}>
              <TemplateSelector />
              <div className="pt-2 flex justify-center">
                <AdPlacement size="mobile-rectangle" placeholder="Advertisement - 320x250" />
              </div>
            </div>

            {/* Right Pane: Sticky Live Real-Time A4 Resume Preview */}
            <div className={`lg:col-span-5 ${mobileTab !== 'preview' ? 'hidden lg:block' : 'block'}`}>
              <div className="sticky top-24 space-y-3">
                {/* Live Preview Header Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-2 bg-white dark:bg-slate-900 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
                  <div className="flex items-center gap-2">
                    <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">Live Preview</span>
                    <span className="text-[11px] bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-200 font-semibold px-2 py-0.5 rounded-full capitalize border border-indigo-200 dark:border-indigo-700/60">
                      {resume.template || 'Clean Professional'}
                    </span>
                  </div>

                  {/* Real-Time Dynamic ATS Readiness Score */}
                  <div className="flex items-center gap-2">
                    <div 
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold border transition-all ${
                        dynamicAtsScore >= 80
                          ? 'bg-emerald-50 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-200 border-emerald-300 dark:border-emerald-700/70'
                          : dynamicAtsScore >= 60
                          ? 'bg-amber-50 dark:bg-amber-950/70 text-amber-800 dark:text-amber-200 border-amber-300 dark:border-amber-700/70'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700'
                      }`}
                      title="Real-time dynamic ATS compatibility score based on entered fields"
                    >
                      <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-300">ATS:</span>
                      <span className="font-extrabold">{dynamicAtsScore}%</span>
                    </div>

                    <button
                      type="button"
                      onClick={handleExport}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 !text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 !text-white" />
                      <span>Download PDF</span>
                    </button>
                  </div>
                </div>

                {/* A4 Realistic Preview Frame */}
                <div className="bg-slate-100/90 dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-3 sm:p-4 shadow-inner max-h-[calc(100vh-160px)] overflow-y-auto">
                  <div className="mx-auto bg-white-keep shadow-sm rounded-md overflow-hidden">
                    <ResumePreview />
                  </div>
                </div>

                {/* Strategic Builder Sidebar Ad */}
                <div className="pt-1 hidden xl:flex justify-center">
                  <AdPlacement size="rectangle" placeholder="Sponsored Career Tools - 300x250" />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Floating Preview Toggle Button (Bottom-Right, non-colliding with Nav Buttons) */}
        <button
          onClick={() => setShowPreview(!showPreview)}
          className="fixed bottom-6 right-6 z-40 flex items-center gap-2 bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 !text-white px-5 py-3 rounded-full shadow-2xl hover:shadow-blue-500/40 transform hover:scale-105 transition-all duration-200 border-2 border-white/20"
          title="Toggle resume preview"
        >
          {showPreview ? (
            <>
              <EyeOff className="w-4 h-4 !text-white" />
              <span className="font-bold !text-white text-xs sm:text-sm">Hide Preview</span>
            </>
          ) : (
            <>
              <Eye className="w-4 h-4 !text-white" />
              <span className="font-bold !text-white text-xs sm:text-sm">Live Preview</span>
            </>
          )}
        </button>

        {/* Preview Modal Overlay (All Steps when showPreview is true) */}
        {showPreview && (
          <div 
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-5 overflow-hidden animate-fadeIn"
            onClick={() => setShowPreview(false)}
          >
            <div 
              className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden animate-slideUp border border-slate-200 my-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="bg-white border-b border-gray-200 px-4 py-3.5 flex items-center justify-between z-10 flex-shrink-0">
                <div className="flex items-center">
                  <h3 className="text-base sm:text-lg font-bold text-gray-900">Live Resume Preview</h3>
                  <div className="ml-2 w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
                </div>
                <button
                  onClick={() => setShowPreview(false)}
                  className="bg-slate-900 hover:bg-slate-800 !text-white transition-colors px-3.5 py-1.5 rounded-xl flex items-center gap-1.5 font-bold text-xs"
                  title="Close preview"
                >
                  <span className="!text-white">Close</span>
                  <X className="w-4 h-4 !text-white" />
                </button>
              </div>
              <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 bg-slate-100/80 flex justify-center scrollbar-thin">
                <ResumePreview />
              </div>
            </div>
          </div>
        )}

        {/* Hidden Resume Preview for Export (Always Rendered) */}
        <div 
          style={{
            position: 'fixed',
            left: '-9999px',
            top: '-9999px',
            width: '210mm', // A4 width
            opacity: 0,
            pointerEvents: 'none',
            zIndex: -1
          }}
        >
          <div 
            ref={resumeRef} 
            data-resume-content
            style={{ 
              width: '210mm', // A4 width
              minHeight: '297mm', // A4 height
              background: 'white', 
              padding: '25mm', // Professional margins
              boxSizing: 'border-box',
              fontFamily: 'Arial, sans-serif',
              fontSize: '11pt',
              lineHeight: '1.5',
              color: '#000000'
            }}
          >
            <ResumePreview />
          </div>
        </div>
      </div>

      <Footer />

      <ExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        resumeRef={resumeRef}
      />
    </div>
  )
}
