/**
 * Fail-Fast Timeouts & Downstream Circuit Breakers
 * Prevents cascading latency and worker starvation when external APIs or DBs degrade.
 */

import { updateCircuitBreakerMetric } from './metrics'

export type BreakerState = 'CLOSED' | 'OPEN' | 'HALF_OPEN'

export interface CircuitBreakerOptions<T> {
  timeoutMs?: number
  failureThreshold?: number
  cooldownMs?: number
  fallback?: (reason: unknown) => T | Promise<T>
}

interface BreakerRecord {
  state: BreakerState
  consecutiveFailures: number
  openedAt: number
  halfOpenInFlight: boolean
}

const globalForBreakers = globalThis as unknown as {
  __kernelCvCircuitBreakers?: Map<string, BreakerRecord>
}

const breakerMap =
  globalForBreakers.__kernelCvCircuitBreakers || new Map<string, BreakerRecord>()

if (!globalForBreakers.__kernelCvCircuitBreakers) {
  globalForBreakers.__kernelCvCircuitBreakers = breakerMap
}

export class CircuitOpenError extends Error {
  public readonly dependency: string
  constructor(dependency: string) {
    super(`Circuit breaker OPEN for dependency "${dependency}"`)
    this.name = 'CircuitOpenError'
    this.dependency = dependency
  }
}

export class TimeoutError extends Error {
  constructor(label: string, timeoutMs: number) {
    super(`Operation "${label}" timed out after ${timeoutMs}ms`)
    this.name = 'TimeoutError'
  }
}

/**
 * Race any async operation against a strict deadline and always clear the timer.
 */
export async function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  label: string
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new TimeoutError(label, timeoutMs)), timeoutMs)
    if (typeof (timer as any).unref === 'function') {
      ;(timer as any).unref()
    }
  })

  try {
    return await Promise.race([promise, timeoutPromise])
  } finally {
    if (timer !== undefined) clearTimeout(timer)
  }
}

function getOrCreateRecord(name: string): BreakerRecord {
  let rec = breakerMap.get(name)
  if (!rec) {
    rec = { state: 'CLOSED', consecutiveFailures: 0, openedAt: 0, halfOpenInFlight: false }
    breakerMap.set(name, rec)
    updateCircuitBreakerMetric(name, rec.state, 0)
  }
  return rec
}

/**
 * Execute an external call protected by a strict timeout + circuit breaker state machine.
 */
export async function executeWithCircuitBreaker<T>(
  name: string,
  operation: () => Promise<T>,
  options: CircuitBreakerOptions<T> = {}
): Promise<T> {
  const timeoutMs = options.timeoutMs ?? 10000
  const failureThreshold = options.failureThreshold ?? 4
  const cooldownMs = options.cooldownMs ?? 30000
  const rec = getOrCreateRecord(name)
  const now = Date.now()

  if (rec.state === 'OPEN') {
    if (now - rec.openedAt < cooldownMs) {
      const err = new CircuitOpenError(name)
      if (options.fallback) return await options.fallback(err)
      throw err
    }
    rec.state = 'HALF_OPEN'
    rec.halfOpenInFlight = false
    updateCircuitBreakerMetric(name, rec.state, rec.consecutiveFailures)
  }

  if (rec.state === 'HALF_OPEN') {
    if (rec.halfOpenInFlight) {
      const err = new CircuitOpenError(name)
      if (options.fallback) return await options.fallback(err)
      throw err
    }
    rec.halfOpenInFlight = true
  }

  try {
    const result = await withTimeout(operation(), timeoutMs, name)
    rec.state = 'CLOSED'
    rec.consecutiveFailures = 0
    rec.halfOpenInFlight = false
    updateCircuitBreakerMetric(name, rec.state, 0)
    return result
  } catch (err) {
    rec.halfOpenInFlight = false
    rec.consecutiveFailures += 1

    if (rec.state === 'HALF_OPEN' || rec.consecutiveFailures >= failureThreshold) {
      rec.state = 'OPEN'
      rec.openedAt = Date.now()
    }
    updateCircuitBreakerMetric(name, rec.state, rec.consecutiveFailures)

    if (options.fallback) {
      return await options.fallback(err)
    }
    throw err
  }
}

export function getCircuitBreakerStatus(name: string): BreakerState {
  return getOrCreateRecord(name).state
}

export function getAllCircuitBreakerSnapshots(): Record<string, { state: BreakerState; consecutiveFailures: number }> {
  const result: Record<string, { state: BreakerState; consecutiveFailures: number }> = {}
  for (const [k, v] of breakerMap.entries()) {
    result[k] = { state: v.state, consecutiveFailures: v.consecutiveFailures }
  }
  return result
}

export function resetCircuitBreakers(): void {
  breakerMap.clear()
}
