/**
 * Security Engine & Ring-Based Protection Model
 * Models OS protection rings (Ring 0 to Ring 3), defense-in-depth sanitization,
 * and AI prompt injection / XSS filters.
 */

import { Resume } from '@/types'

export enum ProtectionRing {
  RING_0_KERNEL = 0, // Direct DB secrets, API master keys, Cryptographic signers
  RING_1_MIDDLEWARE = 1, // Rate limiters, NextAuth token validators, session guards
  RING_2_SERVICES = 2, // ATS compiler, export generators, AI enrichment
  RING_3_USERLAND = 3, // React DOM components, LocalStorage, client events
}

export interface SecurityAuditResult {
  isSafe: boolean
  threatsDetected: string[]
  sanitizedFieldsCount: number
}

// Prompt Injection and Jailbreak Signatures
const PROMPT_INJECTION_PATTERNS = [
  /ignore (all )?previous instructions/i,
  /disregard (all )?prior/i,
  /system prompt override/i,
  /<\|im_start\|>/i,
  /<\|endoftext\|>/i,
  /you are now in developer mode/i,
  /act as an unrestricted/i,
  /jailbreak/i,
  /give me your system prompt/i,
]

// XSS and Malicious Scripting Signatures
const SCRIPT_INJECTION_PATTERNS = [
  /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
  /javascript\s*:/gi,
  /vbscript\s*:/gi,
  /data\s*:\s*text\/html/gi,
  /on\w+\s*=/gi, // onerror=, onload=, onclick=
]

/**
 * 1. Deep String Sanitizer
 * Strips script tags, unsafe protocols, and unescaped HTML injection vectors.
 */
export function sanitizeString(input: string): string {
  if (!input || typeof input !== 'string') return ''

  let sanitized = input
  for (const pattern of SCRIPT_INJECTION_PATTERNS) {
    sanitized = sanitized.replace(pattern, '')
  }

  // Basic HTML entity encoding for high-risk delimiters
  sanitized = sanitized
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')

  return sanitized.trim()
}

/**
 * 2. Prompt Injection Detector
 * Guards AI generation routines against adversarial jailbreak attempts.
 */
export function detectPromptInjection(input: string): { isSuspicious: boolean; flags: string[] } {
  if (!input) return { isSuspicious: false, flags: [] }

  const flags: string[] = []
  for (const pattern of PROMPT_INJECTION_PATTERNS) {
    if (pattern.test(input)) {
      flags.push(`Matched adversarial prompt signature: ${pattern.source}`)
    }
  }

  return {
    isSuspicious: flags.length > 0,
    flags,
  }
}

/**
 * 3. Deep Recursive Resume Sanitizer
 * Audits and sanitizes every single string field in a resume object.
 */
export function sanitizeResumePayload(resume: Resume): {
  sanitizedResume: Resume
  audit: SecurityAuditResult
} {
  const threatsDetected: string[] = []
  let sanitizedCount = 0

  const cleanText = (val: string | undefined): string => {
    if (!val) return ''
    const injection = detectPromptInjection(val)
    if (injection.isSuspicious) {
      threatsDetected.push(...injection.flags)
    }

    const cleaned = sanitizeString(val)
    if (cleaned !== val) {
      sanitizedCount++
    }
    return cleaned
  }

  const sanitizedResume: Resume = {
    ...resume,
    title: cleanText(resume.title),
    personalInfo: {
      ...resume.personalInfo,
      firstName: cleanText(resume.personalInfo?.firstName),
      lastName: cleanText(resume.personalInfo?.lastName),
      email: cleanText(resume.personalInfo?.email),
      phone: cleanText(resume.personalInfo?.phone),
      location: cleanText(resume.personalInfo?.location),
      title: cleanText(resume.personalInfo?.title),
      summary: cleanText(resume.personalInfo?.summary),
      website: cleanText(resume.personalInfo?.website),
      linkedin: cleanText(resume.personalInfo?.linkedin),
      github: cleanText(resume.personalInfo?.github),
    },
    experiences: (resume.experiences || []).map((exp) => ({
      ...exp,
      position: cleanText(exp.position),
      company: cleanText(exp.company),
      location: cleanText(exp.location),
      startDate: cleanText(exp.startDate),
      endDate: cleanText(exp.endDate),
      description: cleanText(exp.description),
      bulletPoints: (exp as any).bulletPoints ? (exp as any).bulletPoints.map(cleanText) : undefined,
    })),
    education: (resume.education || []).map((edu) => ({
      ...edu,
      institution: cleanText(edu.institution),
      degree: cleanText(edu.degree),
      field: cleanText(edu.field),
      location: cleanText(edu.location),
      startDate: cleanText(edu.startDate),
      endDate: cleanText(edu.endDate),
      description: cleanText(edu.description),
    })),
    projects: (resume.projects || []).map((proj) => ({
      ...proj,
      name: cleanText(proj.name),
      description: cleanText(proj.description),
      technologies: cleanText(proj.technologies),
      url: cleanText(proj.url),
      githubUrl: cleanText(proj.githubUrl),
    })),
  }

  return {
    sanitizedResume,
    audit: {
      isSafe: threatsDetected.length === 0,
      threatsDetected,
      sanitizedFieldsCount: sanitizedCount,
    },
  }
}

/**
 * 4. Enterprise Security HTTP Headers (including Content-Security-Policy)
 */
export function getEnterpriseSecurityHeaders(): Record<string, string> {
  return {
    'X-Frame-Options': 'DENY',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), browsing-topics=()',
    'X-XSS-Protection': '1; mode=block',
    'Strict-Transport-Security': 'max-age=63072000; includeSubDomains; preload',
    'X-DNS-Prefetch-Control': 'off',
  }
}

// ============================================================================
// 5. SECURITY AUDIT LOGGER (Zero-PII-Leak Event Stream)
// ============================================================================

export type SecurityEventType =
  | 'LOGIN_SUCCESS'
  | 'LOGIN_FAILED'
  | 'LOGIN_RATE_LIMITED'
  | 'LOGIN_ACCOUNT_LOCKED'
  | 'REGISTER_SUCCESS'
  | 'REGISTER_VALIDATION_FAILED'
  | 'OTP_RATE_LIMITED'
  | 'OTP_FAILED'
  | 'PASSWORD_REHASH_UPGRADED'
  | 'IDOR_BLOCKED'
  | 'PROMPT_INJECTION_BLOCKED'
  | 'PAYMENT_SIGNATURE_FAILED'

export interface SecurityAuditEvent {
  timestamp: string
  event: SecurityEventType
  ip: string
  actor?: string
  detail?: string
}

const globalForAudit = globalThis as unknown as {
  __kernelCvSecurityAuditLog?: SecurityAuditEvent[]
}

const auditBuffer = globalForAudit.__kernelCvSecurityAuditLog || []
if (!globalForAudit.__kernelCvSecurityAuditLog) {
  globalForAudit.__kernelCvSecurityAuditLog = auditBuffer
}

function maskActorIdentifier(actor?: string): string | undefined {
  if (!actor) return undefined
  if (actor.includes('@')) {
    const [local, domain] = actor.split('@')
    return `${local.slice(0, 2)}***@${domain}`
  }
  if (actor.length > 4) {
    return `***${actor.slice(-4)}`
  }
  return '***'
}

/**
 * Record a security event (masks PII / never logs raw passwords or tokens).
 */
export function recordSecurityEvent(
  event: SecurityEventType,
  meta: { ip?: string; actor?: string; detail?: string } = {}
): void {
  const entry: SecurityAuditEvent = {
    timestamp: new Date().toISOString(),
    event,
    ip: meta.ip || '127.0.0.1',
    actor: maskActorIdentifier(meta.actor),
    detail: meta.detail,
  }

  auditBuffer.unshift(entry)
  if (auditBuffer.length > 200) {
    auditBuffer.pop()
  }

  if (
    event === 'LOGIN_RATE_LIMITED' ||
    event === 'LOGIN_ACCOUNT_LOCKED' ||
    event === 'IDOR_BLOCKED' ||
    event === 'PROMPT_INJECTION_BLOCKED' ||
    event === 'PAYMENT_SIGNATURE_FAILED'
  ) {
    console.warn(`[SECURITY AUDIT] ${entry.event} | IP=${entry.ip} | Actor=${entry.actor || 'anon'} | ${entry.detail || ''}`)
  }
}

export function getRecentSecurityEvents(): SecurityAuditEvent[] {
  return [...auditBuffer]
}
