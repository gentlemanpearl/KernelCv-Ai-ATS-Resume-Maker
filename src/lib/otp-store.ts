/**
 * Secure OTP Store with global persistence across Next.js Turbopack instances
 */
import crypto from 'crypto'
import { timingSafeCompare } from './password-security'

export interface StoredOtp {
  otp: string
  expiresAt: number
  attempts: number
}

// Attach to globalThis so all API routes and NextAuth handlers share the exact same store
const globalForOtp = globalThis as unknown as {
  __kernelCvOtpStore?: Map<string, StoredOtp>
  __kernelCvVerifiedTokens?: Set<string>
}

export const otpStore =
  globalForOtp.__kernelCvOtpStore || new Map<string, StoredOtp>()

if (!globalForOtp.__kernelCvOtpStore) {
  globalForOtp.__kernelCvOtpStore = otpStore
}

export const verifiedTokens =
  globalForOtp.__kernelCvVerifiedTokens || new Set<string>()

if (!globalForOtp.__kernelCvVerifiedTokens) {
  globalForOtp.__kernelCvVerifiedTokens = verifiedTokens
}

export function formatPhoneNumber(phone: string): string {
  const clean = phone.replace(/[^\d+]/g, '')
  return clean.startsWith('+') ? clean : `+91${clean}`
}

/**
 * Save newly generated OTP for a phone number with 5-minute TTL
 */
export function saveOtp(phone: string, otp: string, ttlMinutes: number = 5): void {
  const formatted = formatPhoneNumber(phone)
  const expiresAt = Date.now() + ttlMinutes * 60 * 1000

  otpStore.set(formatted, {
    otp: otp.trim(),
    expiresAt,
    attempts: 0,
  })
}

/**
 * Strictly verify the OTP entered by user against the stored code
 */
export function verifyOtpCode(
  phone: string,
  userOtp: string
): { success: boolean; error?: string } {
  const formatted = formatPhoneNumber(phone)
  const entry = otpStore.get(formatted)

  if (!entry) {
    return {
      success: false,
      error: 'No active OTP found for this phone number. Please click "Send Verification Code" first.',
    }
  }

  // Check expiration
  if (Date.now() > entry.expiresAt) {
    otpStore.delete(formatted)
    return {
      success: false,
      error: 'Verification code has expired. Please request a new code.',
    }
  }

  // Increment failure attempt counter
  entry.attempts += 1

  // Check maximum failed attempts (prevent brute force)
  if (entry.attempts > 5) {
    otpStore.delete(formatted)
    return {
      success: false,
      error: 'Too many incorrect attempts. For security, please request a new verification code.',
    }
  }

  // Constant-time strict match check
  if (!timingSafeCompare(entry.otp, userOtp.trim())) {
    if (entry.attempts >= 5) {
      otpStore.delete(formatted)
      return {
        success: false,
        error: 'Too many incorrect attempts. For security, please request a new verification code.',
      }
    }
    return {
      success: false,
      error: 'Incorrect OTP code. Please enter the exact 6-digit code received on your phone.',
    }
  }

  // Verification successful! Invalidate OTP to prevent replay attacks
  otpStore.delete(formatted)
  return { success: true }
}

/**
 * Issue a cryptographically random short-lived (60s) verification proof token after successful OTP verification
 */
export function issueVerifiedToken(phone: string): string {
  const formatted = formatPhoneNumber(phone)
  const token = `vt_${crypto.randomBytes(24).toString('base64url')}`
  const key = `${formatted}:${token}`
  verifiedTokens.add(key)

  // Invalidate after 60 seconds
  setTimeout(() => verifiedTokens.delete(key), 60 * 1000)
  return token
}

/**
 * Consume verified proof token during NextAuth authorization
 */
export function consumeVerifiedToken(phone: string, token: string): boolean {
  const formatted = formatPhoneNumber(phone)
  const key = `${formatted}:${token}`
  if (verifiedTokens.has(key)) {
    verifiedTokens.delete(key)
    return true
  }
  return false
}
