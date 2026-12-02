'use client'

import Link from 'next/link'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Navbar } from '@/components/Navbar'
import { Footer } from '@/components/Footer'
import { 
  FileText, 
  Scale, 
  Shield, 
  AlertTriangle, 
  CheckCircle,
  ArrowLeft,
  Users,
  Globe,
  Lock,
  Zap,
  Heart
} from 'lucide-react'

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50">
      {/* Modern Navbar */}
      <Navbar showActions={false} />

      {/* Hero Section - Adjusted for fixed navbar */}
      <section className="pt-32 pb-20 bg-gradient-to-br from-blue-50 via-white to-purple-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center px-3 py-1 bg-orange-100 text-orange-800 text-sm font-medium rounded-full mb-4">
            <Scale className="w-4 h-4 mr-1" />
            Legal Terms
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">
            Terms & <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">Conditions</span>
          </h1>
          <p className="text-xl text-gray-700 mb-8 max-w-3xl mx-auto">
            Please read these terms carefully before using KernelCV. By using our service, 
            you agree to be bound by these terms and conditions.
          </p>
          <div className="text-sm text-gray-600">
            Last updated: December 2024
          </div>
        </div>
      </section>

      {/* Key Terms Highlights */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">Key Terms Summary</h2>
            <p className="text-xl text-gray-700">
              Important points about using KernelCV
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            <Card className="text-center hover:shadow-lg transition-all duration-300 hover:-translate-y-1">
              <CardHeader>
                <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <CheckCircle className="w-6 h-6 text-green-600" />
                </div>
                <CardTitle>Free to Use</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-700">
                  KernelCV is free to use with no hidden fees or subscription requirements.
                </p>
              </CardContent>
            </Card>

            <Card className="text-center hover:shadow-lg transition-all duration-300 hover:-translate-y-1">
              <CardHeader>
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <Lock className="w-6 h-6 text-blue-600" />
                </div>
                <CardTitle>Privacy Protected</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-700">
                  Your data is processed locally and never stored on our servers.
                </p>
              </CardContent>
            </Card>

            <Card className="text-center hover:shadow-lg transition-all duration-300 hover:-translate-y-1">
              <CardHeader>
                <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <Users className="w-6 h-6 text-purple-600" />
                </div>
                <CardTitle>User Responsibility</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-700">
                  You are responsible for the accuracy and content of your resume.
                </p>
              </CardContent>
            </Card>

            <Card className="text-center hover:shadow-lg transition-all duration-300 hover:-translate-y-1">
              <CardHeader>
                <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <Shield className="w-6 h-6 text-orange-600" />
                </div>
                <CardTitle>Service Availability</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-700">
                  We strive for 99.9% uptime but cannot guarantee uninterrupted service.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Terms Content */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="prose prose-lg max-w-none">
            
            <div className="mb-12">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">1. Acceptance of Terms</h2>
              <div className="bg-white rounded-lg p-6 shadow-sm">
                <p className="text-gray-700 mb-4">
                  By accessing and using KernelCV ("the Service"), you accept and agree to be bound by the terms 
                  and provision of this agreement. If you do not agree to abide by the above, please do not use this service.
                </p>
                <p className="text-gray-700">
                  These Terms of Service ("Terms") govern your use of our website and services operated by KernelCV 
                  ("us", "we", or "our").
                </p>
              </div>
            </div>

            <div className="mb-12">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">2. Description of Service</h2>
              <div className="bg-white rounded-lg p-6 shadow-sm">
                <p className="text-gray-700 mb-4">
                  KernelCV is an AI-powered resume building platform that provides:
                </p>
                <ul className="list-disc list-inside text-gray-700 space-y-2">
                  <li>Resume templates and formatting tools</li>
                  <li>AI-powered content suggestions and improvements</li>
                  <li>ATS (Applicant Tracking System) optimization features</li>
                  <li>Export capabilities in multiple formats (PDF, DOCX, JSON)</li>
                  <li>Local AI processing using Ollama framework</li>
                </ul>
              </div>
            </div>

            <div className="mb-12">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">3. User Accounts and Registration</h2>
              <div className="bg-white rounded-lg p-6 shadow-sm">
                <p className="text-gray-700 mb-4">
                  While KernelCV can be used without creating an account, certain features may require registration:
                </p>
                <ul className="list-disc list-inside text-gray-700 space-y-2">
                  <li>You must provide accurate and complete information when registering</li>
                  <li>You are responsible for maintaining the confidentiality of your account</li>
                  <li>You must notify us immediately of any unauthorized use of your account</li>
                  <li>We reserve the right to suspend or terminate accounts that violate these terms</li>
                </ul>
              </div>
            </div>

            <div className="mb-12">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">4. User Responsibilities and Conduct</h2>
              <div className="bg-white rounded-lg p-6 shadow-sm">
                <p className="text-gray-700 mb-4">
                  As a user of KernelCV, you agree to:
                </p>
                <ul className="list-disc list-inside text-gray-700 space-y-2">
                  <li>Provide accurate and truthful information in your resume</li>
                  <li>Not use the service for any illegal or unauthorized purpose</li>
                  <li>Not attempt to gain unauthorized access to our systems</li>
                  <li>Not use the service to create resumes for fraudulent purposes</li>
                  <li>Respect intellectual property rights of others</li>
                  <li>Not distribute or share inappropriate or offensive content</li>
                </ul>
              </div>
            </div>

            <div className="mb-12">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">5. Privacy and Data Protection</h2>
              <div className="bg-green-50 border border-green-200 rounded-lg p-6">
                <div className="flex items-start">
                  <Shield className="w-6 h-6 text-green-600 mr-3 mt-1 flex-shrink-0" />
                  <div>
                    <h3 className="text-lg font-semibold text-green-800 mb-2">Privacy-First Approach</h3>
                    <p className="text-green-700 mb-4">
                      KernelCV is designed with privacy as a core principle:
                    </p>
                    <ul className="list-disc list-inside text-green-700 space-y-2">
                      <li>All AI processing occurs locally on your device</li>
                      <li>Your resume data is not stored on our servers</li>
                      <li>We do not track or monitor your resume content</li>
                      <li>You maintain complete control over your data</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>

            <div className="mb-12">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">6. Intellectual Property Rights</h2>
              <div className="bg-white rounded-lg p-6 shadow-sm">
                <p className="text-gray-700 mb-4">
                  Intellectual property rights are protected as follows:
                </p>
                <ul className="list-disc list-inside text-gray-700 space-y-2">
                  <li>You retain ownership of all content you create using KernelCV</li>
                  <li>KernelCV's software, templates, and AI models are our intellectual property</li>
                  <li>You may not reverse engineer, copy, or distribute our software</li>
                  <li>You grant us a limited license to process your data locally for service provision</li>
                </ul>
              </div>
            </div>

            <div className="mb-12">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">7. Service Availability and Modifications</h2>
              <div className="bg-white rounded-lg p-6 shadow-sm">
                <p className="text-gray-700 mb-4">
                  We strive to provide reliable service but cannot guarantee:
                </p>
                <ul className="list-disc list-inside text-gray-700 space-y-2">
                  <li>Uninterrupted or error-free service</li>
                  <li>Compatibility with all devices or browsers</li>
                  <li>Availability of specific features at all times</li>
                  <li>Performance of third-party AI models (Ollama)</li>
                </ul>
                <p className="text-gray-700 mt-4">
                  We reserve the right to modify, suspend, or discontinue the service at any time.
                </p>
              </div>
            </div>

            <div className="mb-12">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">8. Limitation of Liability</h2>
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6">
                <div className="flex items-start">
                  <AlertTriangle className="w-6 h-6 text-yellow-600 mr-3 mt-1 flex-shrink-0" />
                  <div>
                    <h3 className="text-lg font-semibold text-yellow-800 mb-2">Important Legal Notice</h3>
                    <p className="text-yellow-700 mb-4">
                      KernelCV is provided "as is" without warranties of any kind. We are not liable for:
                    </p>
                    <ul className="list-disc list-inside text-yellow-700 space-y-2">
                      <li>Any loss of data or resume content</li>
                      <li>Employment decisions based on resumes created with our service</li>
                      <li>Technical issues or service interruptions</li>
                      <li>Third-party AI model performance or availability</li>
                      <li>Indirect, incidental, or consequential damages</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>

            <div className="mb-12">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">9. Termination</h2>
              <div className="bg-white rounded-lg p-6 shadow-sm">
                <p className="text-gray-700 mb-4">
                  Either party may terminate this agreement at any time:
                </p>
                <ul className="list-disc list-inside text-gray-700 space-y-2">
                  <li>You may stop using the service at any time</li>
                  <li>We may suspend or terminate access for violations of these terms</li>
                  <li>Termination does not affect your ownership of content you created</li>
                  <li>We may discontinue the service with reasonable notice</li>
                </ul>
              </div>
            </div>

            <div className="mb-12">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">10. Governing Law and Disputes</h2>
              <div className="bg-white rounded-lg p-6 shadow-sm">
                <p className="text-gray-700 mb-4">
                  These terms are governed by the laws of the jurisdiction where KernelCV is incorporated. 
                  Any disputes will be resolved through:
                </p>
                <ul className="list-disc list-inside text-gray-700 space-y-2">
                  <li>Good faith negotiation as the first step</li>
                  <li>Binding arbitration if negotiation fails</li>
                  <li>Individual claims only (no class actions)</li>
                  <li>Jurisdiction in our local courts for legal proceedings</li>
                </ul>
              </div>
            </div>

            <div className="mb-12">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">11. Changes to Terms</h2>
              <div className="bg-white rounded-lg p-6 shadow-sm">
                <p className="text-gray-700">
                  We may update these Terms of Service from time to time. We will notify users of any 
                  material changes by posting the new terms on this page and updating the "Last updated" date. 
                  Your continued use of the service after such changes constitutes acceptance of the new terms.
                </p>
              </div>
            </div>

            <div className="mb-12">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">12. Contact Information</h2>
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
                <p className="text-gray-700 mb-4">
                  If you have any questions about these Terms of Service, please contact us:
                </p>
                <div className="space-y-2 text-gray-700">
                  <p><strong>Email:</strong> legal@kernelcv.com</p>
                  <p><strong>Address:</strong> KernelCV Legal Team, 123 Innovation Drive, Tech City, TC 12345</p>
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
            Ready to Get Started?
          </h2>
          <p className="text-xl text-blue-100 mb-8">
            Now that you understand our terms, start building your professional resume with KernelCV.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/builder">
              <button
                type="button"
                style={{ backgroundColor: '#ffffff', color: '#1d4ed8', border: '2px solid #ffffff' }}
                className="inline-flex items-center justify-center rounded-xl font-bold h-12 px-6 text-base w-full sm:w-auto cta-white-btn hover:scale-105 transition-all shadow-lg cursor-pointer"
              >
                <span style={{ color: '#1d4ed8' }}>Start Building</span>
              </button>
            </Link>
            <Link href="/contact">
              <button
                type="button"
                style={{ backgroundColor: 'rgba(15, 23, 42, 0.35)', color: '#ffffff', border: '2px solid rgba(255, 255, 255, 0.9)' }}
                className="inline-flex items-center justify-center rounded-xl font-bold h-12 px-6 text-base w-full sm:w-auto cta-outline-hero hover:scale-105 transition-all shadow-md cursor-pointer"
              >
                <span style={{ color: '#ffffff' }}>Have Questions?</span>
              </button>
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  )
}
