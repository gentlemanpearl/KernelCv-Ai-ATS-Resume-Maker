'use client'

import React from 'react'
import { Resume, TemplateSettings } from '@/types'
import { formatDate, formatShortMonth } from '@/lib/utils'

interface PremiumATSTemplateProps {
  resume: Resume
  templateSettings?: TemplateSettings
  variant?:
    | 'ivy_league'
    | 'tech_minimalist'
    | 'corporate_leader'
    | 'nordic_clean'
    | 'compact_metrics'
    | 'academic_chronological'
    | 'executive_split'
}

export function PremiumATSTemplate({
  resume,
  templateSettings,
  variant = 'ivy_league',
}: PremiumATSTemplateProps) {
  const personalInfo = resume.personalInfo

  // Fallback defaults tailored to variant if not explicitly set
  const defaultVariantColors: Record<string, { custom: string; heading: string; font: string }> = {
    ivy_league: { custom: '#111827', heading: '#111827', font: '"Times New Roman", Times, serif' },
    tech_minimalist: { custom: '#0ea5e9', heading: '#0f172a', font: 'Inter, system-ui, sans-serif' },
    corporate_leader: { custom: '#1e40af', heading: '#0f2942', font: 'Merriweather, Georgia, serif' },
    nordic_clean: { custom: '#475569', heading: '#1e293b', font: '"Plus Jakarta Sans", Inter, sans-serif' },
    compact_metrics: { custom: '#2563eb', heading: '#0f172a', font: 'Roboto, sans-serif' },
    academic_chronological: { custom: '#1e293b', heading: '#0f172a', font: 'Georgia, serif' },
    executive_split: { custom: '#0d9488', heading: '#134e4a', font: 'Outfit, Inter, sans-serif' },
  }

  const vDefaults = defaultVariantColors[variant] || defaultVariantColors.ivy_league

  const customColor = templateSettings?.customColor || vDefaults.custom
  const headingColor = templateSettings?.headingColor || vDefaults.heading
  const fontFamily = templateSettings?.fontFamily || vDefaults.font
  const showPhoto = templateSettings?.showPhoto && personalInfo?.photoUrl

  const sectionOrder =
    templateSettings?.sectionOrder && templateSettings.sectionOrder.length > 0
      ? templateSettings.sectionOrder
      : ['summary', 'experience', 'education', 'skills', 'projects']

  // Variant styling helpers
  const isIvy = variant === 'ivy_league'
  const isTech = variant === 'tech_minimalist'
  const isCorp = variant === 'corporate_leader'
  const isCompact = variant === 'compact_metrics'
  const isNordic = variant === 'nordic_clean'

  const sectionMargin = isCompact ? 'mb-3.5' : isNordic ? 'mb-6' : 'mb-5'
  const bulletSize = isCompact ? 'text-[11px] leading-relaxed' : 'text-xs sm:text-[13px] leading-normal'

  const renderSectionHeader = (title: string) => {
    if (isIvy) {
      return (
        <h2
          className="text-xs font-bold uppercase tracking-widest pb-1 mb-2.5 border-b text-center"
          style={{ color: headingColor, borderColor: customColor }}
        >
          {title}
        </h2>
      )
    }

    if (isTech) {
      return (
        <div className="flex items-center gap-2 pb-1 mb-2.5 border-b" style={{ borderColor: '#e2e8f0' }}>
          <div className="w-1.5 h-3.5 rounded-sm" style={{ backgroundColor: customColor }} />
          <h2 className="text-xs font-extrabold uppercase tracking-wider font-mono" style={{ color: headingColor }}>
            {title}
          </h2>
        </div>
      )
    }

    return (
      <h2
        className="text-xs font-bold uppercase tracking-wider pb-1 mb-2.5 border-b"
        style={{ color: headingColor, borderColor: '#e2e8f0' }}
      >
        {title}
      </h2>
    )
  }

  const renderSection = (id: string) => {
    switch (id) {
      case 'summary':
        return personalInfo?.summary ? (
          <section key="summary" className={sectionMargin}>
            {renderSectionHeader('Professional Summary')}
            <div
              className={
                isCorp
                  ? 'p-3 rounded-lg border-l-4 bg-slate-50 text-slate-700'
                  : 'text-slate-700'
              }
              style={isCorp ? { borderLeftColor: customColor } : {}}
            >
              <p className={`${bulletSize} leading-relaxed`}>{personalInfo.summary}</p>
            </div>
          </section>
        ) : null

      case 'experience':
        return resume.experiences && resume.experiences.length > 0 ? (
          <section key="experience" className={sectionMargin}>
            {renderSectionHeader('Work Experience')}
            <div className={isCompact ? 'space-y-3' : 'space-y-4'}>
              {resume.experiences.map((exp) => (
                <div key={exp.id}>
                  <div className="flex flex-col sm:flex-row sm:items-baseline justify-between mb-1">
                    <div>
                      <span className="text-sm font-bold text-slate-900">{exp.position}</span>
                      <span className="text-sm font-medium" style={{ color: customColor }}>
                        {' '}· {exp.company}
                      </span>
                      {exp.location && <span className="text-xs text-slate-500"> ({exp.location})</span>}
                    </div>
                    <span className="text-xs text-slate-500 font-medium flex-shrink-0">
                      {formatShortMonth(exp.startDate)} –{' '}
                      {exp.isCurrent ? 'Present' : formatShortMonth(exp.endDate || '')}
                    </span>
                  </div>

                  {exp.description && (
                    <ul className={`list-disc list-inside space-y-1 text-slate-700 pl-1 ${bulletSize}`}>
                      {exp.description
                        .split('\n')
                        .filter((line) => line.trim())
                        .map((bullet, idx) => (
                          <li key={idx}>
                            <span className="-ml-1">{bullet.replace(/^[-•·→\d+\.\s]+/, '').trim()}</span>
                          </li>
                        ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </section>
        ) : null

      case 'education':
        return resume.education && resume.education.length > 0 ? (
          <section key="education" className={sectionMargin}>
            {renderSectionHeader('Education')}
            <div className={isCompact ? 'space-y-2' : 'space-y-3'}>
              {resume.education.map((edu) => (
                <div key={edu.id} className="flex flex-col sm:flex-row sm:items-baseline justify-between">
                  <div>
                    <span className="text-sm font-bold text-slate-900">{edu.degree}</span>
                    <span className="text-sm text-slate-700">, {edu.institution}</span>
                    {edu.field && <span className="text-xs text-slate-500"> · {edu.field}</span>}
                    {edu.scoreValue && (
                      <span className="text-xs font-semibold text-slate-600"> (GPA/Score: {edu.scoreValue})</span>
                    )}
                  </div>
                  <span className="text-xs text-slate-500 font-medium flex-shrink-0">
                    {formatShortMonth(edu.startDate)} –{' '}
                    {edu.endDate ? formatShortMonth(edu.endDate) : 'Present'}
                  </span>
                </div>
              ))}
            </div>
          </section>
        ) : null

      case 'skills':
        const hasSkills =
          (resume.skills && resume.skills.length > 0) ||
          (resume.technicalSkills && Object.keys(resume.technicalSkills).length > 0)
        return hasSkills ? (
          <section key="skills" className={sectionMargin}>
            {renderSectionHeader('Technical & Core Competencies')}
            <div className="flex flex-wrap gap-1.5 leading-relaxed">
              {resume.skills && resume.skills.length > 0 ? (
                resume.skills.map((s, idx) => (
                  <span
                    key={s.id || idx}
                    className={`px-2 py-0.5 rounded text-xs ${
                      isTech
                        ? 'font-mono bg-slate-100 text-slate-900 border border-slate-200'
                        : 'bg-slate-100 text-slate-800'
                    }`}
                  >
                    {s.name}
                  </span>
                ))
              ) : (
                <span className={bulletSize}>
                  {[
                    ...(resume.technicalSkills?.stack || []),
                    ...(resume.technicalSkills?.tools || []),
                    ...(resume.technicalSkills?.fundamentals || []),
                  ].join('   ·   ')}
                </span>
              )}
            </div>
          </section>
        ) : null

      case 'projects':
        return resume.projects && resume.projects.length > 0 ? (
          <section key="projects" className={sectionMargin}>
            {renderSectionHeader('Key Projects & Portfolio')}
            <div className="space-y-3">
              {resume.projects.map((proj) => (
                <div key={proj.id}>
                  <div className="flex items-baseline justify-between mb-0.5">
                    <span className="text-sm font-bold text-slate-900">{proj.name}</span>
                    {proj.technologies && (
                      <span className="text-xs text-slate-500 italic">[{proj.technologies}]</span>
                    )}
                  </div>
                  {proj.description && <p className={`${bulletSize} text-slate-700`}>{proj.description}</p>}
                </div>
              ))}
            </div>
          </section>
        ) : null

      default:
        return null
    }
  }

  return (
    <div
      className="bg-white text-slate-900 w-full max-w-[210mm] min-h-[297mm] mx-auto p-6 sm:p-8 box-border transition-all"
      style={{ fontFamily }}
    >
      {/* Header Block */}
      <header
        className={`mb-6 pb-4 border-b-2 ${isIvy ? 'text-center' : ''}`}
        style={{ borderColor: customColor }}
      >
        <div
          className={`flex flex-col ${
            isIvy ? 'items-center text-center' : 'sm:flex-row sm:items-center justify-between'
          } gap-4`}
        >
          <div className="flex-1">
            <h1
              className="text-2xl sm:text-3xl font-black tracking-tight"
              style={{ color: headingColor }}
            >
              {personalInfo?.firstName} {personalInfo?.lastName}
            </h1>
            <div
              className={`flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 mt-2 ${
                isIvy ? 'justify-center' : ''
              }`}
            >
              {personalInfo?.email && <span className="font-medium">{personalInfo.email}</span>}
              {personalInfo?.phone && <span>· {personalInfo.phone}</span>}
              {personalInfo?.location && <span>· {personalInfo.location}</span>}
              {personalInfo?.linkedin && (
                <span>
                  ·{' '}
                  <a
                    href={personalInfo.linkedin}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:underline"
                    style={{ color: customColor }}
                  >
                    LinkedIn
                  </a>
                </span>
              )}
              {personalInfo?.github && (
                <span>
                  ·{' '}
                  <a
                    href={personalInfo.github}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:underline"
                    style={{ color: customColor }}
                  >
                    GitHub
                  </a>
                </span>
              )}
              {personalInfo?.website && (
                <span>
                  ·{' '}
                  <a
                    href={personalInfo.website}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:underline"
                    style={{ color: customColor }}
                  >
                    Portfolio
                  </a>
                </span>
              )}
            </div>
          </div>

          {/* Optional Profile Photo */}
          {showPhoto && (
            <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-slate-300 flex-shrink-0 shadow-sm self-center sm:self-auto">
              <img src={personalInfo.photoUrl} alt="Profile" className="w-full h-full object-cover" />
            </div>
          )}
        </div>
      </header>

      {/* Reorderable Section Body */}
      <div>{sectionOrder.map((sectionId) => renderSection(sectionId))}</div>
    </div>
  )
}
