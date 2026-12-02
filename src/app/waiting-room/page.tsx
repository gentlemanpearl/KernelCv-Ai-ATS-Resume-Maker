'use client'

import React, { useEffect, useState, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Clock, ShieldCheck, RefreshCw } from 'lucide-react'

function WaitingRoomContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const rawNext = searchParams.get('next') || '/'
  const nextPath = rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : '/'
  const [secondsLeft, setSecondsLeft] = useState(12)

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          fetch('/api/health', { cache: 'no-store' })
            .then((res) => {
              if (res.ok) router.replace(nextPath)
            })
            .catch(() => {})
          return 12
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(timer)
  }, [router, nextPath])

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center px-4">
      <div className="max-w-md w-full bg-slate-900/90 border border-slate-800 rounded-3xl p-8 text-center shadow-2xl">
        <div className="w-14 h-14 mx-auto mb-5 rounded-2xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400">
          <Clock className="w-7 h-7" />
        </div>
        <h1 className="text-2xl font-extrabold text-white mb-2">You Are in the Virtual Queue</h1>
        <p className="text-sm text-slate-400 leading-relaxed mb-6">
          KernelCV is experiencing unusually high traffic right now. We&apos;re metering entry to keep the builder fast and reliable for everyone.
        </p>

        <div className="bg-slate-800/70 border border-slate-700 rounded-2xl p-4 mb-6">
          <p className="text-xs uppercase tracking-wider font-bold text-slate-400">Next Automatic Check</p>
          <p className="text-3xl font-black text-blue-400 mt-1">{secondsLeft}s</p>
        </div>

        <div className="flex flex-col gap-3">
          <button
            type="button"
            onClick={() => router.replace(nextPath)}
            className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold rounded-xl flex items-center justify-center gap-2 transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Check Availability Now</span>
          </button>
          <Link
            href="/"
            className="text-xs text-slate-400 hover:text-white underline underline-offset-4"
          >
            Return to Home Page
          </Link>
        </div>

        <div className="mt-6 pt-4 border-t border-slate-800 flex items-center justify-center gap-2 text-xs text-slate-500">
          <ShieldCheck className="w-4 h-4 text-emerald-500" />
          <span>Please keep this tab open · Do not clear cookies</span>
        </div>
      </div>
    </div>
  )
}

export default function WaitingRoomPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-950 text-slate-200 flex items-center justify-center text-sm">
          Entering virtual queue...
        </div>
      }
    >
      <WaitingRoomContent />
    </Suspense>
  )
}
