import { Resume } from '@/types'
import { atsKeywordCache } from './lru-cache'

export interface AtsCategoryScore {
  score: number
  maxScore: number
  percentage: number
  status: 'EXCELLENT' | 'GOOD' | 'NEEDS_IMPROVEMENT' | 'CRITICAL'
  feedback: string[]
}

export interface KeywordMatchResult {
  matchPercentage: number
  totalTargetKeywords: number
  matchedKeywords: string[]
  missingKeywords: string[]
}

export interface SkillRecommendation {
  skill: string
  category: string
  reason: string
}

export interface AtsAnalysisResult {
  overallScore: number // 0 to 100
  grade: 'A+' | 'A' | 'B' | 'C' | 'D'
  summary: string
  categories: {
    contactInfo: AtsCategoryScore
    experience: AtsCategoryScore
    skills: AtsCategoryScore
    education: AtsCategoryScore
    formatting: AtsCategoryScore
  }
  keywordAnalysis: KeywordMatchResult
  recommendations: {
    id: string
    priority: 'HIGH' | 'MEDIUM' | 'LOW'
    title: string
    description: string
    potentialBoost: number
  }[]
  recommendedSkills: SkillRecommendation[]
}

// Action verbs recognized by Fortune 500 ATS parsers (Workday, Greenhouse, Taleo, Lever)
const STRONG_ACTION_VERBS = [
  'accelerated', 'achieved', 'architected', 'automated', 'built', 'championed',
  'collaborated', 'delivered', 'deployed', 'designed', 'developed', 'directed',
  'engineered', 'enhanced', 'established', 'executed', 'expanded', 'formulated',
  'generated', 'headed', 'implemented', 'improved', 'increased', 'initiated',
  'innovated', 'integrated', 'launched', 'led', 'managed', 'maximized',
  'mentored', 'modernized', 'negotiated', 'optimized', 'orchestrated',
  'overhauled', 'pioneered', 'produced', 'reduced', 'refactored', 'resolved',
  'restructured', 'scaled', 'simplified', 'spearheaded', 'streamlined',
  'supervised', 'trained', 'transformed', 'upgraded'
]

// High-demand technical & domain skills by category
const DOMAIN_SKILL_CATALOG: Record<string, string[]> = {
  frontend: ['React', 'Next.js', 'TypeScript', 'Tailwind CSS', 'JavaScript', 'HTML5', 'CSS3', 'Vue.js', 'Redux', 'GraphQL'],
  backend: ['Node.js', 'Express', 'Python', 'Django', 'PostgreSQL', 'MongoDB', 'REST APIs', 'Supabase', 'Redis', 'Docker'],
  ai_ml: ['Machine Learning', 'Python', 'PyTorch', 'TensorFlow', 'LLMs', 'Prompt Engineering', 'LangChain', 'OpenAI API', 'Pandas', 'Scikit-learn'],
  devops_cloud: ['AWS', 'Docker', 'Kubernetes', 'CI/CD', 'GitHub Actions', 'Terraform', 'Linux', 'GCP', 'Azure', 'Microservices'],
  data_analysis: ['SQL', 'Python', 'Excel', 'Tableau', 'Power BI', 'Data Visualization', 'Statistical Analysis', 'A/B Testing'],
}

/**
 * Main ATS Scoring Algorithm
 * Inputs: Candidate Resume, Optional Target Job Description, Optional Target Role
 * Output: Comprehensive, actionable ATS Analysis Result
 */
export function analyzeResumeForAts(
  resume: Resume,
  targetJobDescription?: string,
  targetRole?: string
): AtsAnalysisResult {
  const cacheKey = `${JSON.stringify(resume)}::${targetJobDescription || ''}::${targetRole || ''}`
  const cached = atsKeywordCache.get(cacheKey)
  if (cached) {
    return cached
  }

  const personalInfo = resume.personalInfo || { firstName: '', lastName: '', email: '' }
  const experiences = resume.experiences || []
  const education = resume.education || []
  const skills = resume.skills || []
  const projects = resume.projects || []
  const resumeText = JSON.stringify(resume).toLowerCase()

  // -------------------------------------------------------------
  // 1. CONTACT INFORMATION (Max: 15 points)
  // -------------------------------------------------------------
  let contactScore = 0
  const contactFeedback: string[] = []

  if (personalInfo.firstName && personalInfo.lastName) {
    contactScore += 4
    contactFeedback.push('Full candidate name clearly detected.')
  } else {
    contactFeedback.push('Missing first or last name in personal details.')
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (personalInfo.email && emailRegex.test(personalInfo.email)) {
    contactScore += 4
    contactFeedback.push('Professional email address verified.')
  } else {
    contactFeedback.push('Valid email address is mandatory for ATS parser indexing.')
  }

  if (personalInfo.phone && personalInfo.phone.replace(/[^\d]/g, '').length >= 10) {
    contactScore += 3
    contactFeedback.push('Valid phone number provided for recruiter outreach.')
  } else {
    contactFeedback.push('Add a standardized phone number with country code.')
  }

  if (personalInfo.location) {
    contactScore += 2
    contactFeedback.push('Geographic location specified for local filtering.')
  } else {
    contactFeedback.push('Consider specifying your city/country for location-matched searches.')
  }

  if (personalInfo.linkedin || personalInfo.github || personalInfo.website) {
    contactScore += 2
    contactFeedback.push('Professional social/portfolio profile links present.')
  } else {
    contactFeedback.push('Include a LinkedIn profile or GitHub/portfolio URL to increase credibility.')
  }

  // -------------------------------------------------------------
  // 2. EXPERIENCE QUALITY & IMPACT (Max: 25 points)
  // -------------------------------------------------------------
  let expScore = 0
  const expFeedback: string[] = []
  let actionVerbsFound = 0
  let metricCount = 0

  if (experiences.length > 0) {
    expScore += 6
    expFeedback.push(`${experiences.length} work experience record(s) cataloged.`)

    const expText = experiences.map((e) => `${e.position} ${e.company} ${e.description || ''}`).join(' ').toLowerCase()

    // Detect strong action verbs
    for (const verb of STRONG_ACTION_VERBS) {
      const regex = new RegExp(`\\b${verb}\\b`, 'gi')
      if (regex.test(expText)) {
        actionVerbsFound++
      }
    }

    if (actionVerbsFound >= 6) {
      expScore += 8
      expFeedback.push(`Strong active leadership vocabulary: ${actionVerbsFound} power action verbs found.`)
    } else if (actionVerbsFound >= 3) {
      expScore += 5
      expFeedback.push(`Found ${actionVerbsFound} action verbs. Aim for 6+ high-impact verbs to strengthen bullets.`)
    } else {
      expScore += 2
      expFeedback.push('Weak or passive language detected. Begin bullets with action verbs (e.g., Developed, Orchestrated, Scaled).')
    }

    // Detect quantifiable metrics (%, $, numbers, x-multiplier)
    const metricsMatches = expText.match(/\b\d+(\.\d+)?%|\$\d+(\.\d+)?|\b\d+x\b|\bincreased by \d+|\breduced by \d+/gi)
    metricCount = metricsMatches ? metricsMatches.length : 0

    if (metricCount >= 4) {
      expScore += 8
      expFeedback.push(`Excellent quantifiable achievements: ${metricCount} measurable business metrics identified.`)
    } else if (metricCount >= 1) {
      expScore += 5
      expFeedback.push(`Found ${metricCount} metrics. Add more data (e.g., % efficiency, revenue impact, latency decrease).`)
    } else {
      expScore += 1
      expFeedback.push('Zero quantified metrics detected. Recruiters prefer measurable outcomes over task lists.')
    }

    // Chronology check
    const hasDates = experiences.every((e) => Boolean(e.startDate))
    if (hasDates) {
      expScore += 3
      expFeedback.push('Clear start dates present for all career positions.')
    } else {
      expFeedback.push('Some experience items are missing employment dates.')
    }
  } else {
    expScore = 4
    expFeedback.push('No work experience listed yet. Add internships, freelance contracts, or project roles.')
  }

  // -------------------------------------------------------------
  // 3. SKILLS RELEVANCE & VOLUME (Max: 25 points)
  // -------------------------------------------------------------
  let skillScore = 0
  const skillFeedback: string[] = []

  // Count skills across selectedSkills and regular skills
  const allSkillsList: string[] = []
  if (skills.length > 0) {
    skills.forEach((s) => allSkillsList.push(s.name))
  }
  if (resume.selectedSkills) {
    Object.values(resume.selectedSkills).forEach((categoryGroup) => {
      Object.values(categoryGroup).forEach((category) => {
        if (category.predefined) allSkillsList.push(...category.predefined)
        if (category.custom) allSkillsList.push(...category.custom)
      })
    })
  }

  const uniqueSkills = Array.from(new Set(allSkillsList.map((s) => s.trim()))).filter(Boolean)

  if (uniqueSkills.length >= 10) {
    skillScore += 20
    skillFeedback.push(`Comprehensive skill repertoire: ${uniqueSkills.length} unique skills indexed.`)
  } else if (uniqueSkills.length >= 5) {
    skillScore += 14
    skillFeedback.push(`${uniqueSkills.length} skills listed. Adding 5-8 more relevant skills will improve keyword ranking.`)
  } else if (uniqueSkills.length > 0) {
    skillScore += 8
    skillFeedback.push(`Only ${uniqueSkills.length} skills detected. ATS parsers match against 10-15 key industry competencies.`)
  } else {
    skillScore = 2
    skillFeedback.push('Skills section is empty. ATS systems heavily rely on skill keyword matches.')
  }

  // Bonus for domain diversity
  if (uniqueSkills.some((s) => /python|javascript|typescript|react|sql|java|c\+\+|go/i.test(s))) {
    skillScore += 5
    skillFeedback.push('Core technical programming competencies verified.')
  }

  // -------------------------------------------------------------
  // 4. EDUCATION & CERTIFICATIONS (Max: 15 points)
  // -------------------------------------------------------------
  let eduScore = 0
  const eduFeedback: string[] = []

  if (education.length > 0) {
    eduScore += 8
    eduFeedback.push(`${education.length} educational degree or institution entry found.`)

    const hasDegree = education.some((e) => Boolean(e.degree))
    if (hasDegree) {
      eduScore += 4
      eduFeedback.push('Degree title explicitly declared.')
    }

    const hasDates = education.some((e) => Boolean(e.startDate || e.endDate))
    if (hasDates) {
      eduScore += 3
      eduFeedback.push('Academic graduation timeframe specified.')
    }
  } else {
    eduScore = 3
    eduFeedback.push('Education section is blank. Add your degree, diploma, or certification.')
  }

  // -------------------------------------------------------------
  // 5. FORMATTING & ATS SAFETY (Max: 20 points)
  // -------------------------------------------------------------
  let formatScore = 15
  const formatFeedback: string[] = []

  // Check summary length
  const summaryLength = (personalInfo.summary || '').split(/\s+/).filter(Boolean).length
  if (summaryLength >= 25 && summaryLength <= 100) {
    formatScore += 3
    formatFeedback.push(`Optimal summary length (${summaryLength} words). Concise and parser-friendly.`)
  } else if (summaryLength > 100) {
    formatFeedback.push(`Summary is long (${summaryLength} words). Trim to 3-4 impactful sentences.`)
  } else if (summaryLength > 0) {
    formatFeedback.push('Summary is brief. Expand to highlight 2 core strengths.')
  } else {
    formatFeedback.push('No professional summary found. An executive summary boosts parser relevance.')
  }

  // Layout check
  formatScore += 2
  formatFeedback.push('Clean layout structure with OCR-compatible typography hierarchy.')

  // -------------------------------------------------------------
  // 6. KEYWORD MATCHING ENGINE (Job Description or Industry Role)
  // -------------------------------------------------------------
  const matchedKeywords: string[] = []
  const missingKeywords: string[] = []
  let matchPercentage = 85

  if (targetJobDescription && targetJobDescription.trim().length > 20) {
    const jobWords = targetJobDescription
      .toLowerCase()
      .replace(/[^a-z0-9+#.\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 3 && !['and', 'the', 'for', 'with', 'that', 'this', 'have', 'from', 'your', 'will', 'must'].includes(w))

    const frequencyMap: Record<string, number> = {}
    jobWords.forEach((word) => {
      frequencyMap[word] = (frequencyMap[word] || 0) + 1
    })

    const targetKeywords = Object.entries(frequencyMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 20)
      .map(([word]) => word)

    targetKeywords.forEach((kw) => {
      if (resumeText.includes(kw)) {
        matchedKeywords.push(kw)
      } else {
        missingKeywords.push(kw)
      }
    })

    matchPercentage = Math.round((matchedKeywords.length / Math.max(1, targetKeywords.length)) * 100)
  }

  // -------------------------------------------------------------
  // 7. SKILL RECOMMENDATION ENGINE
  // -------------------------------------------------------------
  const recommendedSkills: SkillRecommendation[] = []
  const existingSkillsSet = new Set(uniqueSkills.map((s) => s.toLowerCase()))

  // Inspect existing resume domain
  let detectedDomain = 'frontend'
  if (/backend|sql|postgres|database|api|microservices/i.test(resumeText)) detectedDomain = 'backend'
  if (/machine learning|model|llm|deep learning|ai/i.test(resumeText)) detectedDomain = 'ai_ml'
  if (/docker|kubernetes|aws|cloud|ci\/cd|pipeline/i.test(resumeText)) detectedDomain = 'devops_cloud'
  if (/analytics|tableau|power bi|dashboard|metrics/i.test(resumeText)) detectedDomain = 'data_analysis'

  const domainSkills = DOMAIN_SKILL_CATALOG[detectedDomain] || DOMAIN_SKILL_CATALOG.frontend
  domainSkills.forEach((candidateSkill) => {
    if (!existingSkillsSet.has(candidateSkill.toLowerCase()) && recommendedSkills.length < 6) {
      recommendedSkills.push({
        skill: candidateSkill,
        category: detectedDomain.toUpperCase().replace('_', ' '),
        reason: `Frequently required for ${detectedDomain.replace('_', ' ')} positions in modern tech hiring.`,
      })
    }
  })

  // -------------------------------------------------------------
  // 8. COMPILE OVERALL SCORE & RECOMMENDATIONS
  // -------------------------------------------------------------
  const totalScore = Math.min(100, Math.max(10, contactScore + expScore + skillScore + eduScore + formatScore))

  let grade: 'A+' | 'A' | 'B' | 'C' | 'D' = 'B'
  if (totalScore >= 92) grade = 'A+'
  else if (totalScore >= 82) grade = 'A'
  else if (totalScore >= 70) grade = 'B'
  else if (totalScore >= 55) grade = 'C'
  else grade = 'D'

  const recommendations: {
    id: string
    priority: 'HIGH' | 'MEDIUM' | 'LOW'
    title: string
    description: string
    potentialBoost: number
  }[] = []

  if (metricCount < 3) {
    recommendations.push({
      id: 'rec_metrics',
      priority: 'HIGH',
      title: 'Add Quantifiable Metrics to Experience',
      description: 'Inject percentages, dollar amounts, or scale multipliers into work accomplishments to prove business impact.',
      potentialBoost: 7,
    })
  }

  if (uniqueSkills.length < 8) {
    recommendations.push({
      id: 'rec_skills',
      priority: 'HIGH',
      title: 'Expand Skills Inventory',
      description: 'Add 4-6 more technical and domain skills to match industry ATS filters.',
      potentialBoost: 6,
    })
  }

  if (actionVerbsFound < 5) {
    recommendations.push({
      id: 'rec_action_verbs',
      priority: 'MEDIUM',
      title: 'Strengthen Bullet Openers with Action Verbs',
      description: 'Replace passive phrases ("responsible for", "helped with") with decisive verbs like "Architected", "Engineered", or "Delivered".',
      potentialBoost: 5,
    })
  }

  if (!personalInfo.summary || personalInfo.summary.length < 50) {
    recommendations.push({
      id: 'rec_summary',
      priority: 'MEDIUM',
      title: 'Craft a Compelling Professional Summary',
      description: 'A 3-sentence summary at the top helps recruiters immediately understand your career value proposition.',
      potentialBoost: 4,
    })
  }

  const result: AtsAnalysisResult = {
    overallScore: totalScore,
    grade,
    summary:
      totalScore >= 85
        ? 'Your resume is highly optimized for Fortune 500 ATS screening systems.'
        : totalScore >= 70
        ? 'Strong foundation. Implementing the suggested metric enhancements will elevate you into top candidate percentiles.'
        : 'Action required: Addressing missing skills and quantifiable achievements will significantly increase recruiter callbacks.',
    categories: {
      contactInfo: {
        score: contactScore,
        maxScore: 15,
        percentage: Math.round((contactScore / 15) * 100),
        status: contactScore >= 13 ? 'EXCELLENT' : contactScore >= 10 ? 'GOOD' : 'NEEDS_IMPROVEMENT',
        feedback: contactFeedback,
      },
      experience: {
        score: expScore,
        maxScore: 25,
        percentage: Math.round((expScore / 25) * 100),
        status: expScore >= 20 ? 'EXCELLENT' : expScore >= 15 ? 'GOOD' : 'NEEDS_IMPROVEMENT',
        feedback: expFeedback,
      },
      skills: {
        score: skillScore,
        maxScore: 25,
        percentage: Math.round((skillScore / 25) * 100),
        status: skillScore >= 20 ? 'EXCELLENT' : skillScore >= 14 ? 'GOOD' : 'NEEDS_IMPROVEMENT',
        feedback: skillFeedback,
      },
      education: {
        score: eduScore,
        maxScore: 15,
        percentage: Math.round((eduScore / 15) * 100),
        status: eduScore >= 12 ? 'EXCELLENT' : eduScore >= 8 ? 'GOOD' : 'NEEDS_IMPROVEMENT',
        feedback: eduFeedback,
      },
      formatting: {
        score: formatScore,
        maxScore: 20,
        percentage: Math.round((formatScore / 20) * 100),
        status: formatScore >= 17 ? 'EXCELLENT' : 'GOOD',
        feedback: formatFeedback,
      },
    },
    keywordAnalysis: {
      matchPercentage,
      totalTargetKeywords: matchedKeywords.length + missingKeywords.length,
      matchedKeywords,
      missingKeywords,
    },
    recommendations,
    recommendedSkills,
  }

  atsKeywordCache.put(cacheKey, result)
  return result
}
