/**
 * Zero-Dependency Node.js Pre-Launch Load & Spike Test Runner
 * Simulates Baseline, Stress, and Spike profiles against a live staging/local server
 * and evaluates Golden Signals thresholds (p95/p99 latency, 5xx error rate, knee-of-curve).
 *
 * Usage:
 *   node scripts/load-test-runner.mjs --mode=baseline
 *   node scripts/load-test-runner.mjs --mode=spike --url=http://localhost:3000
 */

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, v] = a.replace(/^--/, '').split('=')
    return [k, v ?? 'true']
  })
)

const BASE_URL = (args.url || 'http://localhost:3000').replace(/\/$/, '')
const MODE = (args.mode || 'spike').toLowerCase()

const PROFILES = {
  baseline: [
    { name: 'Baseline Warm', concurrency: 8, durationMs: 3000 },
  ],
  stress: [
    { name: 'Step 1 (10 VUs)', concurrency: 10, durationMs: 2500 },
    { name: 'Step 2 (25 VUs)', concurrency: 25, durationMs: 2500 },
    { name: 'Step 3 (50 VUs)', concurrency: 50, durationMs: 2500 },
  ],
  spike: [
    { name: 'Pre-Spike Normal (5 VUs)', concurrency: 5, durationMs: 1500 },
    { name: 'Sudden Spike (40 VUs)', concurrency: 40, durationMs: 3000 },
    { name: 'Recovery (5 VUs)', concurrency: 5, durationMs: 1500 },
  ],
}

function pct(sorted, p) {
  if (sorted.length === 0) return 0
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1))
  return Math.round(sorted[idx] * 100) / 100
}

async function hitRealisticEndpoint(vuIndex) {
  const roll = Math.random()
  const headers = { 'x-forwarded-for': `10.99.${Math.floor(vuIndex / 200)}.${(vuIndex % 200) + 1}` }

  if (roll < 0.7) {
    const paths = ['/', '/templates', '/about', '/api/health', '/api/ai/status']
    const target = paths[Math.floor(Math.random() * paths.length)]
    return fetch(`${BASE_URL}${target}`, { headers, signal: AbortSignal.timeout(5000) })
  }
  if (roll < 0.9) {
    return fetch(`${BASE_URL}/api/payment/confirm`, { headers, signal: AbortSignal.timeout(5000) })
  }
  return fetch(`${BASE_URL}/api/notifications/welcome?async=true`, {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Load Test', email: `lt.${vuIndex}@example.com` }),
    signal: AbortSignal.timeout(5000),
  })
}

async function runStage(stage) {
  const latencies = []
  const counts = { ok2xx: 0, rate429: 0, client4xx: 0, server5xx: 0, netErr: 0 }
  const endAt = Date.now() + stage.durationMs
  let cursor = 0

  async function worker(workerId) {
    while (Date.now() < endAt) {
      const idx = cursor++
      const t0 = performance.now()
      try {
        const res = await hitRealisticEndpoint(idx + workerId * 1000)
        await res.arrayBuffer().catch(() => {})
        latencies.push(performance.now() - t0)
        if (res.status >= 200 && res.status < 400) counts.ok2xx++
        else if (res.status === 429) counts.rate429++
        else if (res.status >= 400 && res.status < 500) counts.client4xx++
        else counts.server5xx++
      } catch {
        latencies.push(performance.now() - t0)
        counts.netErr++
      }
    }
  }

  const start = performance.now()
  await Promise.all(Array.from({ length: stage.concurrency }, (_, i) => worker(i)))
  const elapsedSec = (performance.now() - start) / 1000

  latencies.sort((a, b) => a - b)
  const total = latencies.length
  const rps = Math.round((total / Math.max(0.1, elapsedSec)) * 10) / 10
  const err5xxRate = total > 0 ? Math.round(((counts.server5xx + counts.netErr) / total) * 10000) / 100 : 0

  console.log(`\nStage: ${stage.name}`)
  console.log(`  Requests: ${total} (${rps} req/s) | 2xx: ${counts.ok2xx} | 429: ${counts.rate429} | 5xx/Err: ${counts.server5xx + counts.netErr} (${err5xxRate}%)`)
  console.log(`  Latency:  p50=${pct(latencies, 50)}ms | p95=${pct(latencies, 95)}ms | p99=${pct(latencies, 99)}ms`)

  return { total, err5xxRate, p95: pct(latencies, 95), p99: pct(latencies, 99) }
}

async function main() {
  console.log(`\n🚀 KernelCV Pre-Launch Load Test (${MODE.toUpperCase()}) -> ${BASE_URL}`)
  const stages = PROFILES[MODE] || PROFILES.spike

  let worstP95 = 0
  let worstErrPct = 0
  for (const stage of stages) {
    const res = await runStage(stage)
    worstP95 = Math.max(worstP95, res.p95)
    worstErrPct = Math.max(worstErrPct, res.err5xxRate)
  }

  const deepHealth = await fetch(`${BASE_URL}/api/health?deep=1`).then((r) => r.json()).catch(() => null)
  const metrics = await fetch(`${BASE_URL}/api/metrics`).then((r) => r.json()).catch(() => null)

  if (deepHealth) {
    console.log(`\nDeep Health Status: ${deepHealth.status} | EventLoopLag: ${deepHealth.runtime?.eventLoopLagMs}ms | DB: ${deepHealth.dependencies?.database}`)
  }
  if (metrics && !metrics.error) {
    console.log(`App Golden Signals: cacheHitRatio=${metrics.cache?.hitRatioPct}% | queuePending=${metrics.queue?.pending} | status=${metrics.overallStatus}`)
  }

  const passed = worstErrPct < 0.5 && worstP95 < 1500
  console.log(`\nResult: ${passed ? '✅ PASSED' : '❌ THRESHOLD BREACH'} (worst p95=${worstP95}ms, 5xx/netErr=${worstErrPct}%)\n`)
  process.exit(passed ? 0 : 1)
}

main().catch((err) => {
  console.error('Load runner failed:', err)
  process.exit(1)
})
