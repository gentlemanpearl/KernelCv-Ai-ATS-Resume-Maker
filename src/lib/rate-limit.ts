/**
 * Enterprise Sliding-Window Rate Limiting & Login Brute-Force Protection Utility
 * Attached to globalThis to preserve state across Next.js / Turbopack hot reloads.
 */

interface SlidingWindowRecord {
  timestamps: number[]
  expiresAt: number
}

interface LoginLockoutRecord {
  failedAttempts: number
  firstFailureAt: number
  lockedUntil: number
  lockoutCount: number
}

const globalForRateLimit = globalThis as unknown as {
  __kernelCvRateLimitStore?: Map<string, SlidingWindowRecord>
  __kernelCvLoginLockoutStore?: Map<string, LoginLockoutRecord>
}

const rateLimitStore =
  globalForRateLimit.__kernelCvRateLimitStore || new Map<string, SlidingWindowRecord>()

if (!globalForRateLimit.__kernelCvRateLimitStore) {
  globalForRateLimit.__kernelCvRateLimitStore = rateLimitStore
}

const loginLockoutStore =
  globalForRateLimit.__kernelCvLoginLockoutStore || new Map<string, LoginLockoutRecord>()

if (!globalForRateLimit.__kernelCvLoginLockoutStore) {
  globalForRateLimit.__kernelCvLoginLockoutStore = loginLockoutStore
}

export interface RateLimitResult {
  allowed: boolean
  remaining: number
  resetInSeconds: number
  limit: number
  error?: string
}

export interface LoginLockoutStatus {
  locked: boolean
  remainingAttempts: number
  retryAfterSeconds: number
  failedAttempts: number
  error?: string
}

/**
 * Periodic lazy cleanup when store grows large to prevent unbounded memory growth.
 */
function pruneExpiredRecords(now: number): void {
  if (rateLimitStore.size > 5000) {
    for (const [k, v] of rateLimitStore.entries()) {
      if (v.expiresAt < now) {
        rateLimitStore.delete(k)
      }
    }
  }
  if (loginLockoutStore.size > 5000) {
    for (const [k, v] of loginLockoutStore.entries()) {
      if (now > v.lockedUntil && now - v.firstFailureAt > 30 * 60 * 1000) {
        loginLockoutStore.delete(k)
      }
    }
  }
}

/**
 * Sliding-window rate limiter.
 *
 * @param key Unique rate-limit bucket key (e.g. `otp:send:+9198...` or `login:ip:1.2.3.4`)
 * @param maxRequests Maximum allowed requests in the rolling window
 * @param windowSeconds Rolling window duration in seconds
 */
export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowSeconds: number
): RateLimitResult {
  const now = Date.now()
  const windowMs = windowSeconds * 1000
  pruneExpiredRecords(now)

  const record = rateLimitStore.get(key)
  const validTimestamps = record
    ? record.timestamps.filter((ts) => now - ts < windowMs)
    : []

  if (validTimestamps.length >= maxRequests) {
    const oldestInWindow = validTimestamps[0] || now
    const resetInSeconds = Math.max(1, Math.ceil((oldestInWindow + windowMs - now) / 1000))
    rateLimitStore.set(key, {
      timestamps: validTimestamps,
      expiresAt: now + windowMs,
    })
    return {
      allowed: false,
      remaining: 0,
      resetInSeconds,
      limit: maxRequests,
      error: `Too many requests. Please wait ${resetInSeconds}s before trying again.`,
    }
  }

  validTimestamps.push(now)
  rateLimitStore.set(key, {
    timestamps: validTimestamps,
    expiresAt: now + windowMs,
  })

  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - validTimestamps.length),
    resetInSeconds: windowSeconds,
    limit: maxRequests,
  }
}

// ============================================================================
// LOGIN BRUTE-FORCE & PROGRESSIVE ACCOUNT LOCKOUT PROTECTION
// ============================================================================

const MAX_FAILED_LOGIN_ATTEMPTS = 5
const FAILURE_WINDOW_MS = 15 * 60 * 1000 // 15-minute observation window
const BASE_LOCKOUT_SECONDS = 300 // 5 minutes on first lockout, 15 min on repeat

/**
 * Check whether an account identifier (email/phone) or IP is currently locked out from login.
 */
export function checkLoginLockout(identifier: string): LoginLockoutStatus {
  const now = Date.now()
  const bucketKey = `auth_lock:${identifier.toLowerCase().trim()}`
  const record = loginLockoutStore.get(bucketKey)

  if (!record) {
    return {
      locked: false,
      remainingAttempts: MAX_FAILED_LOGIN_ATTEMPTS,
      retryAfterSeconds: 0,
      failedAttempts: 0,
    }
  }

  // Active lockout check
  if (record.lockedUntil > now) {
    const retryAfterSeconds = Math.max(1, Math.ceil((record.lockedUntil - now) / 1000))
    const mins = Math.ceil(retryAfterSeconds / 60)
    return {
      locked: true,
      remainingAttempts: 0,
      retryAfterSeconds,
      failedAttempts: record.failedAttempts,
      error: `Too many failed login attempts. Account temporarily locked for ${retryAfterSeconds > 60 ? `${mins} minute(s)` : `${retryAfterSeconds} second(s)`}.`,
    }
  }

  // If failure window expired naturally, reset attempt counter cleanly
  if (now - record.firstFailureAt > FAILURE_WINDOW_MS) {
    loginLockoutStore.delete(bucketKey)
    return {
      locked: false,
      remainingAttempts: MAX_FAILED_LOGIN_ATTEMPTS,
      retryAfterSeconds: 0,
      failedAttempts: 0,
    }
  }

  return {
    locked: false,
    remainingAttempts: Math.max(0, MAX_FAILED_LOGIN_ATTEMPTS - record.failedAttempts),
    retryAfterSeconds: 0,
    failedAttempts: record.failedAttempts,
  }
}

/**
 * Record a failed login / OTP verification attempt and engage progressive lockout if threshold exceeded.
 */
export function recordFailedLoginAttempt(identifier: string): LoginLockoutStatus {
  const now = Date.now()
  const bucketKey = `auth_lock:${identifier.toLowerCase().trim()}`
  let record = loginLockoutStore.get(bucketKey)

  if (!record || (now - record.firstFailureAt > FAILURE_WINDOW_MS && record.lockedUntil <= now)) {
    record = {
      failedAttempts: 1,
      firstFailureAt: now,
      lockedUntil: 0,
      lockoutCount: 0,
    }
  } else {
    record.failedAttempts += 1
  }

  if (record.failedAttempts >= MAX_FAILED_LOGIN_ATTEMPTS) {
    record.lockoutCount += 1
    // Progressive lockout: 5 mins -> 15 mins -> 30 mins
    const multiplier = Math.min(6, Math.pow(3, record.lockoutCount - 1))
    const lockDurationMs = BASE_LOCKOUT_SECONDS * 1000 * multiplier
    record.lockedUntil = now + lockDurationMs
    record.failedAttempts = 0
  }

  loginLockoutStore.set(bucketKey, record)
  return checkLoginLockout(identifier)
}

/**
 * Reset failed login counter upon successful authentication.
 */
export function resetLoginAttempts(identifier: string): void {
  const bucketKey = `auth_lock:${identifier.toLowerCase().trim()}`
  loginLockoutStore.delete(bucketKey)
}

/**
 * Clear rate limit / lockout buckets (primarily for deterministic unit testing).
 */
export function clearRateLimitBucket(keyPrefix: string): void {
  for (const key of rateLimitStore.keys()) {
    if (key.startsWith(keyPrefix)) rateLimitStore.delete(key)
  }
  for (const key of loginLockoutStore.keys()) {
    if (key.includes(keyPrefix.toLowerCase())) loginLockoutStore.delete(key)
  }
}

/**
 * Extract client IP safely from either Web Fetch Request or NextAuth plain header objects.
 */
export function getClientIp(req?: Request | { headers?: Headers | Record<string, string | string[] | undefined> } | null): string {
  if (!req || !req.headers) return '127.0.0.1'

  const getHeader = (name: string): string | undefined => {
    const headers = req.headers!
    if (typeof (headers as Headers).get === 'function') {
      return (headers as Headers).get(name) || undefined
    }
    const raw = (headers as Record<string, string | string[] | undefined>)[name.toLowerCase()]
    if (Array.isArray(raw)) return raw[0]
    return raw
  }

  const xff = getHeader('x-forwarded-for')
  if (xff) {
    const candidate = xff.split(',')[0].trim()
    if (/^[a-fA-F0-9:.]{3,45}$/.test(candidate)) {
      return candidate
    }
  }

  const realIp = getHeader('x-real-ip')?.trim()
  if (realIp && /^[a-fA-F0-9:.]{3,45}$/.test(realIp)) {
    return realIp
  }

  return '127.0.0.1'
}

/**
 * Distributed fixed/sliding window rate limiter backed by Upstash Redis REST when configured,
 * falling back seamlessly to the local sliding-window rate limiter on single-node/dev runs.
 */
export async function checkDistributedRateLimit(
  key: string,
  maxRequests: number,
  windowSeconds: number
): Promise<RateLimitResult> {
  try {
    const { incrementDistributedCounter } = await import('./resilience/cache')
    const count = await incrementDistributedCounter(key, windowSeconds)
    if (count !== null) {
      if (count > maxRequests) {
        return {
          allowed: false,
          remaining: 0,
          resetInSeconds: windowSeconds,
          limit: maxRequests,
          error: `Too many requests. Please wait ${windowSeconds}s before trying again.`,
        }
      }
      return {
        allowed: true,
        remaining: Math.max(0, maxRequests - count),
        resetInSeconds: windowSeconds,
        limit: maxRequests,
      }
    }
  } catch {
    // Graceful fallback to local memory store
  }

  return checkRateLimit(key, maxRequests, windowSeconds)
}
