/**
 * k6 Pre-Launch Load, Stress & Spike Test Suite for KernelCV
 *
 * Run against staging / production-matched environment:
 *   k6 run scripts/load-test-k6.js
 *   k6 run -e BASE_URL=https://staging.yourdomain.com -e PROFILE=spike scripts/load-test-k6.js
 */

import http from 'k6/http'
import { check, sleep } from 'k6'

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000'
const PROFILE = (__ENV.PROFILE || 'all').toLowerCase()

const scenarios = {
  baseline: {
    executor: 'constant-vus',
    vus: 10,
    duration: '1m',
  },
  stress: {
    executor: 'ramping-vus',
    startVUs: 5,
    stages: [
      { duration: '1m', target: 30 },
      { duration: '2m', target: 80 },
      { duration: '1m', target: 150 },
      { duration: '1m', target: 0 },
    ],
  },
  spike: {
    executor: 'ramping-vus',
    startVUs: 5,
    stages: [
      { duration: '15s', target: 5 },
      { duration: '20s', target: 200 }, // 40x surge burst
      { duration: '45s', target: 200 },
      { duration: '20s', target: 5 },
    ],
  },
}

export const options = {
  scenarios: PROFILE === 'all' ? scenarios : { [PROFILE]: scenarios[PROFILE] || scenarios.baseline },
  thresholds: {
    http_req_duration: ['p(95)<800', 'p(99)<2000'],
    http_req_failed: ['rate<0.005'],
  },
}

export default function () {
  const roll = Math.random()

  if (roll < 0.7) {
    // 70% Public cached pages & status checks
    const routes = ['/', '/templates', '/about', '/premium', '/api/health', '/api/ai/status']
    const path = routes[Math.floor(Math.random() * routes.length)]
    const res = http.get(`${BASE_URL}${path}`, { tags: { tier: 'public_read' } })
    check(res, { 'public read ok (200/503)': (r) => r.status === 200 || r.status === 503 })
  } else if (roll < 0.9) {
    // 20% Interactive fallback / auth validation endpoints
    const res = http.post(
      `${BASE_URL}/api/chat`,
      JSON.stringify({ messages: [{ role: 'user', content: 'How does ATS scoring work?' }] }),
      {
        headers: { 'Content-Type': 'application/json' },
        tags: { tier: 'interactive_api' },
      }
    )
    check(res, { 'chat responded cleanly (200 or 429)': (r) => r.status === 200 || r.status === 429 })
  } else {
    // 10% Write / payment checkout-intent path
    const res = http.get(`${BASE_URL}/api/payment/confirm`, { tags: { tier: 'checkout_intent' } })
    check(res, { 'payment intent ok (200 or 429)': (r) => r.status === 200 || r.status === 429 })
  }

  sleep(0.5)
}
