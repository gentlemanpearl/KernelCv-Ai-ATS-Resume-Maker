'use client'

import React from 'react'
import { cn } from '@/lib/utils'
import { LucideIcon } from 'lucide-react'

interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  icon: LucideIcon
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'destructive' | 'magic'
  size?: 'sm' | 'md' | 'lg'
  loading?: boolean
  tooltip?: string
  showLabel?: boolean
  label?: string
}

const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(
  ({ 
    className, 
    icon: Icon, 
    variant = 'primary', 
    size = 'md', 
    loading = false, 
    tooltip,
    showLabel = false,
    label,
    children,
    disabled, 
    ...props 
  }, ref) => {
    const baseClasses = 'inline-flex items-center justify-center rounded-xl font-bold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:opacity-50 disabled:pointer-events-none transform active:scale-95'
    
    const variants = {
      primary: 'bg-blue-600 hover:bg-blue-700 !text-white shadow-md shadow-blue-500/20 hover:scale-[1.02]',
      secondary: 'bg-slate-100 text-slate-900 hover:bg-slate-200 border border-slate-200 shadow-xs hover:scale-[1.02]',
      outline: 'border-2 border-slate-300 bg-white text-slate-800 hover:text-blue-600 hover:border-blue-600 hover:bg-blue-50/40 shadow-xs hover:scale-[1.02]',
      ghost: 'text-slate-800 hover:bg-slate-100 hover:scale-[1.02]',
      destructive: 'bg-red-600 hover:bg-red-700 !text-white shadow-md hover:scale-[1.02]',
      magic: 'bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 !text-white shadow-lg shadow-blue-500/25 hover:scale-[1.02]',
    }
    
    const sizes = {
      sm: 'h-8 w-8 p-1.5',
      md: 'h-10 w-10 p-2',
      lg: 'h-12 w-12 p-3',
    }

    const iconSizes = {
      sm: 'h-4 w-4',
      md: 'h-5 w-5',
      lg: 'h-6 w-6',
    }

    const isWhiteTextVariant = variant === 'primary' || variant === 'magic' || variant === 'destructive'

    return (
      <button
        className={cn(
          baseClasses,
          variants[variant],
          showLabel ? 'w-auto px-4 py-2 gap-2 h-auto min-h-[38px]' : sizes[size],
          className
        )}
        ref={ref}
        disabled={disabled || loading}
        title={tooltip || label}
        {...props}
      >
        {loading ? (
          <svg className={cn(
            iconSizes[size], 
            'animate-spin flex-shrink-0',
            isWhiteTextVariant && '!text-white'
          )} viewBox="0 0 24 24">
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
              fill="none"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
        ) : (
          <Icon className={cn(
            iconSizes[size],
            'flex-shrink-0',
            isWhiteTextVariant && '!text-white'
          )} />
        )}
        {showLabel && label && (
          <span className={cn(
            "text-xs sm:text-sm font-bold whitespace-nowrap",
            isWhiteTextVariant ? '!text-white' : 'text-slate-900'
          )}>
            {label}
          </span>
        )}
        {children}
      </button>
    )
  }
)

IconButton.displayName = 'IconButton'

export { IconButton }
