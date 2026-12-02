/**
 * Graceful Degradation, Priority Load Shedding & Virtual Waiting Room Controls
 */

export function isReadOnlyMode(): boolean {
  return process.env.READ_ONLY_MODE === 'true'
}

export function isWaitingRoomEnabled(): boolean {
  return process.env.WAITING_ROOM_ENABLED === 'true'
}

/**
 * Determine whether non-critical expensive AI operations should be shed under emergency pressure.
 */
export function shouldShedNonCriticalAi(): boolean {
  if (process.env.SHED_NON_CRITICAL_AI === 'true') {
    return true
  }

  // Optional automatic RSS memory backpressure guard (disabled unless memory exceeds 92% of budget)
  const maxMemoryMb = Number(process.env.APP_MAX_MEMORY_MB || 0)
  if (maxMemoryMb > 0) {
    const rssMb = process.memoryUsage().rss / (1024 * 1024)
    if (rssMb / maxMemoryMb >= 0.92) {
      return true
    }
  }

  return false
}

export const WAITING_ROOM_COOKIE = 'kernelcv_wr_pass'

/**
 * Generate an edge-compatible time-bounded admission token for the virtual waiting room.
 */
export function issueWaitingRoomToken(ttlSeconds: number = 900): string {
  const expiresAt = Date.now() + ttlSeconds * 1000
  const secret = (process.env.WAITING_ROOM_SECRET || process.env.NEXTAUTH_SECRET || 'kcv-wr-dev').trim()
  let checksum = 2166136261
  const input = `${expiresAt}:${secret}`
  for (let i = 0; i < input.length; i++) {
    checksum ^= input.charCodeAt(i)
    checksum = Math.imul(checksum, 16777619)
  }
  return `${expiresAt}.${(checksum >>> 0).toString(36)}`
}

export function hasValidWaitingRoomToken(cookieValue: string | undefined): boolean {
  if (!cookieValue) return false
  const [expStr, sig] = cookieValue.split('.')
  const expiresAt = Number(expStr)
  if (!Number.isFinite(expiresAt) || expiresAt < Date.now() || !sig) return false

  const secret = (process.env.WAITING_ROOM_SECRET || process.env.NEXTAUTH_SECRET || 'kcv-wr-dev').trim()
  let checksum = 2166136261
  const input = `${expiresAt}:${secret}`
  for (let i = 0; i < input.length; i++) {
    checksum ^= input.charCodeAt(i)
    checksum = Math.imul(checksum, 16777619)
  }
  return sig === (checksum >>> 0).toString(36)
}
