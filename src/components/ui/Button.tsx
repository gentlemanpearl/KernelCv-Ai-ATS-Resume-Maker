import React from 'react'
import { cn } from '@/lib/utils'

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'destructive' | 'magic'
  size?: 'sm' | 'md' | 'lg'
  loading?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', loading = false, children, disabled, ...props }, ref) => {
    const baseClasses = 'inline-flex items-center justify-center rounded-xl font-bold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none transform active:scale-95'
    
    const variants = {
      primary: 'btn-primary bg-blue-600 hover:bg-blue-700 !text-white shadow-md shadow-blue-500/20 hover:scale-[1.02]',
      secondary: 'btn-secondary bg-slate-100 hover:bg-slate-200 text-slate-900 border border-slate-200 shadow-xs hover:scale-[1.02]',
      outline: 'btn-outline border-2 border-slate-300 bg-white text-slate-900 hover:text-blue-600 hover:border-blue-600 hover:bg-blue-50/50 shadow-xs hover:scale-[1.02]',
      ghost: 'text-slate-800 hover:bg-slate-100 hover:scale-[1.02]',
      destructive: 'bg-red-600 hover:bg-red-700 !text-white shadow-md hover:scale-[1.02]',
      magic: 'btn-primary bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 !text-white shadow-lg shadow-blue-500/25 hover:scale-[1.02]',
    }
    
    const sizes = {
      sm: 'h-8 px-3 text-xs',
      md: 'h-10 px-4 py-2 text-sm',
      lg: 'h-12 px-6 text-base',
    }

    return (
      <button
        className={cn(
          baseClasses,
          variants[variant],
          sizes[size],
          className
        )}
        ref={ref}
        disabled={disabled || loading}
        {...props}
      >
        {loading && (
          <svg className="mr-2 h-4 w-4 animate-spin text-current" viewBox="0 0 24 24">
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
        )}
        {children}
      </button>
    )
  }
)

Button.displayName = 'Button'

export { Button }
