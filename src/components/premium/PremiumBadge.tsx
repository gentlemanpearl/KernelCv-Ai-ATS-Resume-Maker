'use client'

import React from 'react'
import { Crown } from 'lucide-react'
import { cn } from '@/lib/utils'

interface PremiumBadgeProps {
  size?: 'xs' | 'sm' | 'md' | 'lg'
  showText?: boolean
  text?: string
  className?: string
  variant?: 'gold' | 'dark' | 'gradient'
}

export function PremiumBadge({
  size = 'sm',
  showText = false,
  text = 'PRO',
  className,
  variant = 'gold',
}: PremiumBadgeProps) {
  const sizeClasses = {
    xs: 'w-3 h-3',
    sm: 'w-3.5 h-3.5',
    md: 'w-4 h-4',
    lg: 'w-5 h-5',
  }

  const containerSizes = {
    xs: 'px-1.5 py-0.5 text-[10px] gap-1',
    sm: 'px-2 py-0.5 text-xs gap-1',
    md: 'px-2.5 py-1 text-xs gap-1.5',
    lg: 'px-3 py-1.5 text-sm gap-2',
  }

  const variantStyles = {
    gold: 'bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-500 text-slate-950 shadow-sm border border-amber-300/60 font-bold',
    gradient: 'bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 text-white shadow-sm font-semibold',
    dark: 'bg-slate-900/90 text-amber-400 border border-amber-400/40 shadow-sm font-semibold backdrop-blur-sm',
  }

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full transition-transform select-none',
        showText ? containerSizes[size] : 'p-1 rounded-full',
        variantStyles[variant],
        className
      )}
      title="Premium Feature (₹9 Access)"
    >
      <Crown className={cn(sizeClasses[size], 'fill-current flex-shrink-0')} />
      {showText && <span className="tracking-wide uppercase font-extrabold">{text}</span>}
    </span>
  )
}

