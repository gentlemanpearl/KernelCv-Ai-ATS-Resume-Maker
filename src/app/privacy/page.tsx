'use client'

import Link from 'next/link'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Navbar } from '@/components/Navbar'
import { Footer } from '@/components/Footer'
import { 
  FileText, 
  Shield, 
  Lock, 
  Eye, 
  Database, 
  CheckCircle,
  ArrowLeft,
  AlertTriangle,
  Users,
  Globe,
  Server,
  Key
} from 'lucide-react'

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50">
      {/* Modern Navbar */}
      <Navbar showActions={false} />

      {/* Hero Section - Adjusted for fixed navbar */}
      <section className="pt-32 pb-20 bg-gradient-to-br from-blue-50 via-white to-purple-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center px-3 py-1 bg-green-100 text-green-800 text-sm font-medium rounded-full mb-4">
            <Shield className="w-4 h-4 mr-1" />
            Privacy-First Approach
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">
            Privacy <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">Policy</span>
          </h1>
          <p className="text-xl text-gray-700 mb-8 max-w-3xl mx-auto">
            Your privacy is our top priority. Learn how we protect your data and maintain complete transparency 
            in our data handling practices.
          </p>
          <div className="text-sm text-gray-600">
            Last updated: December 2024
          </div>
        </div>
      </section>

      {/* Privacy Highlights */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">Our Privacy Promise</h2>
            <p className="text-xl text-gray-700">
              We believe your personal data should remain private and secure
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            <Card className="text-center hover:shadow-lg transition-all duration-300 hover:-translate-y-1">
              <CardHeader>
                <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <Lock className="w-6 h-6 text-green-600" />
                </div>
                <CardTitle>Local Processing</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-700">
                  All AI processing happens locally on your device. Your data never leaves your computer.
                </p>
              </CardContent>
            </Card>

            <Card className="text-center hover:shadow-lg transition-all duration-300 hover:-translate-y-1">
              <CardHeader>
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <Database className="w-6 h-6 text-blue-600" />
                </div>
                <CardTitle>No Data Storage</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-700">
                  We don't store your resume data on our servers. Everything is processed locally.
                </p>
              </CardContent>
            </Card>

            <Card className="text-center hover:shadow-lg transition-all duration-300 hover:-translate-y-1">
              <CardHeader>
                <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <Eye className="w-6 h-6 text-purple-600" />
                </div>
                <CardTitle>No Tracking</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-700">
                  We don't track your browsing behavior or collect analytics on your resume content.
                </p>
              </CardContent>
            </Card>

            <Card className="text-center hover:shadow-lg transition-all duration-300 hover:-translate-y-1">
              <CardHeader>
                <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <Key className="w-6 h-6 text-orange-600" />
                </div>
                <CardTitle>You Own Your Data</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-700">
                  Your resume data belongs to you. Export it anytime in multiple formats.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Privacy Policy Content */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="prose prose-lg max-w-none">
            
            <div className="mb-12">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">1. Information We Collect</h2>
              <div className="bg-white rounded-lg p-6 shadow-sm">
                <h3 className="text-lg font-semibold text-gray-900 mb-3">Personal Information</h3>
                <p className="text-gray-700 mb-4">
                  When you use KernelCV, we may collect the following information:
                </p>
                <ul className="list-disc list-inside text-gray-700 space-y-2">
                  <li>Account information (email address, name) if you choose to create an account</li>
                  <li>Resume content that you input into our application</li>
                  <li>Usage analytics (page views, feature usage) - anonymized and aggregated</li>
                  <li>Device information (browser type, operating system) for technical support</li>
                </ul>
              </div>
            </div>

            <div className="mb-12">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">2. How We Use Your Information</h2>
              <div className="bg-white rounded-lg p-6 shadow-sm">
                <p className="text-gray-700 mb-4">
                  We use your information solely to provide and improve our services:
                </p>
                <ul className="list-disc list-inside text-gray-700 space-y-2">
                  <li>Process your resume data locally using AI models</li>
                  <li>Provide personalized suggestions and improvements</li>
                  <li>Generate ATS-optimized content</li>
                  <li>Improve our application performance and user experience</li>
                  <li>Provide customer support when requested</li>
                </ul>
              </div>
            </div>

            <div className="mb-12">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">3. Data Processing and Storage</h2>
              <div className="bg-green-50 border border-green-200 rounded-lg p-6">
                <div className="flex items-start">
                  <CheckCircle className="w-6 h-6 text-green-600 mr-3 mt-1 flex-shrink-0" />
                  <div>
                    <h3 className="text-lg font-semibold text-green-800 mb-2">Local Processing Only</h3>
                    <p className="text-green-700">
                      All AI processing, including content generation, ATS optimization, and resume analysis, 
                      happens locally on your device using the Ollama AI framework. Your resume data never 
                      leaves your computer and is not transmitted to our servers.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mb-12">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">4. Data Sharing and Disclosure</h2>
              <div className="bg-white rounded-lg p-6 shadow-sm">
                <p className="text-gray-700 mb-4">
                  We do not share, sell, or disclose your personal information to third parties, except in the following limited circumstances:
                </p>
                <ul className="list-disc list-inside text-gray-700 space-y-2">
                  <li>With your explicit consent</li>
                  <li>To comply with legal obligations or court orders</li>
                  <li>To protect our rights, property, or safety, or that of our users</li>
                  <li>In connection with a business transfer or acquisition</li>
                </ul>
              </div>
            </div>

            <div className="mb-12">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">5. Data Security</h2>
              <div className="bg-white rounded-lg p-6 shadow-sm">
                <p className="text-gray-700 mb-4">
                  We implement appropriate technical and organizational measures to protect your information:
                </p>
                <ul className="list-disc list-inside text-gray-700 space-y-2">
                  <li>Local processing eliminates server-side data breaches</li>
                  <li>Encrypted data transmission for any necessary server communication</li>
                  <li>Regular security audits and updates</li>
                  <li>Access controls and authentication measures</li>
                  <li>Secure development practices and code reviews</li>
                </ul>
              </div>
            </div>

            <div className="mb-12">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">6. Your Rights and Choices</h2>
              <div className="bg-white rounded-lg p-6 shadow-sm">
                <p className="text-gray-700 mb-4">
                  You have the following rights regarding your personal information:
                </p>
                <ul className="list-disc list-inside text-gray-700 space-y-2">
                  <li><strong>Access:</strong> Request a copy of any personal information we hold about you</li>
                  <li><strong>Correction:</strong> Request correction of inaccurate or incomplete information</li>
                  <li><strong>Deletion:</strong> Request deletion of your personal information</li>
                  <li><strong>Portability:</strong> Export your resume data in multiple formats</li>
                  <li><strong>Objection:</strong> Object to processing of your personal information</li>
                  <li><strong>Withdrawal:</strong> Withdraw consent for data processing at any time</li>
                </ul>
              </div>
            </div>

            <div className="mb-12">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">7. Cookies and Tracking</h2>
              <div className="bg-white rounded-lg p-6 shadow-sm">
                <p className="text-gray-700 mb-4">
                  We use minimal cookies and tracking technologies:
                </p>
                <ul className="list-disc list-inside text-gray-700 space-y-2">
                  <li>Essential cookies for application functionality</li>
                  <li>Analytics cookies (anonymized) to improve user experience</li>
                  <li>No third-party advertising cookies</li>
                  <li>No cross-site tracking or behavioral profiling</li>
                </ul>
                <p className="text-gray-700 mt-4">
                  You can control cookie settings through your browser preferences.
                </p>
              </div>
            </div>

            <div className="mb-12">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">8. Children's Privacy</h2>
              <div className="bg-white rounded-lg p-6 shadow-sm">
                <p className="text-gray-700">
                  KernelCV is not intended for children under 13 years of age. We do not knowingly collect 
                  personal information from children under 13. If you are a parent or guardian and believe 
                  your child has provided us with personal information, please contact us immediately.
                </p>
              </div>
            </div>

            <div className="mb-12">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">9. International Data Transfers</h2>
              <div className="bg-white rounded-lg p-6 shadow-sm">
                <p className="text-gray-700">
                  Since all data processing occurs locally on your device, there are no international data 
                  transfers of your personal information. Your data remains on your device and is not 
                  transmitted across international borders.
                </p>
              </div>
            </div>

            <div className="mb-12">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">10. Changes to This Policy</h2>
              <div className="bg-white rounded-lg p-6 shadow-sm">
                <p className="text-gray-700">
                  We may update this Privacy Policy from time to time. We will notify you of any changes 
                  by posting the new Privacy Policy on this page and updating the "Last updated" date. 
                  We encourage you to review this Privacy Policy periodically for any changes.
                </p>
              </div>
            </div>

            <div className="mb-12">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">11. Contact Us</h2>
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
                <p className="text-gray-700 mb-4">
                  If you have any questions about this Privacy Policy or our data practices, please contact us:
                </p>
                <div className="space-y-2 text-gray-700">
                  <p><strong>Email:</strong> privacy@kernelcv.com</p>
                  <p><strong>Address:</strong> KernelCV Privacy Team, 123 Innovation Drive, Tech City, TC 12345</p>
                  <p><strong>Phone:</strong> +1 (555) 123-4567</p>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-r from-blue-600 via-purple-600 to-blue-800">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold text-white mb-4">
            Questions About Privacy?
          </h2>
          <p className="text-xl text-blue-100 mb-8">
            We're committed to transparency and protecting your privacy. Contact us with any questions.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/contact">
              <button
                type="button"
                style={{ backgroundColor: '#ffffff', color: '#1d4ed8', border: '2px solid #ffffff' }}
                className="inline-flex items-center justify-center rounded-xl font-bold h-12 px-6 text-base w-full sm:w-auto cta-white-btn hover:scale-105 transition-all shadow-lg cursor-pointer"
              >
                <span style={{ color: '#1d4ed8' }}>Contact Us</span>
              </button>
            </Link>
            <Link href="/builder">
              <button
                type="button"
                style={{ backgroundColor: 'rgba(15, 23, 42, 0.35)', color: '#ffffff', border: '2px solid rgba(255, 255, 255, 0.9)' }}
                className="inline-flex items-center justify-center rounded-xl font-bold h-12 px-6 text-base w-full sm:w-auto cta-outline-hero hover:scale-105 transition-all shadow-md cursor-pointer"
              >
                <span style={{ color: '#ffffff' }}>Start Building</span>
              </button>
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  )
}
