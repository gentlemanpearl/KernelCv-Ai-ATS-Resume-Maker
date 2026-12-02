'use client'

import React from 'react'
import { Linkedin, Github, Globe } from 'lucide-react'
import { Resume, TemplateSettings, CategorySkills } from '@/types'
import { formatShortMonth, applyNameCase, formatEducationScore } from '@/lib/utils'
import styles from './DefaultV1Template.module.css'

interface DefaultV1TemplateProps {
  resume: Resume
  templateSettings?: TemplateSettings
}

export function DefaultV1Template({ resume, templateSettings }: DefaultV1TemplateProps) {
  const personalInfo = resume.personalInfo
  const nameCase = personalInfo?.nameCase || 'AS_TYPED'
  const linksDisplay = personalInfo?.linksDisplay || 'WORDS'
  const showTechnicalSkills = templateSettings?.showTechnicalSkills !== false
  const fontFamily =
    templateSettings?.fontFamily ||
    'system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif'
  const customColor = templateSettings?.customColor || '#4f46e5'
  const headingColor = templateSettings?.headingColor || '#0f172a'
  const showPhoto = templateSettings?.showPhoto && personalInfo?.photoUrl

  const sectionOrder =
    templateSettings?.sectionOrder && templateSettings.sectionOrder.length > 0
      ? templateSettings.sectionOrder
      : ['summary', 'skills', 'experience', 'projects', 'education']

  // Apply name casing
  const displayName = personalInfo
    ? applyNameCase(`${personalInfo.firstName} ${personalInfo.lastName}`, nameCase)
    : ''

  // Render contact links based on display mode
  const renderLinks = () => {
    const links = []

    if (personalInfo?.linkedin) {
      links.push({ type: 'linkedin', url: personalInfo.linkedin, icon: 'fa-linkedin', label: 'LINKEDIN', iconClass: 'fa-brands' })
    }
    if (personalInfo?.github) {
      links.push({ type: 'github', url: personalInfo.github, icon: 'fa-github', label: 'GITHUB', iconClass: 'fa-brands' })
    }
    if (personalInfo?.website) {
      links.push({ 
        type: 'portfolio', 
        url: personalInfo.website, 
        icon: 'fa-globe', 
        label: 'PORTFOLIO',
        iconClass: 'fa-solid'
      })
    }

    if (links.length === 0) return null

    if (linksDisplay === 'ICONS') {
      return links.map((link, index) => (
        <React.Fragment key={link.type}>
          {index > 0 && <span className={styles.separator}>·</span>}
          <a
            href={link.url}
            className={styles.link}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={link.label}
            style={{ color: customColor !== '#000000' ? customColor : undefined }}
          >
            {link.type === 'linkedin' ? (
              <Linkedin className={`inline-block w-3 h-3 align-middle ${styles.linkIcon}`} aria-label={link.label} />
            ) : link.type === 'github' ? (
              <Github className={`inline-block w-3 h-3 align-middle ${styles.linkIcon}`} aria-label={link.label} />
            ) : (
              <Globe className={`inline-block w-3 h-3 align-middle ${styles.linkIcon}`} aria-label={link.label} />
            )}
          </a>
        </React.Fragment>
      ))
    } else if (linksDisplay === 'WORDS') {
      return links.map((link, index) => (
        <React.Fragment key={link.type}>
          {index > 0 && <span className={styles.separator}>·</span>}
          <a
            href={link.url}
            className={styles.link}
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: customColor !== '#000000' ? customColor : undefined }}
          >
            {link.label}
          </a>
        </React.Fragment>
      ))
    } else {
      // DIRECT_LINKS
      return links.map((link, index) => (
        <React.Fragment key={link.type}>
          {index > 0 && <span className={styles.separator}>·</span>}
          <a
            href={link.url}
            className={styles.link}
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: customColor !== '#000000' ? customColor : undefined }}
          >
            {link.url}
          </a>
        </React.Fragment>
      ))
    }
  }

  // Section Renderers
  const renderSummary = () => {
    if (!personalInfo?.summary) return null
    return (
      <div key="summary" className={styles.section}>
        <h2
          className={styles.sectionHeading}
          style={{
            color: headingColor,
            borderBottomColor: customColor,
            fontFamily,
          }}
        >
          SUMMARY
        </h2>
        <p className={styles.summaryText}>{personalInfo.summary}</p>
      </div>
    )
  }

  const renderSkills = () => {
    if (!showTechnicalSkills) return null
    const hasSelectedSkills = resume.selectedSkills && Object.keys(resume.selectedSkills).length > 0
    const hasTechnicalSkills =
      resume.technicalSkills &&
      ((resume.technicalSkills.stack && resume.technicalSkills.stack.length > 0) ||
        (resume.technicalSkills.tools && resume.technicalSkills.tools.length > 0) ||
        (resume.technicalSkills.fundamentals && resume.technicalSkills.fundamentals.length > 0) ||
        (resume.technicalSkills.exploring && resume.technicalSkills.exploring.length > 0))
    const hasRegularSkills = resume.skills && resume.skills.length > 0

    if (!hasSelectedSkills && !hasTechnicalSkills && !hasRegularSkills) return null

    return (
      <div key="skills" className={styles.section}>
        <h2
          className={styles.sectionHeading}
          style={{
            color: headingColor,
            borderBottomColor: customColor,
            fontFamily,
          }}
        >
          SKILLS
        </h2>

        {hasSelectedSkills ? (
          <ul className={styles.technicalSkills}>
            {Object.entries(resume.selectedSkills!).map(([domainId, domainSkills]) => {
              return Object.entries(domainSkills).map(([categoryId, categorySkills]) => {
                const allSkills = [
                  ...(categorySkills.predefined || []),
                  ...(categorySkills.custom || []),
                ]
                if (allSkills.length === 0) return null
                return (
                  <li key={`${domainId}-${categoryId}`}>
                    <span className={styles.skillCategory}>
                      {categoryId.charAt(0).toUpperCase() + categoryId.slice(1)}
                    </span>{' '}
                    - {allSkills.join(', ')}
                  </li>
                )
              })
            })}
          </ul>
        ) : hasTechnicalSkills ? (
          <ul className={styles.technicalSkills}>
            {resume.technicalSkills?.stack && resume.technicalSkills.stack.length > 0 && (
              <li>
                <span className={styles.skillCategory}>Stack</span> - {resume.technicalSkills.stack.join(', ')}
              </li>
            )}
            {resume.technicalSkills?.tools && resume.technicalSkills.tools.length > 0 && (
              <li>
                <span className={styles.skillCategory}>Tools</span> - {resume.technicalSkills.tools.join(', ')}
              </li>
            )}
            {resume.technicalSkills?.fundamentals && resume.technicalSkills.fundamentals.length > 0 && (
              <li>
                <span className={styles.skillCategory}>Fundamentals</span> -{' '}
                {resume.technicalSkills.fundamentals.join(', ')}
              </li>
            )}
            {resume.technicalSkills?.exploring && resume.technicalSkills.exploring.length > 0 && (
              <li>
                <span className={styles.skillCategory}>Exploring</span> -{' '}
                {resume.technicalSkills.exploring.join(', ')}
              </li>
            )}
          </ul>
        ) : (
          <ul className={styles.technicalSkills}>
            <li>
              <span className={styles.skillCategory}>Core Skills</span> -{' '}
              {resume.skills.map((s) => s.name).join(', ')}
            </li>
          </ul>
        )}
      </div>
    )
  }

  const renderExperience = () => {
    if (!resume.experiences || resume.experiences.length === 0) return null
    return (
      <div key="experience" className={styles.section}>
        <h2
          className={styles.sectionHeading}
          style={{
            color: headingColor,
            borderBottomColor: customColor,
            fontFamily,
          }}
        >
          WORK EXPERIENCE
        </h2>
        {resume.experiences.map((exp) => (
          <div key={exp.id} className={styles.job}>
            <div className={styles.jobHeader}>
              <div className={styles.jobLeft}>
                <div className={styles.company} style={{ color: customColor !== '#000000' ? customColor : undefined }}>
                  {exp.company}
                </div>
                <div className={styles.role}>{exp.position}</div>
              </div>
              <div className={styles.jobRight}>
                {exp.location && <div className={styles.location}>{exp.location}</div>}
                <div>
                  {formatShortMonth(exp.startDate)} - {exp.isCurrent ? 'Present' : formatShortMonth(exp.endDate || '')}
                </div>
              </div>
            </div>
            {exp.description && (
              <ul className={styles.bullets}>
                {exp.description
                  .split('\n')
                  .filter((line) => line.trim())
                  .map((bullet, index) => (
                    <li key={index}>{bullet.trim().replace(/^[-•·→]\s*/, '')}</li>
                  ))}
              </ul>
            )}
          </div>
        ))}
      </div>
    )
  }

  const renderProjects = () => {
    if (!resume.projects || resume.projects.length === 0) return null
    return (
      <div key="projects" className={styles.section}>
        <h2
          className={styles.sectionHeading}
          style={{
            color: headingColor,
            borderBottomColor: customColor,
            fontFamily,
          }}
        >
          PROJECTS
        </h2>
        {resume.projects.map((project) => (
          <div key={project.id} className={styles.project}>
            <div className={styles.jobHeader}>
              <div className={styles.jobLeft}>
                <div className={styles.projectName}>{project.name}</div>
                {project.description && (
                  <p className={styles.projectDescription}>{project.description}</p>
                )}
                {project.technologies && (
                  <p className={styles.projectTech}>Technologies: {project.technologies}</p>
                )}
              </div>
              {(project.startDate || project.endDate) && (
                <div className={styles.jobRight}>
                  {project.startDate && formatShortMonth(project.startDate)}
                  {project.startDate && project.endDate && ' - '}
                  {project.endDate && formatShortMonth(project.endDate)}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    )
  }

  const renderEducation = () => {
    if (!resume.education || resume.education.length === 0) return null
    return (
      <div key="education" className={styles.section}>
        <h2
          className={styles.sectionHeading}
          style={{
            color: headingColor,
            borderBottomColor: customColor,
            fontFamily,
          }}
        >
          EDUCATION
        </h2>
        <ul className={styles.educationList}>
          {resume.education.map((edu) => (
            <div key={edu.id} className={styles.educationItem}>
              <div className={styles.educationLeft}>
                <span>
                  <strong>{edu.degree}</strong>, {edu.institution}
                  {edu.scoreValue && (
                    <span>, {formatEducationScore(edu.scoreValue, edu.scoreType || 'PERCENTAGE')}</span>
                  )}
                </span>
              </div>
              <div className={styles.educationRight}>
                {formatShortMonth(edu.startDate)} - {edu.endDate ? formatShortMonth(edu.endDate) : 'Present'}
              </div>
            </div>
          ))}
        </ul>
      </div>
    )
  }

  const renderSectionItem = (id: string) => {
    switch (id) {
      case 'summary':
        return renderSummary()
      case 'skills':
        return renderSkills()
      case 'experience':
        return renderExperience()
      case 'projects':
        return renderProjects()
      case 'education':
        return renderEducation()
      default:
        return null
    }
  }

  return (
    <div
      className={styles.container}
      style={{
        fontFamily,
      }}
    >
      {/* Header */}
      <div
        className={styles.header}
        style={{
          borderBottomColor: customColor,
        }}
      >
        <div className="flex items-center justify-between gap-4">
          <div className="flex-1 text-center">
            <h1
              className={styles.name}
              style={{
                color: headingColor,
                fontFamily,
              }}
            >
              {displayName}
            </h1>

            {personalInfo?.title && (
              <div className={styles.targetRole} style={{ color: customColor }}>
                {personalInfo.title}
              </div>
            )}

            {linksDisplay === 'DIRECT_LINKS' ? (
              <div className={styles.contactLineTwoLine}>
                <div className={styles.contactLine}>
                  {personalInfo?.location && <span className={styles.contactItem}>{personalInfo.location}</span>}
                  {personalInfo?.location && (personalInfo?.phone || personalInfo?.email) && <span className={styles.separator}>·</span>}
                  {personalInfo?.phone && <span className={styles.contactItem}>{personalInfo.phone}</span>}
                  {personalInfo?.phone && personalInfo?.email && <span className={styles.separator}>·</span>}
                  {personalInfo?.email && <span className={styles.contactItem}>{personalInfo.email}</span>}
                </div>
                <div className={styles.contactLine} style={{ marginTop: '6px' }}>
                  {renderLinks()}
                </div>
              </div>
            ) : (
              <div className={styles.contactLine}>
                {personalInfo?.location && <span className={styles.contactItem}>{personalInfo.location}</span>}
                {personalInfo?.location && (personalInfo?.phone || personalInfo?.email) && <span className={styles.separator}>·</span>}
                {personalInfo?.phone && <span className={styles.contactItem}>{personalInfo.phone}</span>}
                {personalInfo?.phone && personalInfo?.email && <span className={styles.separator}>·</span>}
                {personalInfo?.email && <span className={styles.contactItem}>{personalInfo.email}</span>}
                {(personalInfo?.location || personalInfo?.phone || personalInfo?.email) && renderLinks() && (
                  <span className={styles.separator}>·</span>
                )}
                {renderLinks()}
              </div>
            )}
          </div>

          {/* Optional Profile Photo */}
          {showPhoto && (
            <div className="w-16 h-16 rounded-full overflow-hidden border border-slate-300 flex-shrink-0 shadow-xs mb-2">
              <img src={personalInfo.photoUrl} alt="Candidate Profile" className="w-full h-full object-cover" />
            </div>
          )}
        </div>
      </div>

      {/* Reorderable Sections */}
      <div>{sectionOrder.map((sectionId) => renderSectionItem(sectionId))}</div>
    </div>
  )
}
