/**
 * Centralized Server-Side Validation Schemas (Zod) & Payload Defense
 * Enforces strict type checks, bounds, regex constraints, CRLF/header safety, and XSS sanitization.
 */

import { z } from 'zod'
import { NextResponse } from 'next/server'
import { detectPromptInjection, sanitizeString } from './security-engine'

// Reject CRLF/newline characters to neutralize email header / log injection
const noControlChars = (val: string) => !/[\r\n\0]/.test(val)

export const safeEmailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(5, 'Email is too short')
  .max(254, 'Email must not exceed 254 characters')
  .refine(noControlChars, 'Invalid characters detected in email')
  .pipe(z.string().email('Please provide a valid email address'))

export const safePhoneSchema = z
  .string()
  .trim()
  .min(8, 'Valid phone number is required')
  .max(24, 'Phone number is too long')
  .transform((v) => v.replace(/[\s\-()]/g, ''))
  .refine(
    (v) => /^(\+91|91)?[6789]\d{9}$/.test(v) || /^\+?[1-9]\d{7,14}$/.test(v),
    'Please provide a valid phone number in international format (e.g. +919876543210)'
  )

export const safeNameSchema = z
  .string()
  .trim()
  .min(1, 'Name cannot be empty')
  .max(100, 'Name must not exceed 100 characters')
  .refine(noControlChars, 'Invalid characters detected in name')
  .transform((v) => sanitizeString(v))

/**
 * Strong password policy for newly registered users.
 */
export const strongPasswordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters long')
  .max(128, 'Password must not exceed 128 characters')
  .refine((p) => /[a-z]/.test(p), 'Password must include at least one lowercase letter')
  .refine((p) => /[A-Z]/.test(p), 'Password must include at least one uppercase letter')
  .refine(
    (p) => /[0-9]/.test(p) || /[^A-Za-z0-9]/.test(p),
    'Password must include at least one number or special character'
  )

/**
 * Login password schema (bounds checked; verifies legacy >=6 char passwords safely).
 */
export const loginPasswordSchema = z
  .string()
  .min(6, 'Password must be at least 6 characters')
  .max(128, 'Password exceeds maximum allowed length')

// ============================================================================
// AUTHENTICATION SCHEMAS
// ============================================================================

export const registerPayloadSchema = z.object({
  name: safeNameSchema,
  email: safeEmailSchema,
  password: strongPasswordSchema,
  phone: safePhoneSchema.optional().nullable().or(z.literal('')),
})

export const loginPayloadSchema = z.object({
  email: safeEmailSchema,
  password: loginPasswordSchema,
})

export const otpSendSchema = z.object({
  phone: safePhoneSchema,
})

export const otpVerifySchema = z.object({
  phone: safePhoneSchema,
  otp: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'OTP code must be strictly 6 numeric digits'),
  name: safeNameSchema.optional(),
})

// ============================================================================
// USER & RESUME SYNC SCHEMAS (Strict Mass-Assignment & IDOR Prevention)
// ============================================================================

export const safeUserIdSchema = z
  .string()
  .trim()
  .min(2, 'Invalid userId')
  .max(128, 'userId too long')
  .regex(/^[a-zA-Z0-9_@.+:\-]+$/, 'userId contains disallowed characters')

export const userSyncSchema = z
  .object({
    id: safeUserIdSchema.optional(),
    name: safeNameSchema.optional(),
    email: safeEmailSchema.optional(),
    phone: safePhoneSchema.optional().nullable().or(z.literal('')),
    image: z
      .string()
      .trim()
      .max(500)
      .refine(
        (u) => !u || /^https?:\/\//i.test(u) || /^data:image\/(png|jpeg|jpg|webp);base64,/.test(u),
        'Invalid avatar URL protocol'
      )
      .optional()
      .nullable(),
  })
  .refine((data) => Boolean(data.email || data.phone), {
    message: 'Email or phone number is required to save user',
  })

export const resumeSyncPostSchema = z.object({
  userId: safeUserIdSchema,
  resume: z.object({
    id: z.string().max(128).optional(),
    title: z.string().max(150).optional(),
    template: z.string().max(64).optional(),
    templateSettings: z.record(z.string(), z.any()).optional(),
    personalInfo: z.record(z.string(), z.any()).optional(),
    experiences: z.array(z.record(z.string(), z.any())).max(30).optional(),
    education: z.array(z.record(z.string(), z.any())).max(20).optional(),
    skills: z.array(z.any()).max(100).optional(),
    projects: z.array(z.record(z.string(), z.any())).max(30).optional(),
    selectedSkills: z.record(z.string(), z.any()).optional(),
    technicalSkills: z.any().optional(),
  }),
})

// ============================================================================
// PAYMENT & NOTIFICATION SCHEMAS
// ============================================================================

export const paymentConfirmSchema = z
  .object({
    paymentId: z.string().trim().max(100).regex(/^[\w-]+$/).optional(),
    orderId: z.string().trim().max(100).regex(/^[\w-]+$/).optional(),
    email: safeEmailSchema.optional(),
    phone: safePhoneSchema.optional(),
    name: safeNameSchema.optional(),
    amount: z.coerce.number().finite().positive().max(100000).default(9),
    currency: z.enum(['INR', 'USD']).default('INR'),
    signature: z.string().trim().max(256).optional(),
    checkoutToken: z.string().trim().max(512).optional(),
  })
  .refine((data) => Boolean(data.email || data.phone), {
    message: 'Customer email or phone number is required',
  })

export const welcomeNotifySchema = z
  .object({
    email: safeEmailSchema.optional(),
    phone: safePhoneSchema.optional(),
    name: safeNameSchema.optional(),
  })
  .refine((data) => Boolean(data.email || data.phone), {
    message: 'Either email or phone number is required',
  })

export const sendResumeNotifySchema = z
  .object({
    email: safeEmailSchema.optional(),
    phone: safePhoneSchema.optional(),
    name: safeNameSchema.optional(),
    pdfBase64: z.string().max(7_000_000, 'PDF attachment exceeds 5MB limit').optional(),
    filename: z
      .string()
      .trim()
      .max(120)
      .transform((f) => f.replace(/[^a-zA-Z0-9._-]/g, '_'))
      .optional(),
  })
  .refine((data) => Boolean(data.email || data.phone), {
    message: 'Recipient email or phone number is required',
  })

// ============================================================================
// AI ENDPOINT SCHEMAS (Token Exhaustion & Prompt Injection Protection)
// ============================================================================

export const aiBulletSchema = z.object({
  bulletPoint: z
    .string()
    .trim()
    .min(1, 'Description or bullet point text is required')
    .max(2000, 'Input text exceeds the maximum limit of 2,000 characters'),
  context: z.string().max(1000).optional(),
  bulletStyle: z.enum(['dot', 'dash', 'arrow', 'number']).optional().default('dot'),
})

export const aiSummarySchema = z.object({
  personalInfo: z.record(z.string(), z.any()).refine((obj) => Object.keys(obj).length > 0, {
    message: 'Candidate personal info is required',
  }),
  experiences: z.array(z.record(z.string(), z.any())).max(20).optional().default([]),
  existingSummary: z.string().max(2000).optional().default(''),
})

export const aiTailorSchema = z.object({
  resume: z.record(z.string(), z.any()).refine((obj) => Object.keys(obj).length > 0, {
    message: 'Resume is required',
  }),
  jobDescription: z
    .string()
    .trim()
    .min(1, 'Job description is required')
    .max(5000, 'Job description exceeds maximum limit of 5,000 characters'),
})

export const aiGenerateResumeSchema = z.object({
  userData: z.record(z.string(), z.any()).refine((obj) => Object.keys(obj).length > 0, {
    message: 'User data is required',
  }),
  jobDescription: z.string().max(5000).optional(),
})

export const chatPayloadSchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().trim().min(1, 'Message content cannot be empty').max(2000),
      })
    )
    .min(1, 'Valid messages array is required')
    .max(30, 'Conversation context limit exceeded'),
})

// ============================================================================
// SHARED REQUEST PARSER & SANITIZER
// ============================================================================

export type ParseResult<T> =
  | { ok: true; data: T }
  | { ok: false; response: NextResponse }

/**
 * Safely read, size-check, JSON-parse, and Zod-validate any incoming API request body.
 */
export async function parseAndValidate<T>(
  req: Request,
  schema: z.ZodType<T>,
  options: { maxBytes?: number; checkInjectionOnFields?: string[] } = {}
): Promise<ParseResult<T>> {
  const maxBytes = options.maxBytes ?? 512_000 // Default 512 KB cap

  let rawText: string
  try {
    rawText = await req.text()
  } catch {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Unable to read request body' }, { status: 400 }),
    }
  }

  if (Buffer.byteLength(rawText, 'utf8') > maxBytes) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: `Payload size exceeds maximum allowed limit (${Math.round(maxBytes / 1024)}KB)` },
        { status: 413 }
      ),
    }
  }

  let parsedJson: unknown
  try {
    parsedJson = rawText ? JSON.parse(rawText) : {}
  } catch {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Malformed JSON request payload' }, { status: 400 }),
    }
  }

  const result = schema.safeParse(parsedJson)
  if (!result.success) {
    const firstIssue = result.error.issues[0]
    const message = firstIssue?.message || 'Validation failed'
    return {
      ok: false,
      response: NextResponse.json(
        {
          error: message,
          validationErrors: result.error.issues.map((issue) => ({
            field: issue.path.join('.') || 'body',
            message: issue.message,
          })),
        },
        { status: 400 }
      ),
    }
  }

  // Optional prompt-injection guard on specified text fields
  if (options.checkInjectionOnFields && result.data && typeof result.data === 'object') {
    const record = result.data as Record<string, unknown>
    for (const field of options.checkInjectionOnFields) {
      const val = record[field]
      if (typeof val === 'string') {
        const injectionCheck = detectPromptInjection(val)
        if (injectionCheck.isSuspicious) {
          return {
            ok: false,
            response: NextResponse.json(
              { error: 'Potentially unsafe prompt instruction detected and blocked.' },
              { status: 400 }
            ),
          }
        }
      }
    }
  }

  return { ok: true, data: result.data }
}
