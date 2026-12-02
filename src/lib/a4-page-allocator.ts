/**
 * A4 Physical Page Frame Allocator & Dynamic Compactor
 * Models OS physical page frame allocation, memory compaction, and LRU swap-space eviction.
 * Physical A4 Dimensions: 210mm x 297mm.
 * Usable vertical budget: 269mm (accounting for standard top & bottom 14mm padding).
 */

import { Resume, TemplateSettings } from '@/types'

export interface A4FrameAllocation {
  totalEstimatedHeightMm: number
  maxFrameHeightMm: number // 269mm
  usagePercentage: number
  isOverflowing: boolean
  compactionFeasible: boolean
  recommendedSpacingMm: number
  recommendedLineHeight: number
  swapCandidates: {
    experienceId: string
    bulletIndex: number
    text: string
    reason: string
  }[]
  breakdownMm: {
    header: number
    summary: number
    experience: number
    skills: number
    education: number
    projects: number
  }
}

export const PHYSICAL_A4_HEIGHT_MM = 297
export const STANDARD_MARGIN_MM = 14
export const MAX_USABLE_PAGE_FRAME_MM = PHYSICAL_A4_HEIGHT_MM - STANDARD_MARGIN_MM * 2 // 269mm

/**
 * Calculates exact estimated vertical frame height consumption based on resume data.
 */
export function computeA4PageAllocation(
  resume: Resume,
  templateSettings?: TemplateSettings
): A4FrameAllocation {
  const isCompact = templateSettings?.compactMode ?? false

  // 1. Header calculation
  let headerMm = 24
  if (resume.personalInfo?.title) headerMm += 6
  if (resume.personalInfo?.location || resume.personalInfo?.linkedin) headerMm += 6

  // 2. Summary
  let summaryMm = 0
  if (resume.personalInfo?.summary) {
    const lines = Math.ceil(resume.personalInfo.summary.length / 85)
    summaryMm = 10 + lines * (isCompact ? 4.2 : 5.0)
  }

  // 3. Experience
  let experienceMm = 0
  const swapCandidates: A4FrameAllocation['swapCandidates'] = []

  if (resume.experiences && resume.experiences.length > 0) {
    experienceMm += 8 // section header
    resume.experiences.forEach((exp) => {
      experienceMm += isCompact ? 10 : 12 // Position, company, dates

      const bullets: string[] =
        (exp as any).bulletPoints ||
        (exp.description ? exp.description.split(/\n+/).map((s: string) => s.trim()).filter(Boolean) : [])

      if (bullets && bullets.length > 0) {
        bullets.forEach((bullet: string, idx: number) => {
          const lines = Math.ceil(bullet.length / 80)
          experienceMm += lines * (isCompact ? 4.5 : 5.5)

          // Identify low-impact bullets as LRU swap candidates:
          const hasMetric = /[\d%$\+kKmM]/.test(bullet)
          if (!hasMetric || bullet.length < 35) {
            swapCandidates.push({
              experienceId: exp.id || 'exp-0',
              bulletIndex: idx,
              text: bullet,
              reason: !hasMetric
                ? 'Missing quantifiable metric ($/%)'
                : 'Short low-density bullet point',
            })
          }
        })
      }
    })
  }

  // 4. Skills
  let skillsMm = 0
  const hasSelectedSkills =
    resume.selectedSkills && Object.keys(resume.selectedSkills).length > 0
  const hasRegularSkills = resume.skills && resume.skills.length > 0
  if (hasSelectedSkills || hasRegularSkills) {
    skillsMm = isCompact ? 16 : 22
  }

  // 5. Education
  let educationMm = 0
  if (resume.education && resume.education.length > 0) {
    educationMm += 8
    educationMm += resume.education.length * (isCompact ? 10 : 12)
  }

  // 6. Projects
  let projectsMm = 0
  if (resume.projects && resume.projects.length > 0) {
    projectsMm += 8
    resume.projects.forEach((proj) => {
      projectsMm += isCompact ? 12 : 15
      const bullets = (proj as any).bulletPoints || (proj.description ? proj.description.split(/\n+/).filter(Boolean) : [])
      if (bullets && bullets.length > 0) {
        projectsMm += bullets.length * 5
      }
    })
  }

  const totalEstimatedHeightMm = Math.round(
    headerMm + summaryMm + experienceMm + skillsMm + educationMm + projectsMm
  )

  const usagePercentage = Math.round(
    (totalEstimatedHeightMm / MAX_USABLE_PAGE_FRAME_MM) * 100
  )
  const isOverflowing = totalEstimatedHeightMm > MAX_USABLE_PAGE_FRAME_MM

  // Can defragmentation/compaction save it?
  // Compaction can reduce height by ~15-20%
  const compactionFeasible =
    totalEstimatedHeightMm <= MAX_USABLE_PAGE_FRAME_MM * 1.2

  return {
    totalEstimatedHeightMm,
    maxFrameHeightMm: MAX_USABLE_PAGE_FRAME_MM,
    usagePercentage,
    isOverflowing,
    compactionFeasible,
    recommendedSpacingMm: isOverflowing ? 8 : 14,
    recommendedLineHeight: isOverflowing ? 1.35 : 1.5,
    swapCandidates,
    breakdownMm: {
      header: headerMm,
      summary: summaryMm,
      experience: experienceMm,
      skills: skillsMm,
      education: educationMm,
      projects: projectsMm,
    },
  }
}

/**
 * Executes Dynamic Memory Compaction on template settings.
 * Pulls spacing and typography into optimal 1-page bounds.
 */
export function compactTemplateSettings(
  currentSettings: TemplateSettings
): TemplateSettings {
  return {
    ...currentSettings,
    compactMode: true,
    fontSize: currentSettings.fontSize === 'xl' || currentSettings.fontSize === 'lg' ? 'base' : 'sm',
  }
}
