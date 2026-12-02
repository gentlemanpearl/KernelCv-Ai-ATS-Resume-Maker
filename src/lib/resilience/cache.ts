/**
 * Two-Tier Application Cache with Cache-Stampede Protection
 *
 * Layer 1: Bounded in-memory LRU cache with stale-while-revalidate / stale-if-error window
 * Layer 2: Optional Distributed Redis (Upstash REST API) with circuit-breaker failover
 * Anti-Stampede: Jittered TTLs (+/- 15%) + single-flight concurrent promise coalescing
 */

import { LruCache } from '@/lib/lru-cache'
import { executeWithCircuitBreaker } from './circuit-breaker'
import { recordCacheOutcome } from './metrics'

interface CacheEnvelope<T> {
  value: T
  freshUntil: number
  staleUntil: number
}

const globalForAppCache = globalThis as unknown as {
  __kernelCvAppL1Cache?: LruCache<string, CacheEnvelope<any>>
  __kernelCvSingleFlight?: Map<string, Promise<any>>
}

const l1Cache =
  globalForAppCache.__kernelCvAppL1Cache || new LruCache<string, CacheEnvelope<any>>(1024)

if (!globalForAppCache.__kernelCvAppL1Cache) {
  globalForAppCache.__kernelCvAppL1Cache = l1Cache
}

const singleFlightMap =
  globalForAppCache.__kernelCvSingleFlight || new Map<string, Promise<any>>()

if (!globalForAppCache.__kernelCvSingleFlight) {
  globalForAppCache.__kernelCvSingleFlight = singleFlightMap
}

function getUpstashConfig(): { url: string; token: string } | null {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim()
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim()
  if (!url || !token || url.startsWith('your-') || token.startsWith('your-')) {
    return null
  }
  return { url: url.replace(/\/$/, ''), token }
}

export function isDistributedCacheConfigured(): boolean {
  return getUpstashConfig() !== null
}

/**
 * Add random +/- jitterPct (default 15%) to TTL so popular keys do not expire simultaneously.
 */
export function applyTtlJitter(ttlSeconds: number, jitterPct: number = 0.15): number {
  const min = 1 - jitterPct
  const max = 1 + jitterPct
  const factor = min + Math.random() * (max - min)
  return Math.max(1, Math.round(ttlSeconds * factor))
}

/**
 * Deduplicate concurrent callers asking for the exact same key (prevents cache stampedes).
 */
export async function singleFlight<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const existing = singleFlightMap.get(key)
  if (existing) {
    return existing as Promise<T>
  }

  const pending = (async () => {
    try {
      return await fn()
    } finally {
      singleFlightMap.delete(key)
    }
  })()

  singleFlightMap.set(key, pending)
  return pending
}

async function redisCommand<T = any>(args: (string | number)[]): Promise<T | null> {
  const cfg = getUpstashConfig()
  if (!cfg) return null

  return executeWithCircuitBreaker(
    'redis',
    async () => {
      const res = await fetch(cfg.url, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${cfg.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(args),
      })
      if (!res.ok) {
        throw new Error(`Upstash Redis HTTP ${res.status}`)
      }
      const data = await res.json()
      return (data?.result ?? null) as T | null
    },
    {
      timeoutMs: 1200,
      failureThreshold: 3,
      cooldownMs: 20000,
      fallback: () => null,
    }
  )
}

export async function cacheGet<T>(key: string): Promise<{ value: T; isStale: boolean } | null> {
  const now = Date.now()
  const l1 = l1Cache.get(key) as CacheEnvelope<T> | undefined
  if (l1) {
    if (now <= l1.freshUntil) {
      recordCacheOutcome(true)
      return { value: l1.value, isStale: false }
    }
    if (now <= l1.staleUntil) {
      return { value: l1.value, isStale: true }
    }
    l1Cache.delete(key)
  }

  const rawRedis = await redisCommand<string>(['GET', `kcv:${key}`])
  if (rawRedis) {
    try {
      const parsed = JSON.parse(rawRedis) as CacheEnvelope<T>
      if (parsed && parsed.value !== undefined) {
        l1Cache.put(key, parsed)
        if (now <= parsed.freshUntil) {
          recordCacheOutcome(true)
          return { value: parsed.value, isStale: false }
        }
        if (now <= parsed.staleUntil) {
          return { value: parsed.value, isStale: true }
        }
      }
    } catch {
      // Ignore corrupt cache entries
    }
  }

  recordCacheOutcome(false)
  return null
}

export async function cacheSet<T>(
  key: string,
  value: T,
  ttlSeconds: number,
  staleSeconds: number = ttlSeconds * 2
): Promise<void> {
  const jitteredTtl = applyTtlJitter(ttlSeconds)
  const now = Date.now()
  const envelope: CacheEnvelope<T> = {
    value,
    freshUntil: now + jitteredTtl * 1000,
    staleUntil: now + (jitteredTtl + staleSeconds) * 1000,
  }

  l1Cache.put(key, envelope)

  const totalExpiry = Math.max(1, jitteredTtl + staleSeconds)
  await redisCommand(['SET', `kcv:${key}`, JSON.stringify(envelope), 'EX', totalExpiry])
}

export async function cacheDelete(key: string): Promise<void> {
  l1Cache.delete(key)
  await redisCommand(['DEL', `kcv:${key}`])
}

/**
 * Read-through cache with SWR + stale-if-error + single-flight stampede defense.
 */
export async function getOrSetWithSWR<T>(
  key: string,
  fetcher: () => Promise<T>,
  options: { ttlSeconds?: number; staleSeconds?: number } = {}
): Promise<{ data: T; cached: boolean; staleFallback?: boolean }> {
  const ttlSeconds = options.ttlSeconds ?? 30
  const staleSeconds = options.staleSeconds ?? 120

  const cachedEntry = await cacheGet<T>(key)
  if (cachedEntry && !cachedEntry.isStale) {
    return { data: cachedEntry.value, cached: true }
  }

  try {
    const freshData = await singleFlight(key, async () => {
      const data = await fetcher()
      if (data !== null && data !== undefined) {
        await cacheSet(key, data, ttlSeconds, staleSeconds)
      }
      return data
    })
    return { data: freshData, cached: false }
  } catch (err) {
    // Graceful degradation: serve stale cache on upstream failure if available
    if (cachedEntry?.isStale) {
      return { data: cachedEntry.value, cached: true, staleFallback: true }
    }
    throw err
  }
}

export async function incrementDistributedCounter(key: string, windowSeconds: number): Promise<number | null> {
  const cfg = getUpstashConfig()
  if (!cfg) return null

  return executeWithCircuitBreaker(
    'redis',
    async () => {
      const res = await fetch(`${cfg.url}/pipeline`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${cfg.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify([
          ['INCR', `kcv:rl:${key}`],
          ['EXPIRE', `kcv:rl:${key}`, windowSeconds, 'NX'],
        ]),
      })
      if (!res.ok) throw new Error(`Redis pipeline HTTP ${res.status}`)
      const json = await res.json()
      const count = Number(json?.[0]?.result)
      return Number.isFinite(count) ? count : null
    },
    {
      timeoutMs: 800,
      failureThreshold: 3,
      cooldownMs: 15000,
      fallback: () => null,
    }
  )
}
