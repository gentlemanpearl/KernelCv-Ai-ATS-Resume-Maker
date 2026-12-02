'use client'

import React from 'react'
import { cn } from '@/lib/utils'
import { Check } from 'lucide-react'

interface Step {
  id: number
  title: string
  description: string
}

interface StepIndicatorProps {
  steps: Step[]
  currentStep: number
  highestStepReached?: number
  onStepClick?: (step: number) => void
}

export function StepIndicator({ steps, currentStep, highestStepReached, onStepClick }: StepIndicatorProps) {
  const progressPercentage = ((currentStep - 1) / (steps.length - 1)) * 100

  return (
    <div className="w-full">
      {/* Container */}
      <div className="border border-violet-200 dark:border-slate-700 rounded-xl py-6 px-4 sm:px-10 lg:px-14 bg-gradient-to-r from-gray-50 via-white to-gray-50 dark:from-slate-900 dark:via-slate-900 dark:to-slate-900 shadow-sm">
        <div className="relative">
          {/* Progress Line Container */}
          <div className="flex items-start justify-between relative">
            {/* Background Line */}
            <div className="absolute top-[12px] left-4 right-4 h-1 bg-gray-200 dark:bg-slate-800 rounded-full"></div>

            {/* Animated Progress Line */}
            <div
              className="absolute top-[12px] left-4 h-1 bg-gradient-to-r from-violet-600 to-blue-500 rounded-full transition-all duration-500 ease-out"
              style={{ width: `calc(${progressPercentage}% * 0.92)` }}
            ></div>

            {/* Steps */}
            {steps.map((step) => {
              const isCompleted = currentStep > step.id
              const isCurrent = currentStep === step.id
              const isUpcoming = currentStep < step.id
              const isClickable = !!onStepClick

              return (
                <div key={step.id} className="flex flex-col items-center relative z-10" style={{ flex: '1 1 0%' }}>
                  <button
                    type="button"
                    onClick={() => onStepClick && onStepClick(step.id)}
                    className={cn(
                      'group flex flex-col items-center cursor-pointer focus:outline-none transition-all duration-200',
                      isClickable && 'hover:opacity-90'
                    )}
                    title={`Go to Step ${step.id}: ${step.title}`}
                  >
                    {/* Circle */}
                    <div
                      className={cn(
                        'flex items-center justify-center w-7 h-7 rounded-full border-2 transition-all duration-300 transform flex-shrink-0 shadow-sm',
                        isCompleted && 'bg-gradient-to-br from-violet-600 to-violet-500 border-violet-600 text-white group-hover:scale-110',
                        isCurrent && 'bg-violet-600 border-white dark:border-slate-900 ring-4 ring-violet-200 dark:ring-violet-500/40 text-white scale-110',
                        isUpcoming && 'bg-white dark:bg-slate-800 border-gray-300 dark:border-slate-600 text-gray-500 dark:text-slate-300 group-hover:border-violet-400 group-hover:scale-105'
                      )}
                    >
                      {isCompleted ? (
                        <Check className="w-4 h-4 !text-white stroke-[2.5]" />
                      ) : (
                        <span className={cn(
                          'text-xs font-semibold',
                          isCurrent ? '!text-white' : 'text-gray-600 dark:text-slate-200 group-hover:text-violet-600 dark:group-hover:text-violet-300'
                        )}>
                          {step.id}
                        </span>
                      )}
                    </div>

                    {/* Step Title Label */}
                    <div className="mt-2 text-center">
                      <p
                        className={cn(
                          'text-xs sm:text-sm font-medium transition-colors duration-200 whitespace-nowrap',
                          isCurrent && 'text-violet-700 dark:text-violet-300 font-bold',
                          isCompleted && 'text-violet-600 dark:text-violet-400 font-semibold',
                          isUpcoming && 'text-gray-500 dark:text-slate-400 group-hover:text-gray-800 dark:group-hover:text-slate-200'
                        )}
                      >
                        {step.title}
                      </p>
                    </div>
                  </button>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
