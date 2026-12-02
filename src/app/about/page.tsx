'use client'

import Link from 'next/link'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Navbar } from '@/components/Navbar'
import { Footer } from '@/components/Footer'
import {
  Target,
  Shield,
  Heart,
  Zap,
  CheckCircle,
  Mail,
} from 'lucide-react'

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50 dark:from-slate-950 dark:to-slate-900">
      {/* Modern Navbar */}
      <Navbar showActions={false} />

      {/* Hero Section - Adjusted for fixed navbar */}
      <section className="pt-32 pb-20 bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-slate-950 dark:via-slate-900 dark:to-indigo-950/60 border-b border-slate-200/70 dark:border-slate-800">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 dark:text-white mb-6">
            About <span className="bg-gradient-to-r from-blue-600 to-purple-600 dark:from-blue-400 dark:to-purple-400 bg-clip-text text-transparent">KernelCV</span>
          </h1>
          <p className="text-xl text-gray-700 dark:text-slate-300 mb-8 max-w-3xl mx-auto">
            We&apos;re on a mission to democratize professional resume building by combining the power of AI 
            with privacy-first principles, helping millions of job seekers create winning resumes.
          </p>
        </div>
      </section>

      {/* Mission & Vision */}
      <section className="py-20 bg-white dark:bg-slate-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-6">Our Mission</h2>
              <p className="text-lg text-gray-700 dark:text-slate-300 mb-6">
                To empower every job seeker with AI-powered tools that create professional, 
                ATS-optimized resumes while maintaining complete privacy and data security.
              </p>
              <div className="space-y-4">
                <div className="flex items-start">
                  <CheckCircle className="w-6 h-6 text-green-500 mr-3 mt-1 flex-shrink-0" />
                  <div>
                    <h3 className="font-semibold text-gray-900 dark:text-white">Privacy-First Approach</h3>
                    <p className="text-gray-600 dark:text-slate-300">Your data stays on your device. No cloud storage, no data mining.</p>
                  </div>
                </div>
                <div className="flex items-start">
                  <CheckCircle className="w-6 h-6 text-green-500 mr-3 mt-1 flex-shrink-0" />
                  <div>
                    <h3 className="font-semibold text-gray-900 dark:text-white">AI-Powered Intelligence</h3>
                    <p className="text-gray-600 dark:text-slate-300">Advanced AI models help you craft compelling content and optimize for ATS systems.</p>
                  </div>
                </div>
                <div className="flex items-start">
                  <CheckCircle className="w-6 h-6 text-green-500 mr-3 mt-1 flex-shrink-0" />
                  <div>
                    <h3 className="font-semibold text-gray-900 dark:text-white">Accessibility for All</h3>
                    <p className="text-gray-600 dark:text-slate-300">Free forever, no credit card required, works on any device.</p>
                  </div>
                </div>
              </div>
            </div>
            <div className="relative">
              <div className="bg-gradient-to-br from-blue-100 to-purple-100 dark:from-slate-800 dark:to-indigo-950/70 rounded-2xl p-8 border border-blue-200/70 dark:border-slate-700">
                <div className="grid grid-cols-2 gap-6">
                  <div className="text-center">
                    <div className="text-3xl font-bold text-blue-600 dark:text-blue-400 mb-2">50K+</div>
                    <div className="text-sm text-gray-600 dark:text-slate-300">Resumes Created</div>
                  </div>
                  <div className="text-center">
                    <div className="text-3xl font-bold text-green-600 dark:text-emerald-400 mb-2">95%</div>
                    <div className="text-sm text-gray-600 dark:text-slate-300">ATS Success Rate</div>
                  </div>
                  <div className="text-center">
                    <div className="text-3xl font-bold text-purple-600 dark:text-purple-400 mb-2">2.5M</div>
                    <div className="text-sm text-gray-600 dark:text-slate-300">AI Suggestions</div>
                  </div>
                  <div className="text-center">
                    <div className="text-3xl font-bold text-orange-600 dark:text-amber-400 mb-2">4.9★</div>
                    <div className="text-sm text-gray-600 dark:text-slate-300">User Rating</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Our Story */}
      <section className="py-20 bg-gray-50 dark:bg-slate-950">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">Our Story</h2>
            <p className="text-xl text-gray-700 dark:text-slate-300">
              Born from the frustration of traditional resume builders
            </p>
          </div>
          
          <div className="prose prose-lg max-w-none">
            <p className="text-gray-700 dark:text-slate-300 mb-6">
              KernelCV was founded by a team of software engineers and career architects
              who were frustrated with the limitations of traditional resume builders. We noticed that 
              most tools either compromised user privacy by storing unencrypted data in the cloud, or provided 
              bloated graphical templates that fail ATS parsers.
            </p>
            
            <p className="text-gray-700 dark:text-slate-300 mb-6">
              Our solution was to create KernelCV: a core, single-column, ATS-proof resume engine that runs directly 
              on your device. By combining strict typographic hierarchy with Gemini AI intelligence, we deliver 
              high-impact bullet quantification and keyword tailoring with zero parsing traps.
            </p>
            
            <p className="text-gray-700 dark:text-slate-300">
              Today, KernelCV helps thousands of job seekers create high-signal resumes that stand out 
              in competitive recruitment pipelines, all while maintaining complete control over their personal data.
            </p>
          </div>
        </div>
      </section>

      {/* Values Section */}
      <section className="py-20 bg-white dark:bg-slate-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">Our Values</h2>
            <p className="text-xl text-gray-700 dark:text-slate-300">
              The principles that guide everything we do
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            <Card className="text-center hover:shadow-lg transition-all duration-300 hover:-translate-y-1">
              <CardHeader>
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <Shield className="w-6 h-6 text-blue-600" />
                </div>
                <CardTitle>Privacy First</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-700">
                  Your data never leaves your device. We believe in complete user privacy and data sovereignty.
                </p>
              </CardContent>
            </Card>

            <Card className="text-center hover:shadow-lg transition-all duration-300 hover:-translate-y-1">
              <CardHeader>
                <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <Target className="w-6 h-6 text-green-600" />
                </div>
                <CardTitle>User-Centric</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-700">
                  Every feature is designed with the user&apos;s success in mind. We prioritize user experience above all.
                </p>
              </CardContent>
            </Card>

            <Card className="text-center hover:shadow-lg transition-all duration-300 hover:-translate-y-1">
              <CardHeader>
                <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <Zap className="w-6 h-6 text-purple-600" />
                </div>
                <CardTitle>Innovation</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-700">
                  We continuously push the boundaries of what&apos;s possible with AI and resume building technology.
                </p>
              </CardContent>
            </Card>

            <Card className="text-center hover:shadow-lg transition-all duration-300 hover:-translate-y-1">
              <CardHeader>
                <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <Heart className="w-6 h-6 text-orange-600" />
                </div>
                <CardTitle>Accessibility</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-700">
                  Professional resume building should be accessible to everyone, regardless of their background or budget.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-r from-blue-600 via-purple-600 to-blue-800">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold text-white mb-4">
            Ready to Build Your Perfect Resume?
          </h2>
          <p className="text-xl text-blue-100 mb-8">
            Join thousands of professionals who trust KernelCV for their career success
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/builder">
              <button
                type="button"
                style={{ backgroundColor: '#ffffff', color: '#1d4ed8', border: '2px solid #ffffff' }}
                className="inline-flex items-center justify-center rounded-xl font-bold h-12 px-6 text-base w-full sm:w-auto cta-white-btn hover:scale-105 transition-all shadow-lg cursor-pointer"
              >
                <span style={{ color: '#1d4ed8' }}>Start Building Now</span>
              </button>
            </Link>
            <Link href="/contact">
              <button
                type="button"
                style={{ backgroundColor: 'rgba(15, 23, 42, 0.35)', color: '#ffffff', border: '2px solid rgba(255, 255, 255, 0.9)' }}
                className="inline-flex items-center justify-center rounded-xl font-bold h-12 px-6 text-base w-full sm:w-auto cta-outline-hero hover:scale-105 transition-all shadow-md cursor-pointer"
              >
                <Mail className="w-5 h-5 mr-2" style={{ color: '#ffffff' }} />
                <span style={{ color: '#ffffff' }}>Contact Us</span>
              </button>
            </Link>
          </div>
        </div>
      </section>

      {/* Modern Enhanced Footer */}
      <Footer />
    </div>
  )
}
