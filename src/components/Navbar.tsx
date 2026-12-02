'use client'

import React, { useState, useRef, useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useSession, signOut } from 'next-auth/react'
import {
  Download,
  Share2,
  Menu,
  X,
  FileText,
  User,
  LogOut,
  ChevronDown,
  Crown,
  Sparkles,
  Settings,
  LayoutTemplate,
  LogIn,
  UserPlus,
  Home,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useSubscription } from '@/contexts/SubscriptionContext'
import { ThemeToggle } from '@/components/ui/ThemeToggle'

interface NavbarProps {
  onExport?: () => void
  onShare?: () => void
  showActions?: boolean
  actionsDisabled?: boolean
}

export function Navbar({ onExport, onShare, showActions = true, actionsDisabled = false }: NavbarProps) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false)
  const profileDropdownRef = useRef<HTMLDivElement>(null)

  const pathname = usePathname()
  const { data: session, status } = useSession()
  const { isPremium, openUpgradeModal } = useSubscription()

  // Close profile dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (profileDropdownRef.current && !profileDropdownRef.current.contains(event.target as Node)) {
        setIsProfileMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Auto-sync authenticated user to Supabase Cloud
  useEffect(() => {
    if (status === 'authenticated' && session?.user?.email) {
      fetch('/api/user/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: session.user.id,
          name: session.user.name,
          email: session.user.email,
          image: session.user.image,
        }),
      }).catch(() => {})
    }
  }, [status, session?.user?.email])

  const navLinks = [
    { href: '/', label: 'Home' },
    { href: '/builder', label: 'Builder' },
    { href: '/templates', label: 'Templates' },
    { href: '/premium', label: '👑 Pro (₹9)' },
    { href: '/about', label: 'About' },
    { href: '/contact', label: 'Contact' },
  ]

  const isActive = (href: string) => {
    if (href === '/') {
      return pathname === '/'
    }
    return pathname.startsWith(href)
  }

  const user = session?.user

  return (
    <nav className="fixed w-full z-40 top-0 start-0 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 shadow-xs transition-colors">
      {/* Top Promotional Subscription Banner for Free Plan */}
      {!isPremium && (
        <div className="bg-gradient-to-r from-amber-400 via-orange-500 to-amber-500 text-slate-950 px-3 py-1.5 text-xs font-black shadow-xs flex items-center justify-between">
          <div className="max-w-7xl mx-auto flex items-center justify-between w-full px-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="bg-slate-950 text-amber-400 text-[10px] px-2 py-0.5 rounded-full uppercase tracking-wider font-extrabold flex items-center gap-1 flex-shrink-0">
                <Crown className="w-3 h-3 fill-current" />
                {user ? 'Member Offer' : 'Special Offer'}
              </span>
              <span className="text-slate-950 font-black text-xs hidden sm:inline truncate">
                {user ? (
                  <>Hi {user.name ? user.name.split(' ')[0] : 'Engineer'}, upgrade your account to Lifetime Pro for strictly ₹9 (One-Time · 98% OFF)</>
                ) : (
                  <>Unlock 10 ATS Templates, Custom Typography, & AI Linter with Lifetime Pro for strictly ₹9 (98% OFF)</>
                )}
              </span>
              <span className="text-slate-950 font-black text-xs sm:hidden truncate">
                {user ? 'Upgrade to Pro strictly ₹9' : 'Lifetime Pro strictly ₹9'}
              </span>
            </div>

            <button
              onClick={() => openUpgradeModal()}
              className="px-3 py-0.5 rounded-full bg-slate-950 text-amber-400 hover:bg-slate-900 text-[11px] font-black uppercase tracking-wide transition-all shadow-xs flex items-center gap-1 cursor-pointer ml-2 flex-shrink-0"
            >
              <span>{user ? 'Upgrade Account' : 'Get ₹9 Pro'}</span>
              <Sparkles className="w-3 h-3" />
            </button>
          </div>
        </div>
      )}
      <div className="max-w-7xl flex flex-wrap items-center justify-between mx-auto px-4 sm:px-6 lg:px-8 h-16">
        {/* 1. LOGO & BRAND - High Contrast & Guaranteed Visible */}
        <Link href="/" className="flex items-center space-x-3 rtl:space-x-reverse group">
          <div className="relative">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-cyan-500 flex items-center justify-center text-white shadow-md group-hover:scale-105 transition-transform">
              <FileText className="h-5 w-5 !text-white" />
            </div>
            <div className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-emerald-500 rounded-full border-2 border-white dark:border-slate-900 animate-pulse" />
          </div>

          <div className="flex flex-col">
            <div className="flex items-center gap-1">
              <span className="text-xl font-black text-slate-900 dark:text-white tracking-tight">
                Kernel<span className="text-indigo-600 dark:text-indigo-400">CV</span>
              </span>
            </div>
            <span className="text-[10px] text-slate-500 dark:text-slate-400 font-bold -mt-1 tracking-tight">
              Core ATS Resume Engine
            </span>
          </div>
        </Link>

        {/* 2. DESKTOP CENTER NAVIGATION LINKS - High Contrast Theme */}
        <div className="hidden lg:flex items-center space-x-1">
          {navLinks.map((link) => {
            const active = isActive(link.href)
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  active
                    ? 'bg-indigo-50 text-indigo-700 border border-indigo-200 dark:bg-indigo-900/40 dark:text-indigo-300 dark:border-indigo-700/60 shadow-xs'
                    : 'text-slate-700 hover:text-indigo-600 hover:bg-slate-100 dark:text-slate-200 dark:hover:text-white dark:hover:bg-slate-800'
                }`}
              >
                {link.href === '/' && <Home className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />}
                <span>{link.label}</span>
              </Link>
            )
          })}
        </div>

        {/* 3. RIGHT CONTROLS: EXPORT + USER PROFILE / AUTH */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Export / Share Actions if enabled on builder step */}
          {showActions && (
            <div className="hidden sm:flex items-center gap-2">
              <button
                type="button"
                onClick={onShare}
                disabled={actionsDisabled}
                className={`flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 transition-all ${
                  actionsDisabled ? 'opacity-40 cursor-not-allowed' : 'hover:scale-105 active:scale-95 shadow-xs'
                }`}
                title="Share Resume"
              >
                <Share2 className="w-3.5 h-3.5 text-slate-700 dark:text-slate-200" />
                <span>Share</span>
              </button>

              <button
                type="button"
                onClick={onExport}
                disabled={actionsDisabled}
                className={`flex items-center gap-1.5 text-xs font-bold px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 !text-white shadow-md shadow-indigo-500/25 transition-all ${
                  actionsDisabled ? 'opacity-40 cursor-not-allowed' : 'hover:scale-105 active:scale-95'
                }`}
                title="Export PDF"
              >
                <Download className="w-3.5 h-3.5 !text-white" />
                <span className="!text-white">Export</span>
              </button>
            </div>
          )}

          {/* User Profile / Auth State */}
          {status === 'loading' ? (
            <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-800 animate-pulse" />
          ) : user ? (
            /* Logged In User Avatar & Dropdown */
            <div className="relative" ref={profileDropdownRef}>
              <button
                type="button"
                onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
                className="flex items-center gap-2 p-1 pl-1.5 pr-2.5 rounded-full border-2 border-slate-300 dark:border-slate-600 hover:border-blue-500 bg-white dark:bg-slate-800 shadow-xs transition-all hover:shadow-sm"
              >
                <div className="w-7 h-7 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-xs overflow-hidden shadow-xs">
                  {user.image ? (
                    <img src={user.image} alt={user.name || 'User'} className="w-full h-full object-cover" />
                  ) : (
                    <span className="!text-white">{user.name ? user.name.charAt(0).toUpperCase() : 'U'}</span>
                  )}
                </div>

                <div className="hidden md:flex flex-col text-left">
                  <span className="text-xs font-bold text-slate-900 dark:text-white leading-tight truncate max-w-[100px]">
                    {user.name?.split(' ')[0] || 'User'}
                  </span>
                  <span className="text-[10px] text-slate-600 dark:text-slate-300 font-semibold leading-none">
                    {isPremium ? '👑 ₹9 Pro' : 'Free Tier'}
                  </span>
                </div>

                <ChevronDown className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
              </button>

              {/* Profile Dropdown Menu */}
              {isProfileMenuOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border-2 border-slate-200 dark:border-slate-700 py-2 z-50 animate-slideUp">
                  {/* User Header */}
                  <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-700">
                    <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{user.name || 'User'}</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{user.email || 'No email'}</p>
                    <div className="mt-2 flex items-center justify-between">
                      {isPremium ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-black text-amber-900 bg-amber-100 dark:bg-amber-900/40 dark:text-amber-300 px-2.5 py-0.5 rounded-full border border-amber-300">
                          <Crown className="w-3 h-3 fill-current text-amber-600" />
                          <span>LIFETIME PRO</span>
                        </span>
                      ) : (
                        <button
                          onClick={() => {
                            setIsProfileMenuOpen(false)
                            openUpgradeModal()
                          }}
                          className="inline-flex items-center gap-1 text-[10px] font-black text-white bg-blue-600 hover:bg-blue-700 px-2.5 py-1 rounded-full shadow-xs"
                        >
                          <Crown className="w-3 h-3 fill-current !text-white" />
                          <span className="!text-white">Upgrade to Pro (₹9)</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Links */}
                  <div className="py-1 text-xs">
                    <Link
                      href="/profile"
                      onClick={() => setIsProfileMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors font-medium"
                    >
                      <User className="w-4 h-4 text-blue-600" />
                      <span>My Profile & Settings</span>
                    </Link>

                    <Link
                      href="/builder"
                      onClick={() => setIsProfileMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors font-medium"
                    >
                      <FileText className="w-4 h-4 text-indigo-600" />
                      <span>Resume Builder</span>
                    </Link>

                    <Link
                      href="/templates"
                      onClick={() => setIsProfileMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors font-medium"
                    >
                      <LayoutTemplate className="w-4 h-4 text-purple-600" />
                      <span>Template Library (10)</span>
                    </Link>

                    <Link
                      href="/premium"
                      onClick={() => setIsProfileMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors font-medium"
                    >
                      <Crown className="w-4 h-4 text-amber-500 fill-current" />
                      <span>Pro Features & Benefits</span>
                    </Link>
                  </div>

                  {/* Sign Out Action */}
                  <div className="pt-1 border-t border-slate-200 dark:border-slate-700">
                    <button
                      type="button"
                      onClick={() => {
                        setIsProfileMenuOpen(false)
                        signOut({ callbackUrl: '/' })
                      }}
                      className="w-full flex items-center gap-2.5 px-4 py-2.5 text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* Logged Out: High-Contrast Sign In & Register Buttons */
            <div className="flex items-center gap-1.5 sm:gap-2">
              <Link href="/auth/signin">
                <button
                  type="button"
                  className="flex items-center gap-1.5 text-xs font-bold h-8 px-3.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 transition-all shadow-xs"
                >
                  <LogIn className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                  <span className="font-bold">Sign In</span>
                </button>
              </Link>

              <Link href="/auth/register" className="hidden sm:inline-block">
                <button
                  type="button"
                  className="flex items-center gap-1.5 text-xs font-bold h-8 px-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 !text-white shadow-md shadow-blue-500/25 transition-all"
                >
                  <UserPlus className="w-3.5 h-3.5 !text-white" />
                  <span className="!text-white">Register Free</span>
                </button>
              </Link>
            </div>
          )}

          {/* Theme Toggle (Desktop & Mobile header) */}
          <ThemeToggle size="sm" />

          {/* Mobile Menu Toggle Button */}
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="inline-flex items-center justify-center p-2 rounded-xl text-slate-700 dark:text-slate-300 hover:text-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 lg:hidden transition-colors border border-slate-200 dark:border-slate-700"
            aria-label="Toggle navigation menu"
          >
            {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* 4. MOBILE DRAWER MENU */}
      {isMobileMenuOpen && (
        <div className="lg:hidden border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl px-4 pt-3 pb-6 space-y-3 animate-slideDown shadow-xl">
          {/* User profile strip if logged in */}
          {user && (
            <div className="flex items-center gap-3 p-3 bg-slate-100 dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 mb-2">
              <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold text-sm overflow-hidden">
                {user.image ? (
                  <img src={user.image} alt={user.name || 'User'} className="w-full h-full object-cover" />
                ) : (
                  <span className="!text-white">{user.name ? user.name.charAt(0).toUpperCase() : 'U'}</span>
                )}
              </div>
              <div className="flex-1 truncate">
                <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{user.name}</p>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 truncate">{user.email}</p>
              </div>
              <Link href="/profile" onClick={() => setIsMobileMenuOpen(false)}>
                <Button size="sm" variant="outline" className="text-xs h-7 px-2 border-slate-300">
                  Profile
                </Button>
              </Link>
            </div>
          )}

          {/* Links list */}
          <div className="grid grid-cols-2 gap-2">
            {navLinks.map((link) => {
              const active = isActive(link.href)
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={`flex items-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-bold transition-all ${
                    active
                      ? 'bg-blue-600 text-white shadow-xs font-extrabold !text-white'
                      : 'text-slate-800 dark:text-slate-200 bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100'
                  }`}
                >
                  {link.href === '/' && <Home className="w-3.5 h-3.5" />}
                  <span>{link.label}</span>
                </Link>
              )
            })}
          </div>

          {/* Theme switcher row on mobile */}
          <div className="flex items-center justify-between p-2.5 bg-slate-100 dark:bg-slate-800 rounded-xl">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Theme</span>
            <ThemeToggle size="sm" showLabel={true} />
          </div>

          {/* Auth options for mobile */}
          {!user ? (
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <Link href="/auth/signin" onClick={() => setIsMobileMenuOpen(false)}>
                <Button variant="outline" className="w-full text-xs font-bold justify-center border-slate-300">
                  Sign In
                </Button>
              </Link>
              <Link href="/auth/register" onClick={() => setIsMobileMenuOpen(false)}>
                <Button className="w-full text-xs font-bold justify-center bg-blue-600 !text-white">
                  Register
                </Button>
              </Link>
            </div>
          ) : (
            <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setIsMobileMenuOpen(false)
                  signOut({ callbackUrl: '/' })
                }}
                className="w-full py-2.5 text-center text-xs font-bold text-rose-600 hover:bg-rose-50 rounded-xl"
              >
                Sign Out
              </button>
            </div>
          )}
        </div>
      )}
    </nav>
  )
}
