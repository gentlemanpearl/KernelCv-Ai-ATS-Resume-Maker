/**
 * High-Load Telemetry & Golden Signals Engine (RED / USE Metrics)
 * Tracks rolling p50/p95/p99 latency, 5xx error rates, runtime memory,
 * event-loop lag, cache efficiency, queue depth, and downstream circuit breakers.
 */

export type AlertSeverity = 'OK' | 'WARNING' | 'CRITICAL'

export interface ThresholdEvaluation {
  severity: AlertSeverity
  metric: string
  value: number | string
  threshold: string
}

interface HttpSample {
  timestamp: number
  durationMs: number
  status: number
  route: string
}

interface MetricsState {
  startedAt: number
  samples: HttpSample[]
  totalRequests: number
  status2xx: number
  status4xx: number
  status429: number
  status5xx: number
  shed503: number
  cacheHits: number
  cacheMisses: number
  lastLoopSampleAt: number
  eventLoopLagMs: number
  queuePending: number
  queueCompleted: number
  queueFailed: number
  dlqCount: number
  circuitBreakerStates: Record<string, { state: 'CLOSED' | 'OPEN' | 'HALF_OPEN'; failures: number }>
}

const MAX_LATENCY_SAMPLES = 500

const globalForMetrics = globalThis as unknown as {
  __kernelCvMetricsState?: MetricsState
}

function getState(): MetricsState {
  if (!globalForMetrics.__kernelCvMetricsState) {
    globalForMetrics.__kernelCvMetricsState = {
      startedAt: Date.now(),
      samples: [],
      totalRequests: 0,
      status2xx: 0,
      status4xx: 0,
      status429: 0,
      status5xx: 0,
      shed503: 0,
      cacheHits: 0,
      cacheMisses: 0,
      lastLoopSampleAt: Date.now(),
      eventLoopLagMs: 0,
      queuePending: 0,
      queueCompleted: 0,
      queueFailed: 0,
      dlqCount: 0,
      circuitBreakerStates: {},
    }
  }
  return globalForMetrics.__kernelCvMetricsState
}

/**
 * Sample Node.js event-loop lag on demand (avoids keeping active intervals open in CLI/test processes).
 */
export function sampleEventLoopLag(): Promise<number> {
  const state = getState()
  const start = performance.now()
  return new Promise((resolve) => {
    setTimeout(() => {
      const lag = Math.max(0, Math.round((performance.now() - start) * 100) / 100)
      state.eventLoopLagMs = lag
      state.lastLoopSampleAt = Date.now()
      resolve(lag)
    }, 0)
  })
}

export function recordHttpRequest(route: string, status: number, durationMs: number): void {
  const state = getState()
  state.totalRequests += 1
  if (status >= 200 && status < 400) state.status2xx += 1
  else if (status === 429) {
    state.status4xx += 1
    state.status429 += 1
  } else if (status >= 400 && status < 500) state.status4xx += 1
  else if (status >= 500) state.status5xx += 1

  if (status === 503) state.shed503 += 1

  state.samples.push({
    timestamp: Date.now(),
    durationMs: Math.max(0, Math.round(durationMs * 100) / 100),
    status,
    route,
  })
  if (state.samples.length > MAX_LATENCY_SAMPLES) {
    state.samples.shift()
  }
}

export function recordCacheOutcome(hit: boolean): void {
  const state = getState()
  if (hit) state.cacheHits += 1
  else state.cacheMisses += 1
}

export function updateQueueMetrics(update: {
  pending?: number
  completedDelta?: number
  failedDelta?: number
  dlqCount?: number
}): void {
  const state = getState()
  if (typeof update.pending === 'number') state.queuePending = Math.max(0, update.pending)
  if (typeof update.completedDelta === 'number') state.queueCompleted += update.completedDelta
  if (typeof update.failedDelta === 'number') state.queueFailed += update.failedDelta
  if (typeof update.dlqCount === 'number') state.dlqCount = Math.max(0, update.dlqCount)
}

export function updateCircuitBreakerMetric(
  name: string,
  breakerState: 'CLOSED' | 'OPEN' | 'HALF_OPEN',
  failures: number
): void {
  const state = getState()
  state.circuitBreakerStates[name] = { state: breakerState, failures }
}

function percentile(sorted: number[], pct: number): number {
  if (sorted.length === 0) return 0
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((pct / 100) * sorted.length) - 1))
  return Math.round(sorted[idx] * 100) / 100
}

export function getGoldenSignalsSnapshot() {
  const state = getState()
  const now = Date.now()
  const windowSamples = state.samples.filter((s) => now - s.timestamp <= 5 * 60 * 1000)
  const durations = windowSamples.map((s) => s.durationMs).sort((a, b) => a - b)

  const p50Ms = percentile(durations, 50)
  const p95Ms = percentile(durations, 95)
  const p99Ms = percentile(durations, 99)

  const recentTotal = windowSamples.length
  const recent5xx = windowSamples.filter((s) => s.status >= 500).length
  const errorRatePct = recentTotal > 0 ? Math.round((recent5xx / recentTotal) * 10000) / 100 : 0

  const memUsage = process.memoryUsage()
  const memoryUsedMb = Math.round((memUsage.rss / (1024 * 1024)) * 10) / 10
  const maxMemoryMb = Number(process.env.APP_MAX_MEMORY_MB || 1024)
  const memoryUtilizationPct = Math.min(100, Math.round((memoryUsedMb / maxMemoryMb) * 1000) / 10)

  const cacheTotal = state.cacheHits + state.cacheMisses
  const cacheHitRatioPct = cacheTotal > 0 ? Math.round((state.cacheHits / cacheTotal) * 1000) / 10 : 100

  const alerts: ThresholdEvaluation[] = [
    {
      metric: 'latency_p95_p99',
      value: `p95=${p95Ms}ms, p99=${p99Ms}ms`,
      threshold: 'WARN p95>800ms | CRIT p95>1500ms or p99>3000ms',
      severity: p95Ms > 1500 || p99Ms > 3000 ? 'CRITICAL' : p95Ms > 800 ? 'WARNING' : 'OK',
    },
    {
      metric: 'error_rate_5xx_5m',
      value: `${errorRatePct}%`,
      threshold: 'WARN >0.5% | CRIT >2%',
      severity: errorRatePct > 2 ? 'CRITICAL' : errorRatePct > 0.5 ? 'WARNING' : 'OK',
    },
    {
      metric: 'memory_utilization',
      value: `${memoryUtilizationPct}% (${memoryUsedMb}/${maxMemoryMb}MB)`,
      threshold: 'WARN >80% | CRIT >90%',
      severity: memoryUtilizationPct > 90 ? 'CRITICAL' : memoryUtilizationPct > 80 ? 'WARNING' : 'OK',
    },
    {
      metric: 'event_loop_lag',
      value: `${state.eventLoopLagMs}ms`,
      threshold: 'WARN >50ms | CRIT >100ms',
      severity: state.eventLoopLagMs > 100 ? 'CRITICAL' : state.eventLoopLagMs > 50 ? 'WARNING' : 'OK',
    },
    {
      metric: 'cache_hit_ratio',
      value: `${cacheHitRatioPct}%`,
      threshold: 'WARN <80% (after >=20 lookups)',
      severity: cacheTotal >= 20 && cacheHitRatioPct < 80 ? 'WARNING' : 'OK',
    },
  ]

  const hasCritical = alerts.some((a) => a.severity === 'CRITICAL')
  const hasWarning = alerts.some((a) => a.severity === 'WARNING')

  return {
    overallStatus: hasCritical ? 'critical' : hasWarning ? 'degraded' : 'healthy',
    uptimeSeconds: Math.round(process.uptime()),
    requests: {
      total: state.totalRequests,
      window5mCount: recentTotal,
      status2xx: state.status2xx,
      status4xx: state.status4xx,
      status429: state.status429,
      status5xx: state.status5xx,
      shed503: state.shed503,
      errorRate5mPct: errorRatePct,
    },
    latencyMs: { p50: p50Ms, p95: p95Ms, p99: p99Ms },
    runtime: {
      memoryUsedMb,
      maxMemoryMb,
      memoryUtilizationPct,
      heapUsedMb: Math.round((memUsage.heapUsed / (1024 * 1024)) * 10) / 10,
      eventLoopLagMs: state.eventLoopLagMs,
    },
    cache: {
      hits: state.cacheHits,
      misses: state.cacheMisses,
      hitRatioPct: cacheHitRatioPct,
    },
    queue: {
      pending: state.queuePending,
      completed: state.queueCompleted,
      failed: state.queueFailed,
      dlqCount: state.dlqCount,
    },
    circuitBreakers: state.circuitBreakerStates,
    alerts,
  }
}

export function formatPrometheusMetrics(): string {
  const snap = getGoldenSignalsSnapshot()
  const lines: string[] = [
    '# HELP kernelcv_http_requests_total Total HTTP requests recorded by app routes',
    '# TYPE kernelcv_http_requests_total counter',
    `kernelcv_http_requests_total{code="2xx"} ${snap.requests.status2xx}`,
    `kernelcv_http_requests_total{code="4xx"} ${snap.requests.status4xx}`,
    `kernelcv_http_requests_total{code="429"} ${snap.requests.status429}`,
    `kernelcv_http_requests_total{code="5xx"} ${snap.requests.status5xx}`,
    '# HELP kernelcv_http_request_duration_ms HTTP request latency percentiles (5m window)',
    '# TYPE kernelcv_http_request_duration_ms gauge',
    `kernelcv_http_request_duration_ms{quantile="0.50"} ${snap.latencyMs.p50}`,
    `kernelcv_http_request_duration_ms{quantile="0.95"} ${snap.latencyMs.p95}`,
    `kernelcv_http_request_duration_ms{quantile="0.99"} ${snap.latencyMs.p99}`,
    '# HELP kernelcv_memory_utilization_ratio Process RSS memory ratio against APP_MAX_MEMORY_MB',
    '# TYPE kernelcv_memory_utilization_ratio gauge',
    `kernelcv_memory_utilization_ratio ${(snap.runtime.memoryUtilizationPct / 100).toFixed(4)}`,
    '# HELP kernelcv_event_loop_lag_ms Sampled Node.js event loop lag in milliseconds',
    '# TYPE kernelcv_event_loop_lag_ms gauge',
    `kernelcv_event_loop_lag_ms ${snap.runtime.eventLoopLagMs}`,
    '# HELP kernelcv_cache_hit_ratio Cache hit ratio across L1/L2 caches',
    '# TYPE kernelcv_cache_hit_ratio gauge',
    `kernelcv_cache_hit_ratio ${(snap.cache.hitRatioPct / 100).toFixed(4)}`,
    '# HELP kernelcv_queue_pending Pending background jobs in queue',
    '# TYPE kernelcv_queue_pending gauge',
    `kernelcv_queue_pending ${snap.queue.pending}`,
    `kernelcv_queue_dlq_total ${snap.queue.dlqCount}`,
  ]

  for (const [name, info] of Object.entries(snap.circuitBreakers)) {
    const val = info.state === 'CLOSED' ? 0 : info.state === 'HALF_OPEN' ? 1 : 2
    lines.push(`kernelcv_circuit_breaker_state{dependency="${name}"} ${val}`)
  }

  return `${lines.join('\n')}\n`
}
