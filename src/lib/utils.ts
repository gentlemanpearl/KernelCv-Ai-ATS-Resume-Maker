import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(date: string | Date): string {
  const d = new Date(date)
  return d.toLocaleDateString('en-US', { 
    year: 'numeric', 
    month: 'long' 
  })
}

export function calculateProgress(resume: any): number {
  let completed = 0
  const total = 5

  if (resume.personalInfo?.firstName && resume.personalInfo?.lastName && resume.personalInfo?.email) {
    completed++
  }
  if (resume.experiences && resume.experiences.length > 0) {
    completed++
  }
  if (resume.education && resume.education.length > 0) {
    completed++
  }
  if (resume.skills && resume.skills.length > 0) {
    completed++
  }
  if (resume.projects && resume.projects.length > 0) {
    completed++
  }

  return Math.round((completed / total) * 100)
}

export function generateId(): string {
  return Math.random().toString(36).substr(2, 9)
}

export function extractKeywords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\w\s]/g, '')
    .split(/\s+/)
    .filter(word => word.length > 3)
    .filter((word, index, arr) => arr.indexOf(word) === index)
    .slice(0, 20)
}

/**
 * Format date to short month (Jan, Feb, Mar...)
 */
export function formatShortMonth(date: string | Date): string {
  const d = new Date(date)
  const shortMonths = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  const month = shortMonths[d.getMonth()]
  const year = d.getFullYear()
  return `${month} ${year}`
}

/**
 * Apply name case transformation
 */
export function applyNameCase(name: string, caseType: 'AS_TYPED' | 'ALL_CAPS' | 'TITLE' = 'AS_TYPED'): string {
  if (!name) return ''
  
  switch (caseType) {
    case 'ALL_CAPS':
      return name.toUpperCase()
    case 'TITLE':
      return name
        .toLowerCase()
        .split(' ')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ')
    case 'AS_TYPED':
    default:
      return name
  }
}

/**
 * Parse comma-separated string into array
 */
export function parseCommaSeparated(input: string): string[] {
  if (!input) return []
  return input
    .split(',')
    .map(item => item.trim())
    .filter(item => item.length > 0)
}

/**
 * Format education score based on type
 */
export function formatEducationScore(value: string, type: 'PERCENTAGE' | 'CGPA' = 'PERCENTAGE'): string {
  if (!value) return ''
  
  if (type === 'PERCENTAGE') {
    // Ensure it's a valid percentage
    const num = parseFloat(value.replace('%', ''))
    return isNaN(num) ? value : `${num}%`
  } else {
    // CGPA format
    return value.includes('/') ? value : `${value}/10`
  }
}

/**
 * Validate URL format
 */
export function isValidUrl(url: string): boolean {
  if (!url) return false
  try {
    new URL(url.startsWith('http') ? url : `https://${url}`)
    return true
  } catch {
    return false
  }
}
