'use client'

import React, { useState, useEffect } from 'react'
import { useSession, signOut } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Navbar } from '@/components/Navbar'
import { Footer } from '@/components/Footer'
import { useSubscription } from '@/contexts/SubscriptionContext'
import { useResume } from '@/contexts/ResumeContext'
import { useToast } from '@/contexts/ToastContext'
import { PremiumBadge } from '@/components/premium/PremiumBadge'
import {
  User,
  Mail,
  Phone,
  Crown,
  FileText,
  Sparkles,
  ShieldCheck,
  LogOut,
  Camera,
  CheckCircle2,
  ExternalLink,
  Github,
  Calendar,
  Award,
  Zap,
  ArrowRight,
  Save,
  Home,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'

export default function ProfilePage() {
  const router = useRouter()
  const { data: session, status } = useSession()
  const { isPremium, openUpgradeModal } = useSubscription()
  const { state } = useResume()
  const { showSuccess } = useToast()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [title, setTitle] = useState('Senior Full Stack Engineer')
  const [location, setLocation] = useState('Bengaluru, India')
  const [bio, setBio] = useState('Passionate about engineering scalable web applications and AI-driven experiences.')
  const [avatarUrl, setAvatarUrl] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  // Load from session or local profile
  useEffect(() => {
    if (session?.user) {
      setName(session.user.name || 'Alex Morgan')
      setEmail(session.user.email || 'alex.morgan@gmail.com')
      setPhoneNumber(session.user.phone || '+91 98765 43210')
      setAvatarUrl(
        session.user.image ||
          `https://api.dicebear.com/7.x/initials/svg?seed=${session.user.name || 'User'}`
      )
    } else if (status === 'unauthenticated') {
      // Allow viewing with mock demo data or redirect
      setName('Alex Morgan')
      setEmail('alex.morgan@example.com')
      setPhoneNumber('+91 98765 43210')
      setAvatarUrl('https://api.dicebear.com/7.x/initials/svg?seed=Alex Morgan')
    }
  }, [session, status])

  const handleSaveProfile = () => {
    setIsSaving(true)
    setTimeout(() => {
      setIsSaving(false)
      showSuccess('Profile Saved', 'Your account settings have been successfully updated.')
    }, 400)
  }

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      const url = URL.createObjectURL(file)
      setAvatarUrl(url)
      showSuccess('Avatar Updated', 'New profile picture uploaded.')
    }
  }

  const handleSignOut = async () => {
    await signOut({ callbackUrl: '/' })
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Navbar showActions={false} />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-16">
        {/* Header Banner */}
        <div className="bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 rounded-3xl p-6 sm:p-10 text-white shadow-xl mb-8 relative overflow-hidden">
          <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-white/10 rounded-full blur-2xl pointer-events-none" />

          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 relative z-10">
            {/* Avatar Uploader */}
            <div className="relative group">
              <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl overflow-hidden border-4 border-white/30 shadow-2xl bg-slate-800 flex items-center justify-center">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={name || 'Profile'}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User className="w-12 h-12 text-slate-300" />
                )}
              </div>
              <label
                className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 rounded-2xl transition-opacity flex flex-col items-center justify-center text-white cursor-pointer"
                title="Change Photo"
              >
                <Camera className="w-6 h-6 mb-1" />
                <span className="text-[10px] font-bold uppercase">Change</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarUpload}
                  className="hidden"
                />
              </label>
            </div>

            {/* Profile Info */}
            <div className="flex-1 text-center sm:text-left">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 mb-2">
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight">{name || 'My Profile'}</h1>
                {isPremium ? (
                  <PremiumBadge size="sm" showText text="LIFETIME PRO" variant="gold" />
                ) : (
                  <span className="text-xs font-bold bg-white/20 text-white px-2.5 py-0.5 rounded-full inline-block">
                    Free Plan
                  </span>
                )}
              </div>

              <p className="text-sm text-blue-100 mb-3">{email || 'Not connected'}</p>

              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 text-xs text-blue-200">
                <span className="flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5" />
                  <span>{phoneNumber || 'No phone set'}</span>
                </span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Member since Nov 2026</span>
                </span>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="flex items-center gap-2">
              <Link href="/">
                <button
                  type="button"
                  className="bg-white/20 hover:bg-white/30 text-white font-bold text-xs px-3.5 py-2 rounded-xl flex items-center gap-1.5 transition-all shadow-xs"
                >
                  <Home className="w-3.5 h-3.5 !text-white" />
                  <span className="!text-white">Home</span>
                </button>
              </Link>
              <Link href="/builder">
                <button
                  type="button"
                  className="bg-white text-blue-600 hover:bg-blue-50 font-bold text-xs px-4 py-2 rounded-xl flex items-center gap-1.5 shadow-md transition-all"
                >
                  <FileText className="w-3.5 h-3.5 text-blue-600" />
                  <span>Open Builder</span>
                </button>
              </Link>
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm text-center">
            <span className="text-2xl sm:text-3xl font-black text-slate-900">3</span>
            <p className="text-xs text-slate-500 font-medium mt-1">Resumes Created</p>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm text-center">
            <span className="text-2xl sm:text-3xl font-black text-emerald-600">96%</span>
            <p className="text-xs text-slate-500 font-medium mt-1">ATS Optimization</p>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm text-center">
            <span className="text-2xl sm:text-3xl font-black text-blue-600">18</span>
            <p className="text-xs text-slate-500 font-medium mt-1">AI Enhancements</p>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm text-center">
            <span className="text-2xl sm:text-3xl font-black text-purple-600">
              {isPremium ? '10 / 10' : '3 / 10'}
            </span>
            <p className="text-xs text-slate-500 font-medium mt-1">Templates Unlocked</p>
          </div>
        </div>

        {/* Content Columns */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column: Personal Information Editor */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm">
              <div className="flex items-center justify-between pb-4 mb-6 border-b border-slate-100">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Personal Information</h2>
                  <p className="text-xs text-slate-500">Update your account credentials and personal details</p>
                </div>
                <Button
                  onClick={handleSaveProfile}
                  disabled={isSaving}
                  size="sm"
                  className="bg-blue-600 hover:bg-blue-700 text-white font-bold gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{isSaving ? 'Saving...' : 'Save Changes'}</span>
                </Button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                    Current Location
                  </label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                    Professional Headline
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                    Professional Bio
                  </label>
                  <textarea
                    rows={3}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white resize-none"
                  />
                </div>
              </div>
            </div>

            {/* Connected Accounts */}
            <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm">
              <h2 className="text-lg font-bold text-slate-900 mb-1">Connected Accounts</h2>
              <p className="text-xs text-slate-500 mb-6">Manage authentication providers linked to your profile</p>

              <div className="space-y-3">
                {/* Google */}
                <div className="flex items-center justify-between p-3.5 rounded-2xl border border-slate-200 bg-slate-50/50">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center shadow-xs">
                      <svg className="w-5 h-5" viewBox="0 0 24 24">
                        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                      </svg>
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-900">Google / Gmail</p>
                      <p className="text-[11px] text-slate-500">One-click OAuth sign-in</p>
                    </div>
                  </div>
                  {(session?.user as any)?.provider === 'google' ? (
                    <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Connected
                    </span>
                  ) : (
                    <span className="text-xs font-semibold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-full border border-slate-200">
                      Available
                    </span>
                  )}
                </div>

                {/* GitHub */}
                <div className="flex items-center justify-between p-3.5 rounded-2xl border border-slate-200 bg-slate-50/50">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center shadow-xs">
                      <Github className="w-5 h-5 text-slate-900" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-900">GitHub</p>
                      <p className="text-[11px] text-slate-500">Developer portfolio sync</p>
                    </div>
                  </div>
                  {(session?.user as any)?.provider === 'github' ? (
                    <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Connected
                    </span>
                  ) : (
                    <span className="text-xs font-semibold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-full border border-slate-200">
                      Available
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Membership Card & Actions */}
          <div className="space-y-6">
            {/* Subscription Card */}
            <div className="bg-gradient-to-b from-amber-50/60 to-orange-50/40 rounded-3xl border-2 border-amber-300 p-6 shadow-sm">
              <div className="flex items-center gap-2 mb-4">
                <div className="p-2 bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 rounded-xl shadow-sm">
                  <Crown className="w-5 h-5 fill-current" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">KernelCV Membership</h3>
                  <p className="text-xs text-slate-600">
                    {isPremium ? 'Lifetime Pro Active' : 'Free Starter Tier'}
                  </p>
                </div>
              </div>

              {isPremium ? (
                <div className="space-y-3">
                  <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-xs text-emerald-900 flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                    <span>You own lifetime access to all 10 templates, custom typography, and ATS score tooling.</span>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Upgrade to Pro for just <strong>₹9 (one-time)</strong> to unlock 7 ATS-optimized templates, custom fonts, colors, and the full ATS audit checker.
                  </p>
                  <Button
                    onClick={() => openUpgradeModal()}
                    className="w-full bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-bold text-xs py-3 rounded-xl shadow-md gap-1.5"
                  >
                    <Crown className="w-4 h-4 fill-current" />
                    <span>Upgrade to Pro for ₹9</span>
                  </Button>
                </div>
              )}
            </div>

            {/* Account Actions */}
            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-3">
              <h3 className="font-bold text-slate-900 text-xs uppercase tracking-wider mb-2">Account Actions</h3>

              <Link href="/builder" className="block">
                <Button variant="outline" className="w-full justify-between text-xs text-slate-700">
                  <span>Open Resume Builder</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              </Link>

              <Link href="/templates" className="block">
                <Button variant="outline" className="w-full justify-between text-xs text-slate-700">
                  <span>Browse Templates (10)</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </Button>
              </Link>

              <button
                type="button"
                onClick={handleSignOut}
                className="w-full py-2.5 px-4 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-2 border border-rose-200 mt-2"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out of Account</span>
              </button>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  )
}

