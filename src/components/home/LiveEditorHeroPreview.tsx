'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { 
  Sparkles, 
  Download, 
  ArrowRight, 
  Check, 
  Eye, 
  Briefcase, 
  GraduationCap, 
  Code2, 
  User, 
  Mail, 
  Phone, 
  MapPin, 
  Linkedin, 
  Github,
  RotateCcw,
  CheckCheck
} from 'lucide-react'
import { DEFAULT_REQUIRED_SKILL_NAMES } from '@/data/skillsDatabase'

export function LiveEditorHeroPreview() {
  const [name, setName] = useState('Alex Morgan')
  const [role, setRole] = useState('Senior Software Engineer')
  const [email, setEmail] = useState('alex.morgan@email.com')
  const [phone, setPhone] = useState('+1 (555) 234-5678')
  const [location, setLocation] = useState('San Francisco, CA')
  const [skills, setSkills] = useState([...DEFAULT_REQUIRED_SKILL_NAMES])
  const [newSkill, setNewSkill] = useState('')
  const [summary, setSummary] = useState(
    'Product-driven engineer with 5+ years building scalable web applications. Led frontend architecture reducing page load latency by 42% and driving 25% user retention growth.'
  )

  const handleAddSkill = (e: React.FormEvent) => {
    e.preventDefault()
    if (newSkill.trim() && !skills.includes(newSkill.trim())) {
      setSkills([...skills, newSkill.trim()])
      setNewSkill('')
    }
  }

  const handleRemoveSkill = (skillToRemove: string) => {
    setSkills(skills.filter(s => s !== skillToRemove))
  }

  const handleReset = () => {
    setName('Alex Morgan')
    setRole('Senior Software Engineer')
    setEmail('alex.morgan@email.com')
    setPhone('+1 (555) 234-5678')
    setLocation('San Francisco, CA')
    setSkills([...DEFAULT_REQUIRED_SKILL_NAMES])
    setSummary(
      'Product-driven engineer with 5+ years building scalable web applications. Led frontend architecture reducing page load latency by 42% and driving 25% user retention growth.'
    )
  }

  return (
    <section className="py-16 bg-slate-50 border-y border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-bold uppercase tracking-wider mb-3">
            <Eye className="w-3.5 h-3.5 text-blue-600" />
            Live Two-Pane Experience
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            Try the Real-Time ATS Resume Editor
          </h2>
          <p className="mt-3 text-base sm:text-lg text-slate-600">
            Type in the form on the left — watch your ATS-friendly, single-column resume update instantly on the right.
          </p>
        </div>

        {/* Two-Pane Editor & Preview Showcase */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* LEFT PANE: Form Controls */}
          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <span className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-600"></span>
                Quick Content Editor
              </span>
              <button
                type="button"
                onClick={handleReset}
                className="text-xs text-slate-500 hover:text-slate-800 flex items-center gap-1 font-medium transition-colors"
                title="Reset to sample"
              >
                <RotateCcw className="w-3 h-3" />
                Reset Sample
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all text-slate-900 font-medium"
                  placeholder="e.g. Alex Morgan"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Target Role / Headline</label>
                <input
                  type="text"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all text-slate-900 font-medium"
                  placeholder="e.g. Senior Software Engineer"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all text-slate-900"
                    placeholder="email@example.com"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all text-slate-900"
                    placeholder="+1 (555) 000-0000"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Professional Summary</label>
                <textarea
                  rows={3}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all text-slate-900 resize-none leading-relaxed"
                  placeholder="Summarize your core competencies and measurable impact..."
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Skills</label>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {skills.map((skill) => (
                    <span
                      key={skill}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-blue-50 border border-blue-100 text-blue-800 text-xs font-medium"
                    >
                      {skill}
                      <button
                        type="button"
                        onClick={() => handleRemoveSkill(skill)}
                        className="text-blue-500 hover:text-blue-800 font-bold ml-1 text-xs"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
                <form onSubmit={handleAddSkill} className="flex gap-2">
                  <input
                    type="text"
                    value={newSkill}
                    onChange={(e) => setNewSkill(e.target.value)}
                    placeholder="Add skill (press Enter)..."
                    className="flex-1 px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold transition-colors"
                  >
                    + Add
                  </button>
                  <button
                    type="button"
                    onClick={() => setSkills([...DEFAULT_REQUIRED_SKILL_NAMES])}
                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1"
                    title="Add all required software engineering skills"
                  >
                    <CheckCheck className="w-3 h-3" />
                    Required
                  </button>
                </form>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100">
              <Link href="/builder" className="block">
                <button
                  type="button"
                  className="w-full py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-md shadow-blue-500/25 flex items-center justify-center gap-2 transition-all hover:scale-[1.01]"
                >
                  <Sparkles className="w-4 h-4 !text-white" />
                  <span>Launch Full AI Builder Free</span>
                  <ArrowRight className="w-4 h-4 !text-white" />
                </button>
              </Link>
            </div>
          </div>

          {/* RIGHT PANE: Clean Professional ATS Live Preview */}
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-300/80 shadow-xl overflow-hidden">
            {/* Top Preview Toolbar */}
            <div className="bg-slate-900 text-white px-4 py-3 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                <span className="font-semibold text-slate-200">ATS Clean Professional Template</span>
                <span className="hidden sm:inline-block text-[10px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded border border-slate-700 font-mono">
                  A4 Ratio · 100% OCR Parseable
                </span>
              </div>
              <Link href="/builder">
                <button
                  type="button"
                  className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-500 text-white font-bold px-3 py-1.5 rounded-lg text-xs shadow-xs transition-colors"
                >
                  <Download className="w-3.5 h-3.5 !text-white" />
                  <span>Download PDF</span>
                </button>
              </Link>
            </div>

            {/* A4 Resume Mock Canvas */}
            <div className="p-6 sm:p-10 bg-white font-sans text-slate-800 text-left min-h-[580px]">
              {/* Header */}
              <div className="border-b border-slate-200 pb-4 mb-5 text-center">
                <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                  {name || 'Your Full Name'}
                </h1>
                <p className="text-sm font-semibold text-blue-600 mt-1 uppercase tracking-wider">
                  {role || 'Target Professional Role'}
                </p>
                <div className="flex flex-wrap justify-center items-center gap-x-3 gap-y-1 text-xs text-slate-600 mt-2 font-normal">
                  <span className="flex items-center gap-1">
                    <Mail className="w-3 h-3 text-slate-400" /> {email}
                  </span>
                  <span>·</span>
                  <span className="flex items-center gap-1">
                    <Phone className="w-3 h-3 text-slate-400" /> {phone}
                  </span>
                  <span>·</span>
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-slate-400" /> {location}
                  </span>
                  <span>·</span>
                  <span className="text-blue-600 font-medium">linkedin.com/in/alexmorgan</span>
                </div>
              </div>

              {/* Summary */}
              {summary && (
                <div className="mb-5">
                  <h2 className="text-xs font-bold text-slate-900 uppercase tracking-widest pb-1 border-b border-slate-200 mb-2">
                    Professional Summary
                  </h2>
                  <p className="text-xs text-slate-700 leading-relaxed font-normal">
                    {summary}
                  </p>
                </div>
              )}

              {/* Experience */}
              <div className="mb-5">
                <h2 className="text-xs font-bold text-slate-900 uppercase tracking-widest pb-1 border-b border-slate-200 mb-2.5">
                  Work Experience
                </h2>
                <div className="space-y-3">
                  <div>
                    <div className="flex justify-between items-baseline text-xs">
                      <span className="font-bold text-slate-900">Lead Full-Stack Developer</span>
                      <span className="text-slate-500 font-mono text-[11px]">2022 – Present</span>
                    </div>
                    <div className="flex justify-between items-baseline text-xs text-slate-600 mb-1">
                      <span className="italic font-medium">CloudTech Solutions Inc. · San Francisco, CA</span>
                    </div>
                    <ul className="list-disc list-outside pl-4 text-xs text-slate-700 space-y-1 leading-normal">
                      <li>
                        Architected high-throughput Next.js microservices processing 1.2M monthly requests with 99.98% uptime.
                      </li>
                      <li>
                        Spearheaded CI/CD migration to automated containers, slashing deployment cycle times by 65%.
                      </li>
                    </ul>
                  </div>

                  <div>
                    <div className="flex justify-between items-baseline text-xs">
                      <span className="font-bold text-slate-900">Software Engineer</span>
                      <span className="text-slate-500 font-mono text-[11px]">2020 – 2022</span>
                    </div>
                    <div className="flex justify-between items-baseline text-xs text-slate-600 mb-1">
                      <span className="italic font-medium">Apex Digital Labs · Austin, TX</span>
                    </div>
                    <ul className="list-disc list-outside pl-4 text-xs text-slate-700 space-y-1 leading-normal">
                      <li>
                        Developed responsive customer-facing dashboard with React & Tailwind, increasing user engagement by 30%.
                      </li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* Skills */}
              <div className="mb-5">
                <h2 className="text-xs font-bold text-slate-900 uppercase tracking-widest pb-1 border-b border-slate-200 mb-2">
                  Technical & Professional Skills
                </h2>
                <p className="text-xs text-slate-700 leading-relaxed">
                  <span className="font-semibold text-slate-900">Core Proficiencies: </span>
                  {skills.join(' · ')}
                </p>
              </div>

              {/* Education */}
              <div>
                <h2 className="text-xs font-bold text-slate-900 uppercase tracking-widest pb-1 border-b border-slate-200 mb-2">
                  Education & Credentials
                </h2>
                <div className="flex justify-between items-baseline text-xs">
                  <div>
                    <span className="font-bold text-slate-900">B.S. in Computer Science</span>
                    <span className="text-slate-600 font-medium"> · University of California, Berkeley</span>
                  </div>
                  <span className="text-slate-500 font-mono text-[11px]">Graduated 2020</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
