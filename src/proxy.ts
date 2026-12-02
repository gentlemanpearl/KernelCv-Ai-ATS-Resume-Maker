import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import {
  isReadOnlyMode,
  isWaitingRoomEnabled,
  shouldShedNonCriticalAi,
  WAITING_ROOM_COOKIE,
  hasValidWaitingRoomToken,
} from '@/lib/resilience/load-shedding'

const PUBLIC_CACHEABLE_PATHS = new Set([
  '/',
  '/templates',
  '/about',
  '/contact',
  '/premium',
  '/terms',
  '/privacy',
  '/waiting-room',
])

const SCANNER_USER_AGENT_PATTERN = /(sqlmap|nikto|nessus|masscan|acunetix|havij|zgrab|nmap)/i

/**
 * Edge Security & High-Load Protection Proxy Boundary (Ring 1 — Next.js 16 Proxy Convention)
 * - Blocks path traversal probes & abusive scanner bots on expensive APIs
 * - Guards API payload sizes
 * - Supports graceful degradation: read-only mode, AI load shedding, and virtual waiting room
 * - Sets CDN Cache-Control (s-maxage / stale-while-revalidate / stale-if-error) & strict private API caching
 * - Enforces hardened security headers (CSP, HSTS, X-Frame-Options, nosniff)
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  let decodedPath = pathname
  try {
    decodedPath = decodeURIComponent(pathname)
    // Decode one extra pass in case of double-encoding (%252e%252e)
    if (decodedPath.includes('%')) {
      decodedPath = decodeURIComponent(decodedPath)
    }
  } catch {
    return NextResponse.json({ error: 'Malformed URL encoding' }, { status: 400 })
  }

  // 1. Block path traversal (raw, single/double encoded, backslash) and sensitive config probes
  if (
    pathname.includes('..') ||
    decodedPath.includes('..') ||
    decodedPath.includes('\\') ||
    /%2e%2e|%252e/i.test(request.url) ||
    pathname.includes('\0') ||
    decodedPath.includes('\0') ||
    /^\/(\.env|\.git|\.data|supabase_schema\.sql)/i.test(decodedPath)
  ) {
    return NextResponse.json({ error: 'Access denied' }, { status: 403 })
  }

  // 2. Reject abusive scanner bots on compute-heavy endpoints before route execution
  if (pathname.startsWith('/api/ai/') || pathname === '/api/chat' || pathname.startsWith('/api/auth/otp/')) {
    const userAgent = request.headers.get('user-agent') || ''
    if (SCANNER_USER_AGENT_PATTERN.test(userAgent)) {
      return NextResponse.json({ error: 'Automated scanner traffic blocked' }, { status: 403 })
    }
  }

  // 3. Reject abusive Content-Length payloads on API endpoints before route handlers run
  if (pathname.startsWith('/api/')) {
    const contentLength = Number(request.headers.get('content-length') || '0')
    const maxBytes = pathname.startsWith('/api/notifications/send-resume')
      ? 9 * 1024 * 1024
      : 2 * 1024 * 1024

    if (Number.isFinite(contentLength) && contentLength > maxBytes) {
      return NextResponse.json(
        { error: 'Request payload exceeds server security limit' },
        { status: 413 }
      )
    }
  }

  // 4. Graceful Degradation: Emergency Read-Only Mode & Non-Critical AI Load Shedding
  if (isReadOnlyMode() && request.method !== 'GET' && request.method !== 'HEAD') {
    if (pathname === '/api/resumes/sync' || pathname.startsWith('/api/notifications/')) {
      return NextResponse.json(
        { error: 'System is temporarily in read-only high-traffic mode. Please retry shortly.' },
        { status: 503, headers: { 'Retry-After': '30' } }
      )
    }
  }

  if (shouldShedNonCriticalAi() && (pathname === '/api/ai/generate-resume' || pathname === '/api/ai/tailor')) {
    return NextResponse.json(
      { error: 'High traffic protection active. Non-critical AI generation is paused momentarily.' },
      { status: 503, headers: { 'Retry-After': '20' } }
    )
  }

  // 5. Optional Virtual Waiting Room Gate during extreme flash launches (WAITING_ROOM_ENABLED=true)
  if (
    isWaitingRoomEnabled() &&
    request.method === 'GET' &&
    !pathname.startsWith('/api/') &&
    !pathname.startsWith('/auth/') &&
    pathname !== '/waiting-room'
  ) {
    const wrCookie = request.cookies.get(WAITING_ROOM_COOKIE)?.value
    if (!hasValidWaitingRoomToken(wrCookie)) {
      const wrUrl = new URL('/waiting-room', request.url)
      wrUrl.searchParams.set('next', pathname)
      return NextResponse.redirect(wrUrl, { status: 307 })
    }
  }

  const response = NextResponse.next()

  // 6. Edge / Browser Cache-Control Policy
  if (PUBLIC_CACHEABLE_PATHS.has(pathname)) {
    response.headers.set(
      'Cache-Control',
      'public, max-age=0, s-maxage=300, stale-while-revalidate=3600, stale-if-error=86400'
    )
  } else if (
    pathname.startsWith('/api/auth/') ||
    pathname.startsWith('/api/user/') ||
    pathname.startsWith('/api/resumes/') ||
    pathname.startsWith('/api/payment/') ||
    pathname.startsWith('/api/metrics') ||
    pathname.startsWith('/builder') ||
    pathname.startsWith('/profile') ||
    pathname.startsWith('/admin')
  ) {
    response.headers.set('Cache-Control', 'private, no-store, no-cache, must-revalidate')
  }

  // 7. Apply Hardened Enterprise Security Headers across every route
  response.headers.set('X-Frame-Options', 'DENY')
  response.headers.set('X-Content-Type-Options', 'nosniff')
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  response.headers.set('X-XSS-Protection', '1; mode=block')
  response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), browsing-topics=()')
  response.headers.set('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload')
  response.headers.set(
    'Content-Security-Policy',
    [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com https://www.google-analytics.com https://checkout.razorpay.com http://localhost:7000 https://*.youpi.local",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdnjs.cloudflare.com",
      "font-src 'self' data: https://fonts.gstatic.com https://cdnjs.cloudflare.com",
      "img-src 'self' data: blob: https: http://localhost:7000",
      "frame-src 'self' https://www.googletagmanager.com http://localhost:7000 https://checkout.razorpay.com",
      "connect-src 'self' https://www.google-analytics.com https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com https://stats.g.doubleclick.net https://*.supabase.co https://generativelanguage.googleapis.com https://api.twilio.com https://api.resend.com https://lumberjack.razorpay.com http://localhost:6100 http://localhost:7000",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self' https://accounts.google.com https://github.com",
    ].join('; ')
  )

  return response
}

export const config = {
  matcher: [
    /*
     * Match all request paths except Next.js internal static/image optimization files
     */
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
}
