'use client'

import React from 'react'
import Link from 'next/link'
import { useSession } from 'next-auth/react'
import { useResume } from '@/contexts/ResumeContext'
import { useSubscription } from '@/contexts/SubscriptionContext'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { AdPlacement } from '@/components/AdPlacement'
import { Navbar } from '@/components/Navbar'
import { Footer } from '@/components/Footer'
import { PremiumPromoBanner } from '@/components/premium/PremiumPromoBanner'
import { LiveEditorHeroPreview } from '@/components/home/LiveEditorHeroPreview'
import { TemplateRecommendationGrid } from '@/components/home/TemplateRecommendationGrid'
import { 
  Sparkles, 
  FileText, 
  Download, 
  Users, 
  Shield, 
  Zap,
  Brain,
  Target,
  ArrowRight,
  TrendingUp,
  Award,
  CheckCircle,
  Star,
  Eye,
  FileCheck2,
  Smartphone,
  Check,
  Crown,
  Clock,
  Sparkle
} from 'lucide-react'

function HomePage() {
  const { data: session } = useSession()
  const { state } = useResume()
  const { isPremium } = useSubscription()
  const { resume } = state

  // Dynamic ATS Score preview for user's draft
  const dynamicAts = React.useMemo(() => {
    let score = 25
    if (resume.personalInfo?.firstName) score += 15
    if (resume.personalInfo?.email) score += 10
    if (resume.personalInfo?.title) score += 10
    if (resume.personalInfo?.summary) score += 15
    if (resume.experiences && resume.experiences.length > 0) score += Math.min(25, resume.experiences.length * 12)
    return Math.min(98, score)
  }, [resume])

  // User is authenticated strictly when session?.user exists
  const isAuthenticated = Boolean(session?.user)

  // ONLY show in-progress user draft IF AND ONLY IF the user is logged in!
  // New visitors / anonymous visitors MUST NEVER see another user's resume data.
  const hasDraft = Boolean(
    isAuthenticated &&
    (resume.personalInfo?.firstName ||
      (resume.experiences && resume.experiences.length > 0) ||
      (resume.skills && resume.skills.length > 0))
  )
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans transition-colors">
      {/* Modern Navbar */}
      <Navbar showActions={false} />

      {/* 1. HERO SECTION - Clean, Professional & High Impact */}
      <section className="relative bg-gradient-to-b from-blue-50/60 via-white to-slate-50 dark:from-slate-900/60 dark:via-slate-950 dark:to-slate-950 pt-24 sm:pt-28 pb-16 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
          <div className="max-w-3xl mx-auto text-center">
            {/* Dynamic Social Proof or Authenticated Greeting Badge */}
            {session?.user ? (
              <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 text-xs sm:text-sm font-bold rounded-full mb-6 border border-emerald-200 dark:border-emerald-700/60 shadow-xs">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>Welcome back, {session.user.name || session.user.email?.split('@')[0]}</span>
                <span className="text-[11px] bg-emerald-200/70 dark:bg-emerald-900/90 text-emerald-900 dark:text-emerald-100 px-2 py-0.5 rounded-full font-semibold">
                  {isPremium ? '👑 ₹9 Pro Member' : 'Free Tier'}
                </span>
              </div>
            ) : (
              <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-indigo-100/80 dark:bg-indigo-950/70 text-indigo-800 dark:text-indigo-200 text-xs sm:text-sm font-bold rounded-full mb-6 border border-indigo-200 dark:border-indigo-700/60">
                <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
                <span>Over 50,000+ Job-Winning Resumes Generated</span>
              </div>
            )}

            {/* Exact Recommended Hero Headline */}
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-slate-900 dark:text-white tracking-tight leading-tight mb-6">
              Build a job-winning resume in{' '}
              <span className="text-indigo-600 dark:text-indigo-400 inline-block">minutes</span>
            </h1>

            {/* 3 Core Value Bullets */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-6 text-sm sm:text-base font-semibold text-slate-700 dark:text-slate-200 mb-8 max-w-2xl mx-auto">
              <div className="flex items-center gap-2">
                <div className="w-5 h-5 rounded-full bg-indigo-100 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-300 flex items-center justify-center flex-shrink-0">
                  <Check className="w-3.5 h-3.5" />
                </div>
                <span>Choose a professional template</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-5 h-5 rounded-full bg-indigo-100 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-300 flex items-center justify-center flex-shrink-0">
                  <Check className="w-3.5 h-3.5" />
                </div>
                <span>Edit content with AI suggestions</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-5 h-5 rounded-full bg-indigo-100 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-300 flex items-center justify-center flex-shrink-0">
                  <Check className="w-3.5 h-3.5" />
                </div>
                <span>Download an ATS-friendly PDF</span>
              </div>
            </div>

            {/* Dynamic Primary & Secondary Call To Actions based on Session State */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-8">
              <Link href="/builder" className="w-full sm:w-auto">
                <button 
                  type="button"
                  className="w-full sm:w-auto px-8 py-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 !text-white font-extrabold text-base shadow-xl shadow-indigo-600/25 flex items-center justify-center gap-2.5 transition-all hover:scale-105"
                >
                  <Sparkles className="w-5 h-5 !text-white" />
                  <span className="!text-white">
                    {session?.user ? 'Continue My Resume' : 'Create My Resume Free'}
                  </span>
                  <ArrowRight className="w-5 h-5 !text-white" />
                </button>
              </Link>
              <Link href="#template-gallery" className="w-full sm:w-auto">
                <button 
                  type="button"
                  className="w-full sm:w-auto px-7 py-4 rounded-xl border-2 border-slate-300 dark:border-slate-700 hover:border-indigo-600 dark:hover:border-indigo-400 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 font-bold text-base shadow-xs flex items-center justify-center gap-2 transition-all hover:scale-105 cursor-pointer"
                >
                  <Eye className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                  <span>View Templates</span>
                </button>
              </Link>
            </div>

            {/* Dynamic In-Progress Draft Card: STRICTLY rendered ONLY when user is LOGGED IN */}
            {isAuthenticated && hasDraft && (
              <div className="mb-8 max-w-xl mx-auto bg-white/95 dark:bg-slate-900/95 backdrop-blur-md p-4 sm:p-5 rounded-2xl border-2 border-indigo-200 dark:border-indigo-800/80 shadow-md text-left flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-indigo-600 dark:bg-indigo-400 animate-pulse" />
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">Resume In Progress</span>
                    <span className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold px-2 py-0.5 rounded-full border border-slate-200 dark:border-slate-700">
                      ATS: {dynamicAts}%
                    </span>
                  </div>
                  <h4 className="font-bold text-slate-900 dark:text-white text-sm">
                    {resume.personalInfo?.firstName ? `${resume.personalInfo.firstName}'s Resume` : 'Active Draft'}
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Role: <strong className="text-slate-700 dark:text-slate-200">{resume.personalInfo?.title || 'Not specified'}</strong> · Template: <strong className="text-slate-700 dark:text-slate-200 capitalize">{resume.template || 'Clean Pro'}</strong>
                  </p>
                </div>
                <Link href="/builder" className="shrink-0">
                  <button
                    type="button"
                    className="w-full sm:w-auto px-4 py-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/70 hover:bg-indigo-100 dark:hover:bg-indigo-900/80 text-indigo-700 dark:text-indigo-200 font-bold text-xs border border-indigo-200 dark:border-indigo-700/70 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <span>Resume Editing</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </Link>
              </div>
            )}

            {/* Trust Micro-Badges */}
            <div className="flex flex-wrap items-center justify-center gap-6 text-xs sm:text-sm text-slate-500 font-medium">
              <div className="flex items-center gap-1.5">
                <CheckCircle className="w-4 h-4 text-emerald-500" />
                <span>100% Free To Build</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Shield className="w-4 h-4 text-emerald-500" />
                <span>No Credit Card Required</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Award className="w-4 h-4 text-emerald-500" />
                <span>Fortune 500 ATS Optimized</span>
              </div>
            </div>
          </div>

          {/* Social Proof Stats Bar */}
          <div className="mt-14 max-w-4xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-6 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <div className="text-center">
              <div className="text-2xl sm:text-3xl font-black text-blue-600 mb-1">50K+</div>
              <div className="text-xs text-slate-600 font-medium">Resumes Created</div>
            </div>
            <div className="text-center border-l border-slate-100">
              <div className="text-2xl sm:text-3xl font-black text-emerald-600 mb-1">99%</div>
              <div className="text-xs text-slate-600 font-medium">ATS Pass Rate</div>
            </div>
            <div className="text-center border-l border-slate-100">
              <div className="text-2xl sm:text-3xl font-black text-indigo-600 mb-1">10+</div>
              <div className="text-xs text-slate-600 font-medium">Single-Column Templates</div>
            </div>
            <div className="text-center border-l border-slate-100">
              <div className="text-2xl sm:text-3xl font-black text-amber-500 mb-1">4.9★</div>
              <div className="text-xs text-slate-600 font-medium">Candidate Satisfaction</div>
            </div>
          </div>
        </div>
      </section>

      {/* 1B. AD PLACEMENT - TOP LEADERBOARD */}
      <section className="bg-white py-4 border-b border-slate-200/80">
        <div className="max-w-5xl mx-auto px-4 flex justify-center">
          <div className="hidden sm:block w-full max-w-[728px]">
            <AdPlacement size="banner" placeholder="Advertisement - 728x90 Top Leaderboard" />
          </div>
          <div className="sm:hidden w-full max-w-[320px]">
            <AdPlacement size="mobile-banner" placeholder="Advertisement - 320x50 Mobile" />
          </div>
        </div>
      </section>

      {/* 2. LIVE TWO-PANE EDITOR PREVIEW SHOWCASE */}
      <LiveEditorHeroPreview />

      {/* 2B. AD PLACEMENT - MID CONTENT RESPONSIVE BANNER */}
      <section className="bg-slate-100/80 py-6 border-y border-slate-200">
        <div className="max-w-5xl mx-auto px-4 flex justify-center">
          <div className="hidden sm:block w-full max-w-[728px]">
            <AdPlacement size="banner" placeholder="Sponsor - 728x90 Top Career Tools" />
          </div>
          <div className="sm:hidden w-full max-w-[320px]">
            <AdPlacement size="mobile-rectangle" placeholder="Advertisement - 320x250" />
          </div>
        </div>
      </section>

      {/* 3. TARGETED TEMPLATE GALLERY WITH USER-TYPE RECOMMENDATIONS */}
      <TemplateRecommendationGrid />

      {/* 3B. AD PLACEMENT - RECTANGLE & SQUARE SLOTS */}
      <section className="bg-white py-8 border-y border-slate-200/80">
        <div className="max-w-5xl mx-auto px-4 flex flex-col md:flex-row items-center justify-center gap-6">
          <div className="w-full md:w-auto flex justify-center">
            <AdPlacement size="rectangle" placeholder="Featured Career Resource - 300x250" />
          </div>
          <div className="hidden lg:block">
            <AdPlacement size="square" placeholder="Interview Prep Partner - 250x250" />
          </div>
        </div>
      </section>

      {/* 4. TRUST & CORE CAPABILITIES (4 Key Pillars) */}
      <section className="py-20 bg-slate-50 border-t border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-bold uppercase tracking-wider mb-3">
              <Award className="w-3.5 h-3.5 text-blue-600" />
              Engineered For Results
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              Why Job Seekers Choose Our Clean Professional Architecture
            </h2>
            <p className="mt-3 text-base sm:text-lg text-slate-600">
              Built on proven recruiter guidelines: real selectable text, zero parsing errors, and instant export.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Pillar 1: ATS Friendly */}
            <Card className="border border-slate-200 hover:border-blue-500 hover:shadow-lg transition-all duration-300">
              <CardHeader>
                <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center text-blue-600 mb-3">
                  <FileCheck2 className="w-6 h-6" />
                </div>
                <CardTitle className="text-lg font-bold text-slate-900">
                  ATS-Friendly Export
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Single-column layouts with standard headings and selectable text. Avoids complex tables, text boxes, and graphics that break applicant tracking parsers.
                </p>
              </CardContent>
            </Card>

            {/* Pillar 2: One-Click Tailoring */}
            <Card className="border border-slate-200 hover:border-blue-500 hover:shadow-lg transition-all duration-300">
              <CardHeader>
                <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-600 mb-3">
                  <Target className="w-6 h-6" />
                </div>
                <CardTitle className="text-lg font-bold text-slate-900">
                  One-Click Tailoring
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Paste your target job description to instantly analyze keyword gaps, missing hard skills, and receive metric-focused bullet improvements.
                </p>
              </CardContent>
            </Card>

            {/* Pillar 3: PDF / Word Download */}
            <Card className="border border-slate-200 hover:border-blue-500 hover:shadow-lg transition-all duration-300">
              <CardHeader>
                <div className="w-12 h-12 rounded-xl bg-purple-100 flex items-center justify-center text-purple-600 mb-3">
                  <Download className="w-6 h-6" />
                </div>
                <CardTitle className="text-lg font-bold text-slate-900">
                  PDF & Word Download
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Download crisp vector A4 PDFs or native Microsoft Word (.docx) documents completely client-side with zero server latency.
                </p>
              </CardContent>
            </Card>

            {/* Pillar 4: Mobile Responsive */}
            <Card className="border border-slate-200 hover:border-blue-500 hover:shadow-lg transition-all duration-300">
              <CardHeader>
                <div className="w-12 h-12 rounded-xl bg-amber-100 flex items-center justify-center text-amber-600 mb-3">
                  <Smartphone className="w-6 h-6" />
                </div>
                <CardTitle className="text-lg font-bold text-slate-900">
                  Mobile Responsive
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Two-pane editor on desktop, streamlined tabbed interface on mobile. Build, preview, and download your resume effortlessly from any screen.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* 5. FINAL HIGH-CONVERSION CTA */}
      <section className="relative py-20 bg-slate-900 text-white overflow-hidden">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-blue-900/60 text-blue-300 text-xs font-bold rounded-full mb-4 border border-blue-700">
            <Sparkles className="w-3.5 h-3.5 text-blue-400" />
            <span>Ready in under 5 minutes</span>
          </div>
          
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight mb-5">
            Start building your resume
          </h2>
          <p className="text-base sm:text-lg text-slate-300 max-w-2xl mx-auto mb-8 leading-relaxed">
            Take advantage of AI-suggested bullet points, verified ATS templates, and instant offline PDF export.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Link href="/builder">
              <button 
                type="button"
                className="w-full sm:w-auto px-8 py-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 !text-white font-extrabold text-base shadow-xl shadow-indigo-600/30 flex items-center justify-center gap-2.5 transition-all hover:scale-105"
              >
                <Sparkles className="w-5 h-5 !text-white" />
                <span className="!text-white">Create My Resume Free</span>
                <ArrowRight className="w-5 h-5 !text-white" />
              </button>
            </Link>
            <Link href="/templates">
              <button 
                type="button"
                className="w-full sm:w-auto px-7 py-4 rounded-xl border border-slate-700 hover:border-slate-500 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-base transition-all hover:scale-105"
              >
                <span>Browse All 10 Templates</span>
              </button>
            </Link>
          </div>
          
          <div className="mt-8 flex items-center justify-center gap-6 text-xs text-slate-400">
            <span>✓ No credit card required</span>
            <span>·</span>
            <span>✓ 100% Free download</span>
            <span>·</span>
            <span>✓ ATS verified format</span>
          </div>
        </div>
      </section>

      {/* 5B. AD PLACEMENT - BOTTOM LEADERBOARD */}
      <section className="bg-slate-100 py-6 border-t border-slate-200">
        <div className="max-w-5xl mx-auto px-4 flex justify-center">
          <div className="hidden sm:block w-full max-w-[728px]">
            <AdPlacement size="banner" placeholder="Advertisement - 728x90 Bottom Leaderboard" />
          </div>
          <div className="sm:hidden w-full max-w-[320px]">
            <AdPlacement size="mobile-banner" placeholder="Advertisement - 320x50 Mobile" />
          </div>
        </div>
      </section>

      {/* Footer */}
      <Footer />
    </div>
  )
}

export default HomePage
