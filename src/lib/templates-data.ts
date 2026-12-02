import { ResumeTemplate } from '@/types/template'

export const RESUME_TEMPLATES: ResumeTemplate[] = [
  // ===================== 3 FREE TEMPLATES =====================
  {
    id: 'default_v1',
    name: 'Executive Standard',
    subtitle: 'Classic Single-Column',
    description: 'Battle-tested corporate format with crisp horizontal rules and optimal section hierarchy.',
    isPremium: false,
    atsFriendly: true,
    atsBaselineScore: 88,
    thumbnail: '/templates/previews/executive.png',
    category: 'Corporate',
    recommendedFor: ['Software Engineers', 'Managers', 'Analysts', 'Consultants'],
    styles: {
      fontFamily: 'Inter, sans-serif',
      primaryColor: '#1e293b',
      accentColor: '#2563eb',
      headingColor: '#0f172a',
      textColor: '#334155',
      fontSize: 'base',
      lineHeight: 'normal'
    },
    features: ['Single-column ATS layout', 'Standard header', 'Bullet points', 'Free export']
  },
  {
    id: 'classic',
    name: 'Heritage Traditional',
    subtitle: 'Timeless Serif Structure',
    description: 'Prestigious serif typography designed for legal, finance, and traditional corporate industries.',
    isPremium: false,
    atsFriendly: true,
    atsBaselineScore: 86,
    thumbnail: '/templates/previews/classic.png',
    category: 'Corporate',
    recommendedFor: ['Finance', 'Legal', 'Healthcare', 'Banking'],
    styles: {
      fontFamily: 'Georgia, serif',
      primaryColor: '#18181b',
      accentColor: '#3f3f46',
      headingColor: '#18181b',
      textColor: '#27272a',
      fontSize: 'base',
      lineHeight: 'normal'
    },
    features: ['Classic serif typography', 'Divider accents', 'High readability', 'Print friendly']
  },
  {
    id: 'modern',
    name: 'Metro Clean',
    subtitle: 'Contemporary Border Accent',
    description: 'Clean modern structure with a solid colored header bar and left-border timeline callouts.',
    isPremium: false,
    atsFriendly: true,
    atsBaselineScore: 84,
    thumbnail: '/templates/previews/modern.png',
    category: 'Minimalist',
    recommendedFor: ['Marketing', 'Operations', 'Product Management'],
    styles: {
      fontFamily: 'Roboto, sans-serif',
      primaryColor: '#2563eb',
      accentColor: '#60a5fa',
      headingColor: '#1d4ed8',
      textColor: '#374151',
      fontSize: 'base',
      lineHeight: 'normal'
    },
    features: ['Subtle left borders', 'Action highlight sections', 'High contrast', 'Standard parser structure']
  },

  // ===================== 7 PAID TEMPLATES (ALL ATS-FRIENDLY) =====================
  {
    id: 'ivy_league',
    name: 'Ivy League Elite',
    subtitle: 'Harvard / Wharton Standard',
    description: 'Strict, distraction-free typographic hierarchy engineered to pass Fortune 500 ATS systems with a 99% parse rate.',
    isPremium: true,
    atsFriendly: true,
    atsBaselineScore: 98,
    thumbnail: '/templates/previews/ivy_league.png',
    category: 'Academic',
    recommendedFor: ['Investment Banking', 'Big 4 Consulting', 'Private Equity', 'Ivy League Applicants'],
    styles: {
      fontFamily: '"Times New Roman", Times, serif',
      primaryColor: '#111827',
      accentColor: '#374151',
      headingColor: '#111827',
      textColor: '#1f2937',
      fontSize: 'base',
      lineHeight: 'tight'
    },
    features: ['Single-column 100% text only', 'No graphical dividers', 'Standard date-right alignment', 'Flawless OCR parsing']
  },
  {
    id: 'tech_minimalist',
    name: 'Silicon Minimalist',
    subtitle: 'FAANG / Tier-1 Tech Format',
    description: 'Built specifically for Software Engineers, ML Researchers, and DevOps professionals with tech-stack categorizers.',
    isPremium: true,
    atsFriendly: true,
    atsBaselineScore: 96,
    thumbnail: '/templates/previews/tech_minimalist.png',
    category: 'Tech',
    recommendedFor: ['Full Stack Engineers', 'DevOps / SRE', 'Data Scientists', 'Tech Leads'],
    styles: {
      fontFamily: 'system-ui, -apple-system, sans-serif',
      primaryColor: '#0f172a',
      accentColor: '#0ea5e9',
      headingColor: '#0284c7',
      textColor: '#334155',
      fontSize: 'sm',
      lineHeight: 'tight'
    },
    features: ['Category skills highlighting', 'GitHub / Project deep links', 'High density layout', 'Optimized for Greenhouse & Lever']
  },
  {
    id: 'corporate_leader',
    name: 'Fortune Executive',
    subtitle: 'C-Suite & Director Caliber',
    description: 'Executive format emphasizing leadership milestones, budget ownership, team scaling, and revenue metrics.',
    isPremium: true,
    atsFriendly: true,
    atsBaselineScore: 95,
    thumbnail: '/templates/previews/corporate_leader.png',
    category: 'Executive',
    recommendedFor: ['VP / Directors', 'Chief of Staff', 'Engineering Managers', 'Senior PMs'],
    styles: {
      fontFamily: 'Merriweather, serif',
      primaryColor: '#0f2942',
      accentColor: '#1e40af',
      headingColor: '#0f2942',
      textColor: '#334155',
      fontSize: 'base',
      lineHeight: 'normal'
    },
    features: ['Executive summary callout', 'Core competencies grid', 'Metrics emphasis', 'Formal ATS metadata']
  },
  {
    id: 'nordic_clean',
    name: 'Nordic Architecture',
    subtitle: 'Modern Clean Space',
    description: 'Inspired by Scandinavian design: generous margins, pristine typography, and maximum whitespace legibility.',
    isPremium: true,
    atsFriendly: true,
    atsBaselineScore: 94,
    thumbnail: '/templates/previews/nordic_clean.png',
    category: 'Minimalist',
    recommendedFor: ['Design Engineers', 'Product Designers', 'Scrum Masters', 'Architects'],
    styles: {
      fontFamily: '"Plus Jakarta Sans", sans-serif',
      primaryColor: '#1e293b',
      accentColor: '#0d9488',
      headingColor: '#0f766e',
      textColor: '#475569',
      fontSize: 'base',
      lineHeight: 'relaxed'
    },
    features: ['Optimal line-length', 'Clean headings', 'Zero parsing traps', 'High visual calm']
  },
  {
    id: 'compact_metrics',
    name: 'Metrics & Impact',
    subtitle: 'Quantified Achievement Dense',
    description: 'Compact high-yield format designed to fit 5-10 years of experience on 1 page with bullet impact framing.',
    isPremium: true,
    atsFriendly: true,
    atsBaselineScore: 97,
    thumbnail: '/templates/previews/compact_metrics.png',
    category: 'Tech',
    recommendedFor: ['Senior Engineers', 'Growth Marketers', 'Sales Executives', 'Operations Leads'],
    styles: {
      fontFamily: 'Inter, sans-serif',
      primaryColor: '#18181b',
      accentColor: '#4f46e5',
      headingColor: '#4338ca',
      textColor: '#27272a',
      fontSize: 'sm',
      lineHeight: 'tight'
    },
    features: ['High content density', 'Bold metric prefixing', 'Tight margin tuning', 'Workday & Taleo parsed']
  },
  {
    id: 'academic_chronological',
    name: 'Scholar & Research',
    subtitle: 'Chronological Academic CV',
    description: 'Tailored for PhDs, researchers, doctors, and academics requiring publications, citations, and patents.',
    isPremium: true,
    atsFriendly: true,
    atsBaselineScore: 99,
    thumbnail: '/templates/previews/academic.png',
    category: 'Academic',
    recommendedFor: ['Postdocs', 'Professors', 'BioTech Scientists', 'Clinical Researchers'],
    styles: {
      fontFamily: 'Lora, serif',
      primaryColor: '#1c1917',
      accentColor: '#57534e',
      headingColor: '#292524',
      textColor: '#44403c',
      fontSize: 'base',
      lineHeight: 'normal'
    },
    features: ['Publications support', 'Pure semantic HTML markup', 'Chronological sorting', 'Highest ATS index score']
  },
  {
    id: 'executive_split',
    name: 'Monogram Vanguard',
    subtitle: 'Refined Single-Page Professional',
    description: 'Subtle monogram header and discreet color band combined with a strictly linear ATS-parseable body structure.',
    isPremium: true,
    atsFriendly: true,
    atsBaselineScore: 93,
    thumbnail: '/templates/previews/executive_split.png',
    category: 'Executive',
    recommendedFor: ['Corporate Executives', 'Brand Strategists', 'Senior HR', 'Finance Leaders'],
    styles: {
      fontFamily: 'Outfit, sans-serif',
      primaryColor: '#09090b',
      accentColor: '#059669',
      headingColor: '#047857',
      textColor: '#27272a',
      fontSize: 'base',
      lineHeight: 'normal'
    },
    features: ['Linear DOM structure', 'Monogram initials', 'Optional photo slot', 'Semantic section tags']
  }
]

