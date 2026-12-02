'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { Navbar } from '@/components/Navbar'
import { Footer } from '@/components/Footer'
import { useToast } from '@/contexts/ToastContext'
import { Mail, MapPin, Clock, Check, Send, MessageSquare } from 'lucide-react'

export default function ContactPage() {
  const { showSuccess, showError } = useToast()
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    message: '',
  })
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)

    try {
      const subject = `KernelCV Inquiry from ${formData.name}`
      const mailtoLink = `mailto:sourav.kumar@uniwaystart.in?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(
        `Name: ${formData.name}\nEmail: ${formData.email}\n\nMessage:\n${formData.message}`
      )}`

      window.open(mailtoLink, '_blank')
      showSuccess('Email client opened! Please send your message.')
      setFormData({ name: '', email: '', message: '' })
    } catch {
      showError('Failed to open email client. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col">
      <Navbar showActions={false} />

      {/* Hero Section */}
      <section className="pt-32 pb-16 bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-slate-950 dark:via-slate-900 dark:to-indigo-950/60 border-b border-slate-200/70 dark:border-slate-800">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center px-3 py-1 bg-blue-100 dark:bg-blue-950/70 text-blue-800 dark:text-blue-200 border border-blue-200/80 dark:border-blue-800/60 text-sm font-medium rounded-full mb-4">
            <MessageSquare className="w-4 h-4 mr-1.5" />
            We&apos;re Here to Help
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 dark:text-white mb-4">
            Contact{' '}
            <span className="bg-gradient-to-r from-blue-600 to-purple-600 dark:from-blue-400 dark:to-purple-400 bg-clip-text text-transparent">
              Us
            </span>
          </h1>
          <p className="text-lg sm:text-xl text-gray-700 dark:text-slate-300 max-w-2xl mx-auto">
            Have questions, feedback, or need help? Send us a message and our team will get back to you promptly.
          </p>
        </div>
      </section>

      {/* Main Contact Section */}
      <section className="py-16 sm:py-20 bg-slate-50 dark:bg-slate-950 flex-1">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-14 items-start">
            {/* Left Column: Message Card */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-lg border border-slate-200/80 dark:border-slate-800 p-6 sm:p-8">
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-6">
                Send us a message
              </h2>

              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label htmlFor="name" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                    Full Name *
                  </label>
                  <Input
                    id="name"
                    name="name"
                    type="text"
                    required
                    value={formData.name}
                    onChange={handleInputChange}
                    placeholder="Enter your full name"
                    className="rounded-xl"
                  />
                </div>

                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                    Email Address *
                  </label>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    required
                    value={formData.email}
                    onChange={handleInputChange}
                    placeholder="Enter your email address"
                    className="rounded-xl"
                  />
                </div>

                <div>
                  <label htmlFor="message" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                    Message *
                  </label>
                  <Textarea
                    id="message"
                    name="message"
                    required
                    rows={5}
                    value={formData.message}
                    onChange={handleInputChange}
                    placeholder="Tell us about your project or requirements..."
                    className="rounded-xl"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3 px-6 rounded-xl bg-blue-600 hover:bg-blue-700 !text-white font-semibold text-sm shadow-sm flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
                >
                  {isSubmitting ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Sending...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4 !text-white" />
                      <span className="!text-white">Send Message</span>
                    </>
                  )}
                </button>
              </form>
            </div>

            {/* Right Column: Contact Information & Why Choose Us */}
            <div className="lg:pt-2">
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-6">
                Contact Information
              </h2>

              <div className="space-y-5">
                <div className="flex items-start gap-3.5">
                  <Mail className="w-5 h-5 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Email</h3>
                    <a
                      href="mailto:sourav.kumar@uniwaystart.in"
                      className="text-sm text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                    >
                      sourav.kumar@uniwaystart.in
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <Clock className="w-5 h-5 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Response Time</h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300">
                      We typically respond within 24 hours
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <MapPin className="w-5 h-5 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Location</h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300">
                      Global - Remote Services
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-8 p-6 rounded-2xl bg-blue-50 dark:bg-slate-900/90 border border-blue-100 dark:border-blue-800/50">
                <h3 className="text-base font-bold text-blue-900 dark:text-blue-200 mb-3">
                  Why Choose Us?
                </h3>
                <ul className="space-y-2.5 text-sm text-blue-700 dark:text-blue-300">
                  <li className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-blue-600 dark:text-blue-400 flex-shrink-0" />
                    <span>Expert team with 5+ years experience</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-blue-600 dark:text-blue-400 flex-shrink-0" />
                    <span>Cutting-edge technology solutions</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-blue-600 dark:text-blue-400 flex-shrink-0" />
                    <span>24/7 support and maintenance</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 bg-gradient-to-r from-blue-600 via-purple-600 to-blue-800">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold text-white mb-4">
            Ready to Build Your Resume?
          </h2>
          <p className="text-xl text-blue-100 mb-8">
            Don&apos;t wait - start creating your professional resume today with our AI-powered builder.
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
            <Link href="/about">
              <button
                type="button"
                style={{ backgroundColor: 'rgba(15, 23, 42, 0.35)', color: '#ffffff', border: '2px solid rgba(255, 255, 255, 0.9)' }}
                className="inline-flex items-center justify-center rounded-xl font-bold h-12 px-6 text-base w-full sm:w-auto cta-outline-hero hover:scale-105 transition-all shadow-md cursor-pointer"
              >
                <span style={{ color: '#ffffff' }}>Learn More</span>
              </button>
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  )
}
