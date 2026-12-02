export interface PersonalInfo {
  id?: string
  firstName: string
  lastName: string
  title?: string
  email: string
  phone?: string
  location?: string
  website?: string
  linkedin?: string
  github?: string
  portfolio?: string
  summary?: string
  photoUrl?: string
  showPhoto?: boolean
  nameCase?: 'AS_TYPED' | 'ALL_CAPS' | 'TITLE'
  linksDisplay?: 'WORDS' | 'ICONS' | 'DIRECT_LINKS'
}

export interface Experience {
  id?: string
  company: string
  position: string
  location?: string
  startDate: string
  endDate?: string
  isCurrent: boolean
  description?: string
  order: number
}

export interface Education {
  id?: string
  institution: string
  degree: string
  field?: string
  location?: string
  startDate: string
  endDate?: string
  gpa?: string
  scoreType?: 'PERCENTAGE' | 'CGPA'
  scoreValue?: string
  description?: string
  order: number
}

export interface Skill {
  id?: string
  name: string
  level: number // 1-5 scale
  category: string
  order: number
}

export interface Project {
  id?: string
  name: string
  description?: string
  technologies?: string
  url?: string
  githubUrl?: string
  startDate?: string
  endDate?: string
  order: number
}

export interface TechnicalSkills {
  stack: string[]
  tools: string[]
  fundamentals: string[]
  exploring: string[]
}

export interface CategorySkills {
  predefined: string[]
  custom: string[]
}

export interface SelectedSkills {
  [domain: string]: {
    [category: string]: CategorySkills
  }
}

export interface TemplateSettings {
  template: string
  colorScheme: string
  fontSize: string
  fontFamily: string
  layout: string
  showDividers: boolean
  showIcons: boolean
  compactMode: boolean
  convertToBullets: boolean
  bulletStyle: 'dash' | 'dot' | 'arrow' | 'number'
  showTechnicalSkills?: boolean
  customColor?: string
  headingColor?: string
  accentColor?: string
  photoUrl?: string
  showPhoto?: boolean
  photoShape?: 'circle' | 'square' | 'rounded'
  sectionOrder?: string[]
}

export interface Resume {
  id?: string
  title: string
  template: string
  templateId?: string
  templateSettings?: TemplateSettings
  isPublic: boolean
  shareToken?: string
  personalInfo?: PersonalInfo
  experiences: Experience[]
  education: Education[]
  skills: Skill[]
  projects: Project[]
  technicalSkills?: TechnicalSkills
  selectedSkills?: SelectedSkills
  createdAt?: string
  updatedAt?: string
}

export interface AISuggestion {
  type: 'summary' | 'bullet' | 'tailor'
  content: string
  confidence: number
}

export interface ProgressData {
  personalInfo: boolean
  experiences: boolean
  education: boolean
  skills: boolean
  projects: boolean
  total: number
}

export interface ATSScore {
  score: number
  suggestions: string[]
  keywords: string[]
  missingKeywords: string[]
}
