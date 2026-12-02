import { NextResponse } from 'next/server'
import { timingSafeCompare } from '@/lib/password-security'
import {
  formatPrometheusMetrics,
  getGoldenSignalsSnapshot,
  sampleEventLoopLag,
} from '@/lib/resilience/metrics'

export async function GET(req: Request) {
  const configuredToken = process.env.METRICS_AUTH_TOKEN?.trim()
  if (configuredToken && !configuredToken.startsWith('your-')) {
    const authHeader = req.headers.get('authorization') || ''
    const providedToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : ''
    if (!providedToken || !timingSafeCompare(providedToken, configuredToken)) {
      return NextResponse.json({ error: 'Unauthorized metrics access' }, { status: 401 })
    }
  } else if (process.env.NODE_ENV === 'production') {
    return NextResponse.json(
      { error: 'METRICS_AUTH_TOKEN must be configured to access /api/metrics in production.' },
      { status: 403 }
    )
  }

  await sampleEventLoopLag()
  const { searchParams } = new URL(req.url)

  if (searchParams.get('format') === 'prometheus') {
    return new NextResponse(formatPrometheusMetrics(), {
      status: 200,
      headers: {
        'Content-Type': 'text/plain; version=0.0.4; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    })
  }

  return NextResponse.json(getGoldenSignalsSnapshot(), {
    status: 200,
    headers: { 'Cache-Control': 'no-store' },
  })
}
