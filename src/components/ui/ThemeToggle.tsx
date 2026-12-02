'use client'

import React from 'react'
import { Sun, Moon } from 'lucide-react'
import { useTheme } from '@/contexts/ThemeContext'

interface ThemeToggleProps {
  className?: string
  size?: 'sm' | 'md'
  showLabel?: boolean
}

export function ThemeToggle({ className = '', size = 'sm', showLabel = false }: ThemeToggleProps) {
  const { resolvedTheme, toggleTheme } = useTheme()
  const isDark = resolvedTheme === 'dark'

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className={`flex items-center justify-center gap-1.5 rounded-xl transition-all cursor-pointer ${
        size === 'sm' ? 'p-2 text-xs' : 'p-2.5 text-sm'
      } ${
        isDark
          ? 'bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 shadow-xs'
          : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 shadow-xs'
      } ${className}`}
      title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
    >
      {isDark ? (
        <Sun className={`${size === 'sm' ? 'w-4 h-4' : 'w-4.5 h-4.5'} text-amber-400`} />
      ) : (
        <Moon className={`${size === 'sm' ? 'w-4 h-4' : 'w-4.5 h-4.5'} text-slate-700`} />
      )}
      {showLabel && (
        <span className="font-semibold text-xs text-inherit">
          {isDark ? 'Light' : 'Dark'}
        </span>
      )}
    </button>
  )
}
