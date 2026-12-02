import { Resume } from '@/types'
import {
  buildRequiredSelectedSkills,
  hasAnySelectedSkills,
} from '@/data/skillsDatabase'

const LEGACY_STORAGE_KEY = 'ai_resume_data'
const GUEST_STORAGE_KEY = 'ai_resume_guest_temp'

export const DEFAULT_RESUME_SECTIONS = {
  summary:
    'Accomplished Lead Software Engineer & Solutions Architect with 7+ years of verifiable experience delivering high-impact, distributed web applications and cloud infrastructure. Proven track record leading cross-functional teams, reducing operational bottlenecks by 35%, and managing critical stakeholder relationships across multi-million dollar portfolios.',
  experiences: [
    {
      id: 'exp-1',
      company: 'Stripe / Global Infrastructure Hub',
      position: 'Lead Principal Architect',
      location: 'San Francisco, CA',
      startDate: '2021-01',
      endDate: '',
      isCurrent: true,
      description:
        'Architected real-time transactional pipeline scaling to 15,000+ operations/sec with 99.99% availability.\nOrchestrated cross-departmental migration saving $4.2M in annual cloud hosting compute costs.\nMentored 12 mid-level and junior engineers with 100% team retention rate over 24 consecutive months.',
      order: 1,
    },
    {
      id: 'exp-2',
      company: 'McKinsey & Company / Tech Practice',
      position: 'Senior Systems Consultant',
      location: 'Boston, MA',
      startDate: '2018-06',
      endDate: '2021-01',
      isCurrent: false,
      description:
        'Led operational review for 6 Fortune 500 enterprises, identifying average $12M annual efficiency opportunities.\nCreated automated testing suite reducing release defect escape rate by 44%.\nEngineered continuous deployment pipelines cutting production rollback incidents to near zero.',
      order: 2,
    },
  ],
  education: [
    {
      id: 'edu-1',
      institution: 'Harvard University / UC Berkeley',
      degree: 'Bachelor of Science in Computer Science & Economics',
      field: 'Computer Science & Economics',
      location: 'Cambridge, MA',
      startDate: '2014-08',
      endDate: '2018-05',
      scoreType: 'CGPA' as const,
      scoreValue: '3.9 / 4.0 Magna Cum Laude',
      description: 'Coursework: Distributed Systems, Advanced Algorithms, Macroeconomics & Data Analytics.',
      order: 1,
    },
  ],
  skills: [
    { id: 'skill-1', name: 'JavaScript', level: 5, category: 'Frontend', order: 1 },
    { id: 'skill-2', name: 'TypeScript', level: 5, category: 'Frontend', order: 2 },
    { id: 'skill-3', name: 'Python', level: 5, category: 'Backend', order: 3 },
    { id: 'skill-4', name: 'React', level: 5, category: 'Frontend', order: 4 },
    { id: 'skill-5', name: 'Next.js', level: 5, category: 'Frontend', order: 5 },
    { id: 'skill-6', name: 'Node.js', level: 5, category: 'Backend', order: 6 },
    { id: 'skill-7', name: 'PostgreSQL', level: 4, category: 'Database', order: 7 },
    { id: 'skill-8', name: 'MongoDB', level: 4, category: 'Database', order: 8 },
    { id: 'skill-9', name: 'Redis', level: 4, category: 'Database', order: 9 },
    { id: 'skill-10', name: 'AWS', level: 5, category: 'DevOps', order: 10 },
    { id: 'skill-11', name: 'Docker', level: 5, category: 'DevOps', order: 11 },
    { id: 'skill-12', name: 'Kubernetes', level: 4, category: 'DevOps', order: 12 },
    { id: 'skill-13', name: 'CI/CD', level: 4, category: 'DevOps', order: 13 },
    { id: 'skill-14', name: 'System Design', level: 5, category: 'Architecture', order: 14 },
    { id: 'skill-15', name: 'Microservices', level: 5, category: 'Architecture', order: 15 },
  ],
  technicalSkills: {
    stack: ['TypeScript', 'React', 'Next.js', 'Node.js', 'Python', 'PostgreSQL'],
    tools: ['AWS', 'GCP', 'Docker', 'Kubernetes', 'Redis', 'Git', 'Terraform'],
    fundamentals: ['Distributed Systems', 'System Design', 'Microservices', 'RESTful APIs', 'CI/CD'],
    exploring: ['AI Agents', 'Vector Databases', 'LLM Fine-tuning'],
  },
  selectedSkills: buildRequiredSelectedSkills('technology'),
  projects: [
    {
      id: 'proj-1',
      name: 'Real-Time Enterprise Financial Pipeline',
      description:
        'Engineered an ultra-low-latency event-driven pipeline processing 15M+ events daily with sub-50ms p99 latency.',
      technologies: 'Next.js, TypeScript, Kafka, Redis, AWS',
      startDate: '2023-01',
      endDate: '2023-11',
      order: 1,
    },
    {
      id: 'proj-2',
      name: 'Automated Cloud Cost Optimizer',
      description:
        'Created serverless optimization framework analyzing multi-cloud resources and reducing monthly compute costs by 32%.',
      technologies: 'Python, Terraform, GCP, Prometheus',
      startDate: '2022-03',
      endDate: '2022-09',
      order: 2,
    },
  ],
}

/**
 * Ensures all standard ATS sections (Summary, Experience, Education, Skills, Projects, Technical Skills)
 * are populated from updated production template defaults whenever a section is empty or missing,
 * while strictly preserving any existing user-entered personal info (name, email, phone, links).
 */
export const populateMissingResumeSections = (resume: Resume): Resume => {
  if (!resume) return resume

  const currentSummary = resume.personalInfo?.summary?.trim()
  const hasSummary = Boolean(currentSummary)

  const updated: Resume = {
    ...resume,
    title: resume.title || 'My Resume',
    template: resume.template || 'default_v1',
    templateId: resume.templateId || resume.template || 'default_v1',
    personalInfo: {
      ...(resume.personalInfo || {}),
      firstName: resume.personalInfo?.firstName || '',
      lastName: resume.personalInfo?.lastName || '',
      email: resume.personalInfo?.email || '',
      phone: resume.personalInfo?.phone || '',
      location: resume.personalInfo?.location || '',
      website: resume.personalInfo?.website || '',
      linkedin: resume.personalInfo?.linkedin || '',
      github: resume.personalInfo?.github || '',
      summary: hasSummary ? currentSummary : DEFAULT_RESUME_SECTIONS.summary,
      nameCase: resume.personalInfo?.nameCase || 'AS_TYPED',
      linksDisplay: resume.personalInfo?.linksDisplay || 'WORDS',
    },
    experiences:
      resume.experiences && resume.experiences.length > 0
        ? resume.experiences
        : [...DEFAULT_RESUME_SECTIONS.experiences],
    education:
      resume.education && resume.education.length > 0
        ? resume.education
        : [...DEFAULT_RESUME_SECTIONS.education],
    skills:
      resume.skills && resume.skills.length > 0
        ? resume.skills
        : [...DEFAULT_RESUME_SECTIONS.skills],
    projects:
      resume.projects && resume.projects.length > 0
        ? resume.projects
        : [...DEFAULT_RESUME_SECTIONS.projects],
    technicalSkills:
      resume.technicalSkills &&
      (resume.technicalSkills.stack?.length ||
        resume.technicalSkills.tools?.length ||
        resume.technicalSkills.fundamentals?.length)
        ? resume.technicalSkills
        : { ...DEFAULT_RESUME_SECTIONS.technicalSkills },
    selectedSkills: hasAnySelectedSkills(resume.selectedSkills)
      ? resume.selectedSkills
      : buildRequiredSelectedSkills('technology'),
    templateSettings: {
      ...(resume.templateSettings || {}),
      template: resume.templateSettings?.template || resume.template || 'default_v1',
      showTechnicalSkills: resume.templateSettings?.showTechnicalSkills !== false,
      colorScheme: resume.templateSettings?.colorScheme || 'blue',
      fontSize: resume.templateSettings?.fontSize || 'base',
      fontFamily: resume.templateSettings?.fontFamily || 'sans',
      layout: resume.templateSettings?.layout || 'single',
      showDividers: resume.templateSettings?.showDividers ?? true,
      showIcons: resume.templateSettings?.showIcons ?? true,
      compactMode: resume.templateSettings?.compactMode ?? false,
      convertToBullets: resume.templateSettings?.convertToBullets ?? true,
      bulletStyle: resume.templateSettings?.bulletStyle || 'dot',
    },
  }

  return updated
}

/**
 * Returns a user-scoped storage key to ensure 100% data isolation between users.
 * Unauthenticated visitors use a temporary guest key that is never exposed publicly.
 */
export const getStorageKey = (userId?: string | null): string => {
  if (userId && typeof userId === 'string' && userId.trim()) {
    const sanitized = userId.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '_')
    return `ai_resume_user_${sanitized}`
  }
  return GUEST_STORAGE_KEY
}

/**
 * Save resume data to localStorage with user-scoped isolation
 */
export const saveResumeToStorage = (resume: Resume, userId?: string | null): void => {
  try {
    if (typeof window !== 'undefined') {
      const key = getStorageKey(userId)
      const dataToSave = populateMissingResumeSections(resume)
      localStorage.setItem(key, JSON.stringify(dataToSave))

      // Clean up legacy global key if it exists to prevent accidental cross-user leaks
      if (localStorage.getItem(LEGACY_STORAGE_KEY)) {
        localStorage.removeItem(LEGACY_STORAGE_KEY)
      }
    }
  } catch (error) {
    console.error('Failed to save resume to localStorage:', error)
  }
}

/**
 * Load resume data from localStorage strictly for the specified authenticated user.
 * If no userId is supplied, returns null to protect user data from unauthenticated visitors.
 */
export const loadResumeFromStorage = (userId?: string | null): Resume | null => {
  try {
    if (typeof window !== 'undefined') {
      // Clean up legacy un-namespaced key if it lingered from previous versions
      if (localStorage.getItem(LEGACY_STORAGE_KEY)) {
        localStorage.removeItem(LEGACY_STORAGE_KEY)
      }

      // If user is not authenticated, do not load any persistent user data
      if (!userId) {
        return null
      }

      const key = getStorageKey(userId)
      const data = localStorage.getItem(key)
      if (!data) return null
      const parsed = JSON.parse(data)
      return populateMissingResumeSections(parsed)
    }
  } catch (error) {
    console.error('Failed to load resume from localStorage:', error)
  }
  return null
}

/**
 * Clear resume data from localStorage for the specified user or guest
 */
export const clearResumeStorage = (userId?: string | null): void => {
  try {
    if (typeof window !== 'undefined') {
      const key = getStorageKey(userId)
      localStorage.removeItem(key)
      localStorage.removeItem(GUEST_STORAGE_KEY)
      localStorage.removeItem(LEGACY_STORAGE_KEY)
    }
  } catch (error) {
    console.error('Failed to clear resume from localStorage:', error)
  }
}

/**
 * Check if localStorage is available
 */
export const isStorageAvailable = (): boolean => {
  try {
    if (typeof window !== 'undefined') {
      const test = '__storage_test__'
      localStorage.setItem(test, test)
      localStorage.removeItem(test)
      return true
    }
  } catch (error) {
    return false
  }
  return false
}
