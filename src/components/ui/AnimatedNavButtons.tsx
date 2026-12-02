'use client'

import React from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Eye,
  Loader2,
  CheckCircle2,
} from 'lucide-react'

interface AnimatedNavButtonsProps {
  currentStep: number
  totalSteps: number
  stepTitle?: string
  nextStepTitle?: string
  prevStepTitle?: string
  onPrevious: () => void
  onNext: () => void
  isNextDisabled?: boolean
  isPrevDisabled?: boolean
  isLoading?: boolean
  className?: string
  isSticky?: boolean
  onTogglePreview?: () => void
  showPreview?: boolean
}

export function AnimatedNavButtons({
  currentStep,
  totalSteps,
  stepTitle = '',
  nextStepTitle,
  prevStepTitle,
  onPrevious,
  onNext,
  isNextDisabled = false,
  isPrevDisabled = false,
  isLoading = false,
  className = '',
  isSticky = false,
  onTogglePreview,
  showPreview,
}: AnimatedNavButtonsProps) {
  const isFirstStep = currentStep === 1
  const isFinalStep = currentStep === totalSteps
  const isReviewStep = currentStep === totalSteps - 1

  return (
    <div
      className={`flex items-center justify-between gap-3 sm:gap-4 transition-all duration-300 ${
        isSticky
          ? 'fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[95%] max-w-4xl p-3 sm:p-4 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border-2 border-slate-300 dark:border-slate-700 rounded-2xl shadow-2xl'
          : className
      }`}
    >
      {/* 1. PREVIOUS BUTTON WITH ANIMATED SLIDE-BACK ARROW (Hidden on Step 1 when no previous section exists) */}
      {!isFirstStep && (
        <button
          type="button"
          onClick={onPrevious}
          disabled={isPrevDisabled || isLoading}
          className={`group relative flex items-center gap-2 px-4 sm:px-6 py-2.5 sm:py-3 rounded-xl text-xs sm:text-sm font-bold border-2 transition-all duration-200 ${
            isPrevDisabled
              ? 'opacity-40 border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed'
              : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white hover:border-blue-600 hover:text-blue-600 hover:bg-blue-50/40 dark:hover:bg-slate-700 shadow-sm hover:shadow-md hover:-translate-y-0.5 active:scale-95 cursor-pointer'
          }`}
          title={`Back to ${prevStepTitle || 'Previous Step'}`}
        >
          <span className="flex items-center justify-center w-6 h-6 rounded-lg bg-slate-100 dark:bg-slate-700 group-hover:bg-blue-100 dark:group-hover:bg-blue-900/60 group-hover:text-blue-600 dark:group-hover:text-blue-300 transition-colors">
            <ChevronLeft className="w-4 h-4 transition-transform duration-200 ease-out group-hover:-translate-x-1 text-slate-700 dark:text-slate-200 group-hover:text-blue-600 dark:group-hover:text-blue-300" />
          </span>
          <span className="font-bold">Previous</span>
        </button>
      )}

      {/* 2. CENTER STEP INDICATOR & PREVIEW TOGGLE */}
      <div className="flex items-center gap-2 sm:gap-3">
        {onTogglePreview && (
          <button
            type="button"
            onClick={onTogglePreview}
            className={`hidden sm:flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border-2 transition-all shadow-xs cursor-pointer ${
              showPreview
                ? 'bg-blue-50 border-blue-300 text-blue-700 dark:bg-blue-950 dark:border-blue-700 dark:text-blue-300'
                : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-600 text-slate-800 dark:text-slate-200 hover:border-blue-500 hover:text-blue-600 dark:hover:bg-slate-700 dark:hover:text-blue-300'
            }`}
          >
            <Eye className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            <span>{showPreview ? 'Hide Preview' : 'Live Preview'}</span>
          </button>
        )}

        <div className="flex flex-col items-center bg-slate-100 dark:bg-slate-800 px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700">
          <span className="text-xs sm:text-xs font-extrabold text-slate-900 dark:text-white">
            Step {currentStep} of {totalSteps}
          </span>
          {stepTitle && (
            <span className="text-[10px] font-semibold text-slate-600 dark:text-slate-400 hidden md:inline truncate max-w-[130px]">
              {stepTitle}
            </span>
          )}
        </div>
      </div>

      {/* 3. NEXT BUTTON WITH GLOWING SHIMMER & FORWARD ARROW - 100% Guaranteed Visible */}
      <button
        type="button"
        onClick={onNext}
        disabled={isNextDisabled || isLoading}
        className={`btn-nav-next group relative overflow-hidden flex items-center gap-2 sm:gap-2.5 px-5 sm:px-7 py-2.5 sm:py-3 rounded-xl text-xs sm:text-sm font-bold !text-white shadow-lg transition-all duration-200 ${
          isNextDisabled
            ? 'opacity-50 cursor-not-allowed bg-slate-400'
            : isReviewStep
            ? 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 shadow-emerald-600/30 hover:shadow-emerald-600/50 hover:-translate-y-0.5 active:scale-95'
            : 'bg-gradient-to-r from-blue-600 via-blue-700 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 shadow-blue-600/30 hover:shadow-blue-600/50 hover:-translate-y-0.5 active:scale-95'
        }`}
      >
        {/* Animated Light Shimmer Streak */}
        <span className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-white/25 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700 ease-in-out pointer-events-none" />

        {isLoading ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin !text-white" />
            <span className="!text-white font-bold">Saving...</span>
          </>
        ) : isReviewStep ? (
          <>
            <span className="relative z-10 flex items-center gap-1.5 !text-white font-bold">
              <Sparkles className="w-4 h-4 text-amber-300" />
              <span>Review & Finalize</span>
            </span>
            <ChevronRight className="w-4 h-4 transition-transform duration-200 ease-out group-hover:translate-x-1 relative z-10 !text-white" />
          </>
        ) : isFinalStep ? (
          <>
            <span className="relative z-10 flex items-center gap-1.5 !text-white font-bold">
              <CheckCircle2 className="w-4 h-4 text-emerald-300" />
              <span>Export Document</span>
            </span>
            <ChevronRight className="w-4 h-4 transition-transform duration-200 ease-out group-hover:translate-x-1 relative z-10 !text-white" />
          </>
        ) : (
          <>
            <span className="relative z-10 font-bold !text-white">
              {nextStepTitle ? `Next: ${nextStepTitle}` : 'Next Step'}
            </span>
            <span className="relative z-10 flex items-center justify-center w-5 h-5 rounded-full bg-white/20 group-hover:bg-white/30 transition-colors">
              <ChevronRight className="w-3.5 h-3.5 !text-white transition-transform duration-200 ease-out group-hover:translate-x-1" />
            </span>
          </>
        )}
      </button>
    </div>
  )
}
