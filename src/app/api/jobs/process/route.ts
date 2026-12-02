import { NextResponse } from 'next/server'
import { ensureBackgroundJobHandlersRegistered } from '@/lib/resilience/jobs'
import { JobType, runRegisteredJob, verifyInternalJobSignature } from '@/lib/resilience/queue'
import { recordHttpRequest } from '@/lib/resilience/metrics'

export async function POST(req: Request) {
  const startedAt = performance.now()
  try {
    ensureBackgroundJobHandlersRegistered()

    const body = await req.json().catch(() => null)
    const jobId = typeof body?.jobId === 'string' ? body.jobId : ''
    const type = typeof body?.type === 'string' ? (body.type as JobType) : null

    if (!jobId || !type) {
      recordHttpRequest('/api/jobs/process', 400, performance.now() - startedAt)
      return NextResponse.json({ error: 'Invalid job payload' }, { status: 400 })
    }

    const sig = req.headers.get('x-kernelcv-job-sig')
    if (!verifyInternalJobSignature(jobId, type, sig)) {
      recordHttpRequest('/api/jobs/process', 401, performance.now() - startedAt)
      return NextResponse.json({ error: 'Unauthorized job signature' }, { status: 401 })
    }

    const result = await runRegisteredJob(type, body.payload)
    recordHttpRequest('/api/jobs/process', 200, performance.now() - startedAt)
    return NextResponse.json({ success: true, jobId, type, result })
  } catch (err: any) {
    recordHttpRequest('/api/jobs/process', 500, performance.now() - startedAt)
    return NextResponse.json({ error: err?.message || 'Job execution failed' }, { status: 500 })
  }
}
