export type TemplateCategory = 'all' | 'free' | 'premium' | 'ats'

export interface TemplateStyleConfig {
  fontFamily: string
  primaryColor: string
  secondaryColor?: string
  accentColor?: string
  backgroundColor?: string
  headingColor?: string
  textColor?: string
  fontSize?: 'sm' | 'base' | 'lg'
  lineHeight?: 'tight' | 'normal' | 'relaxed'
  margin?: 'compact' | 'normal' | 'spacious'
}

export interface ResumeTemplate {
  id: string
  name: string
  subtitle: string
  description: string
  isPremium: boolean
  atsFriendly: boolean
  atsBaselineScore: number // Expected ATS score range out of 100
  thumbnail: string // Visual representation or SVG/CSS preview
  category: 'Corporate' | 'Tech' | 'Academic' | 'Executive' | 'Creative' | 'Minimalist'
  recommendedFor: string[]
  styles: TemplateStyleConfig
  features: string[]
}

export interface ATSEvaluation {
  overallScore: number
  breakdown: {
    formatting: number // max 25
    keywords: number   // max 25
    headings: number   // max 25
    readability: number// max 25
  }
  strengths: string[]
  suggestions: {
    id: string
    category: 'formatting' | 'keywords' | 'headings' | 'readability'
    message: string
    impact: 'high' | 'medium' | 'low'
    fixed?: boolean
  }[]
}

export interface CustomizationSettings {
  fontFamily: string
  primaryColor: string
  accentColor: string
  headingColor: string
  textColor: string
  photoUrl?: string
  showPhoto: boolean
  photoShape: 'circle' | 'square' | 'rounded'
  sectionOrder: string[]
  compactMode: boolean
}

