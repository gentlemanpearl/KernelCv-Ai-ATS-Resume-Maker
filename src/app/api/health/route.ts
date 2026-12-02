import { NextResponse } from 'next/server'
import { getSupabaseReadClient, isSupabaseConfigured, isReadReplicaConfigured } from '@/lib/supabase'
import { isDistributedCacheConfigured } from '@/lib/resilience/cache'
import { getAllCircuitBreakerSnapshots, withTimeout } from '@/lib/resilience/circuit-breaker'
import { getGoldenSignalsSnapshot, sampleEventLoopLag } from '@/lib/resilience/metrics'

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const isDeep = searchParams.get('deep') === '1' || searchParams.get('deep') === 'true'

    if (!isDeep) {
      return NextResponse.json(
        {
          status: 'healthy',
          timestamp: new Date().toISOString(),
          uptime: process.uptime(),
          environment: process.env.NODE_ENV,
          version: process.env.npm_package_version || '1.0.0',
          port: process.env.PORT || 3000,
        },
        {
          status: 200,
          headers: { 'Cache-Control': 'no-store' },
        }
      )
    }

    const loopLagMs = await sampleEventLoopLag()
    let dbStatus: 'healthy' | 'degraded' | 'local-fallback' = 'local-fallback'

    if (isSupabaseConfigured()) {
      const sb = getSupabaseReadClient()
      if (sb) {
        try {
          await withTimeout(
            Promise.resolve(sb.from('User').select('id', { head: true, count: 'exact' }).limit(1)),
            2000,
            'health:supabase'
          )
          dbStatus = 'healthy'
        } catch {
          dbStatus = 'degraded'
        }
      }
    }

    const signals = getGoldenSignalsSnapshot()
    const isReady = dbStatus !== 'degraded' && signals.overallStatus !== 'critical'

    return NextResponse.json(
      {
        status: isReady ? 'healthy' : 'degraded',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        dependencies: {
          database: dbStatus,
          readReplicaActive: isReadReplicaConfigured(),
          distributedRedisActive: isDistributedCacheConfigured(),
          circuitBreakers: getAllCircuitBreakerSnapshots(),
        },
        runtime: {
          ...signals.runtime,
          eventLoopLagMs: loopLagMs,
        },
        alerts: signals.alerts,
      },
      {
        status: isReady ? 200 : 503,
        headers: { 'Cache-Control': 'no-store' },
      }
    )
  } catch {
    return NextResponse.json(
      {
        status: 'unhealthy',
        error: 'Health check failed',
        timestamp: new Date().toISOString(),
      },
      { status: 503 }
    )
  }
}

export async function HEAD() {
  return new Response(null, { status: 200 })
}
