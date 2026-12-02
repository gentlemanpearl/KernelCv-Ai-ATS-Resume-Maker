'use client'

import React, { useState, useEffect, Suspense } from 'react'
import { signIn, useSession } from 'next-auth/react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import {
  FileText,
  Mail,
  Lock,
  Phone,
  ArrowRight,
  Eye,
  EyeOff,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Github,
  KeyRound,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'

function getSafeCallbackUrl(raw: string | null): string {
  if (!raw) return '/builder'
  const trimmed = raw.trim()
  // Reject protocol-relative (//evil.com), backslash paths (/\evil.com), or external URLs
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.startsWith('/\\')) {
    return '/builder'
  }
  return trimmed
}

const OAUTH_ERROR_MESSAGES: Record<string, string> = {
  OAuthSignin: 'Unable to start social sign-in. Please check provider configuration or use Email / Phone OTP.',
  OAuthCallback: 'Social sign-in could not be completed. Please try again.',
  OAuthCreateAccount: 'Could not create your account from the social provider. Please try Email registration.',
  OAuthAccountNotLinked: 'An account with this email already exists using a different sign-in method.',
  AccessDenied: 'Sign-in access was denied or your provider email is not verified.',
  Configuration: 'This sign-in provider is not configured on the server.',
}

function SignInContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const callbackUrl = getSafeCallbackUrl(searchParams.get('callbackUrl'))
  const authErrorParam = searchParams.get('error')
  const { data: session } = useSession()

  const [authMethod, setAuthMethod] = useState<'email' | 'phone'>('email')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  // Phone state
  const [phoneNumber, setPhoneNumber] = useState('')
  const [countryCode, setCountryCode] = useState('+91')
  const [otp, setOtp] = useState('')
  const [showOtp, setShowOtp] = useState(false)
  const [otpSent, setOtpSent] = useState(false)
  const [isSendingOtp, setIsSendingOtp] = useState(false)
  const [countdown, setCountdown] = useState(0)

  const [isLoading, setIsLoading] = useState(false)
  const [socialLoading, setSocialLoading] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  useEffect(() => {
    if (authErrorParam) {
      setErrorMessage(
        OAUTH_ERROR_MESSAGES[authErrorParam] ||
          'Authentication failed. Please try signing in again.'
      )
    }
  }, [authErrorParam])

  useEffect(() => {
    if (session) {
      router.push(callbackUrl)
    }
  }, [session, router, callbackUrl])

  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000)
      return () => clearTimeout(timer)
    }
  }, [countdown])

  // Email / Password Login
  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMessage(null)
    setSuccessMessage(null)

    const cleanEmail = email.trim().toLowerCase()
    if (!cleanEmail || !password) {
      setErrorMessage('Please enter both email and password')
      return
    }

    setIsLoading(true)
    try {
      const res = await signIn('credentials', {
        redirect: false,
        email: cleanEmail,
        password,
        provider: 'email',
        callbackUrl,
      })

      if (!res?.ok || res?.error) {
        setErrorMessage(res?.error || 'Invalid email or password.')
      } else {
        setSuccessMessage('Signed in successfully! Redirecting...')
        setTimeout(() => router.push(callbackUrl), 500)
      }
    } catch {
      setErrorMessage('Authentication failed. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  // Send OTP
  const handleSendOtp = async () => {
    if (!phoneNumber || phoneNumber.trim().length < 7) {
      setErrorMessage('Please enter a valid phone number')
      return
    }
    setErrorMessage(null)
    setSuccessMessage(null)
    setIsSendingOtp(true)
    const fullPhone = `${countryCode}${phoneNumber.trim()}`

    try {
      const resp = await fetch('/api/auth/otp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: fullPhone }),
      })
      const data = await resp.json()
      if (resp.ok && data.success) {
        setOtpSent(true)
        setCountdown(30)
        setOtp('') // Kept strictly empty: must only be typed secretly by the user
        setSuccessMessage(`OTP sent to ${fullPhone} via SMS! Please enter the 6-digit code.`)
      } else {
        setErrorMessage(data.error || 'Failed to send OTP. Please check your phone number.')
      }
    } catch {
      setErrorMessage('Network error while sending OTP. Please try again.')
    } finally {
      setIsSendingOtp(false)
    }
  }

  // Phone + OTP Sign In
  const handlePhoneSignIn = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMessage(null)
    setSuccessMessage(null)

    if (!phoneNumber) {
      setErrorMessage('Phone number is required')
      return
    }

    if (!otp || otp.trim().length !== 6) {
      setErrorMessage('Please enter the complete 6-digit OTP received')
      return
    }

    setIsLoading(true)
    try {
      const fullPhone = `${countryCode}${phoneNumber.trim()}`

      // 1. Strict Server-Side OTP Verification
      const verifyRes = await fetch('/api/auth/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: fullPhone, otp: otp.trim() }),
      })
      const verifyData = await verifyRes.json()

      if (!verifyRes.ok || !verifyData.success) {
        setErrorMessage(
          verifyData.error ||
            'Incorrect OTP code. Please enter the exact 6-digit code received on your phone.'
        )
        return
      }

      // 2. Create NextAuth Session with verified proof token
      const res = await signIn('credentials', {
        redirect: false,
        phone: fullPhone,
        verifiedToken: verifyData.verifiedToken,
        provider: 'phone',
        callbackUrl,
      })

      if (!res?.ok || res?.error) {
        setErrorMessage(res?.error || 'Authentication failed. Please request a new code.')
      } else {
        setSuccessMessage('Signed in successfully! Redirecting...')
        setTimeout(() => router.push(callbackUrl), 500)
      }
    } catch {
      setErrorMessage('Phone authentication failed. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  // Social Auth Handlers (Google, GitHub)
  const handleSocialSignIn = async (provider: 'google' | 'github') => {
    setSocialLoading(provider)
    setErrorMessage(null)

    try {
      const res = await signIn(provider, {
        redirect: false,
        callbackUrl,
      })

      if (res?.error) {
        setErrorMessage(`${provider} login is not configured. Please sign in with Email or Phone OTP.`)
      } else if (res?.url) {
        // Real browser redirect to Google / GitHub login consent screen
        window.location.href = res.url
      } else {
        router.push(callbackUrl)
      }
    } catch {
      setErrorMessage(`Unable to sign in with ${provider}. Please use Email or Phone OTP.`)
    } finally {
      setSocialLoading(null)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-slate-100 flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Background Glows */}
      <div className="absolute top-0 -left-40 w-96 h-96 bg-blue-600/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 -right-40 w-96 h-96 bg-purple-600/20 rounded-full blur-3xl pointer-events-none" />

      {/* Top Header */}
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center z-10 px-4">
        <Link href="/" className="inline-flex items-center gap-2.5 group mb-4">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-purple-600 flex items-center justify-center text-white shadow-lg shadow-blue-500/25 group-hover:scale-105 transition-transform">
            <FileText className="w-5 h-5" />
          </div>
          <span className="text-2xl font-black tracking-tight text-white">
            Kernel<span className="bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">CV</span>
          </span>
        </Link>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
          Welcome back
        </h2>
        <p className="mt-1.5 text-xs sm:text-sm text-slate-400">
          Sign in to access your resumes, ATS analytics, and Pro templates.
        </p>
      </div>

      {/* Main Card */}
      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md z-10 px-4">
        <div className="bg-slate-900/80 backdrop-blur-xl border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl relative">
          {/* Social Auth Providers Grid */}
          <div className="space-y-2.5 mb-6">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 text-center">
              Continue with One-Click
            </p>

            <div className="grid grid-cols-2 gap-2.5">
              {/* Google / Gmail */}
              <button
                type="button"
                onClick={() => handleSocialSignIn('google')}
                disabled={!!socialLoading || isLoading}
                className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700 text-xs font-semibold text-white transition-all hover:scale-[1.02] active:scale-95"
                title="Sign in with Google / Gmail"
              >
                <svg className="w-4 h-4 flex-shrink-0" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                <span className="truncate">Google</span>
              </button>

              {/* GitHub */}
              <button
                type="button"
                onClick={() => handleSocialSignIn('github')}
                disabled={!!socialLoading || isLoading}
                className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700 text-xs font-semibold text-white transition-all hover:scale-[1.02] active:scale-95"
                title="Sign in with GitHub"
              >
                <Github className="w-4 h-4 text-slate-300 flex-shrink-0" />
                <span className="truncate">GitHub</span>
              </button>
            </div>
          </div>

          {/* Divider */}
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-800" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-slate-900 px-3 text-slate-500 font-semibold text-[10px] tracking-wider">
                Or sign in with
              </span>
            </div>
          </div>

          {/* Auth Method Switcher (Email vs Phone Number) */}
          <div className="grid grid-cols-2 p-1 bg-slate-800/80 rounded-xl mb-5">
            <button
              type="button"
              onClick={() => {
                setAuthMethod('email')
                setErrorMessage(null)
              }}
              className={`py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                authMethod === 'email'
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Email / Password</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setAuthMethod('phone')
                setErrorMessage(null)
              }}
              className={`py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                authMethod === 'phone'
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Phone className="w-3.5 h-3.5" />
              <span>Phone + OTP</span>
            </button>
          </div>

          {/* Alert Messages */}
          {errorMessage && (
            <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {successMessage && (
            <div className="mb-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{successMessage}</span>
            </div>
          )}

          {/* 1. EMAIL FORM */}
          {authMethod === 'email' && (
            <form onSubmit={handleEmailSignIn} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                    <Mail className="w-4 h-4" />
                  </div>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    placeholder="you@example.com"
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-800/80 border border-slate-700 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setSuccessMessage(null)
                      setErrorMessage(
                        'Self-service password reset via email is not enabled yet. Sign in with Phone OTP or Google/GitHub, or contact support via the Contact page.'
                      )
                    }}
                    className="text-xs text-blue-400 hover:text-blue-300 font-medium"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    placeholder="••••••••"
                    className="w-full pl-10 pr-10 py-2.5 bg-slate-800/80 border border-slate-700 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-white"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white font-bold rounded-xl shadow-lg shadow-blue-600/30 transition-all flex items-center justify-center gap-2"
              >
                {isLoading ? (
                  <span>Signing In...</span>
                ) : (
                  <>
                    <span>Sign In to KernelCV</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </Button>
            </form>
          )}

          {/* 2. PHONE + OTP FORM */}
          {authMethod === 'phone' && (
            <form onSubmit={handlePhoneSignIn} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                  Mobile Phone Number
                </label>
                <div className="flex gap-2">
                  <select
                    value={countryCode}
                    onChange={(e) => {
                      setCountryCode(e.target.value)
                      if (otpSent) {
                        setOtpSent(false)
                        setOtp('')
                        setCountdown(0)
                      }
                    }}
                    className="px-3 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-xs font-mono text-white focus:outline-none focus:border-blue-500"
                  >
                    <option value="+91">🇮🇳 +91 (IN)</option>
                    <option value="+1">🇺🇸 +1 (US)</option>
                    <option value="+44">🇬🇧 +44 (UK)</option>
                    <option value="+61">🇦🇺 +61 (AU)</option>
                    <option value="+971">🇦🇪 +971 (AE)</option>
                    <option value="+65">🇸🇬 +65 (SG)</option>
                  </select>

                  <div className="relative flex-1">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                      <Phone className="w-4 h-4" />
                    </div>
                    <input
                      type="tel"
                      value={phoneNumber}
                      onChange={(e) => {
                        setPhoneNumber(e.target.value)
                        if (otpSent) {
                          setOtpSent(false)
                          setOtp('')
                          setCountdown(0)
                        }
                      }}
                      required
                      placeholder="98765 43210"
                      className="w-full pl-9 pr-3 py-2.5 bg-slate-800/80 border border-slate-700 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>

              {!otpSent ? (
                <button
                  type="button"
                  onClick={handleSendOtp}
                  disabled={isSendingOtp}
                  className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 border border-slate-600 text-blue-400 hover:text-blue-300 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>{isSendingOtp ? 'Sending Code...' : 'Send Verification Code (OTP)'}</span>
                </button>
              ) : (
                <div className="space-y-3 animate-fadeIn">
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                        Secret 6-Digit OTP Code
                      </label>
                      <button
                        type="button"
                        onClick={handleSendOtp}
                        disabled={countdown > 0 || isSendingOtp}
                        className="text-xs text-blue-400 hover:text-blue-300 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {isSendingOtp ? 'Sending...' : countdown > 0 ? `Resend in ${countdown}s` : 'Resend Code'}
                      </button>
                    </div>
                    <div className="relative">
                      <input
                        type={showOtp ? 'text' : 'password'}
                        maxLength={6}
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        value={otp}
                        onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                        placeholder="••••••"
                        className="w-full text-center tracking-[0.5em] font-mono font-bold text-xl py-2.5 pr-10 pl-10 bg-slate-800/90 border border-blue-500/50 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowOtp(!showOtp)}
                        aria-label={showOtp ? 'Hide secret OTP' : 'Show secret OTP'}
                        className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-white transition-colors"
                      >
                        {showOtp ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-400 text-center">
                      Type the secret verification code received on your phone
                    </p>
                  </div>

                  <Button
                    type="submit"
                    disabled={isLoading}
                    className="w-full py-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold rounded-xl shadow-lg shadow-emerald-600/30 transition-all flex items-center justify-center gap-2"
                  >
                    {isLoading ? (
                      <span>Verifying...</span>
                    ) : (
                      <>
                        <ShieldCheck className="w-4 h-4" />
                        <span>Verify & Sign In</span>
                      </>
                    )}
                  </Button>
                </div>
              )}
            </form>
          )}

          {/* Footer Card Navigation */}
          <div className="mt-6 pt-4 border-t border-slate-800 text-center">
            <p className="text-xs text-slate-400">
              Don&apos;t have an account?{' '}
              <Link
                href="/auth/register"
                className="text-blue-400 hover:text-blue-300 font-bold underline underline-offset-4"
              >
                Create Account Free
              </Link>
            </p>
          </div>
        </div>

        {/* Security badge */}
        <div className="mt-6 flex items-center justify-center gap-2 text-xs text-slate-500">
          <ShieldCheck className="w-4 h-4 text-emerald-500" />
          <span>256-bit encrypted authentication · Privacy protected</span>
        </div>
      </div>
    </div>
  )
}

export default function SignInPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-900 flex items-center justify-center text-white text-sm">
          Loading authentication...
        </div>
      }
    >
      <SignInContent />
    </Suspense>
  )
}
