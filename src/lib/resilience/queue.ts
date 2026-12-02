/**
 * Asynchronous Background Job Queue (Non-Blocking Heavy Work)
 *
 * Offloads emails, WhatsApp receipts, PDF notifications, and batch AI tasks off HTTP threads:
 * - Production Serverless Mode: Dispatches durable HTTP callbacks via Upstash QStash when configured
 * - Bounded Worker Mode: In-process concurrent queue with exponential backoff retries & DLQ
 */

import crypto from 'crypto'
import { updateQueueMetrics } from './metrics'
import { executeWithCircuitBreaker } from './circuit-breaker'

export type JobType =
  | 'welcome_notification'
  | 'payment_receipt'
  | 'send_resume'
  | 'generate_ats_resume'

export interface QueuedJob<T = any> {
  id: string
  type: JobType
  payload: T
  attempts: number
  maxAttempts: number
  createdAt: string
  lastError?: string
}

type JobHandler = (payload: any) => Promise<unknown>

interface QueueRuntimeState {
  pending: QueuedJob[]
  activeCount: number
  handlers: Map<JobType, JobHandler>
  dlq: QueuedJob[]
}

const MAX_CONCURRENCY = 4
const MAX_DLQ_SIZE = 100

const globalForQueue = globalThis as unknown as {
  __kernelCvJobQueue?: QueueRuntimeState
}

function getQueueState(): QueueRuntimeState {
  if (!globalForQueue.__kernelCvJobQueue) {
    globalForQueue.__kernelCvJobQueue = {
      pending: [],
      activeCount: 0,
      handlers: new Map(),
      dlq: [],
    }
  }
  return globalForQueue.__kernelCvJobQueue
}

export function registerJobHandler(type: JobType, handler: JobHandler): void {
  getQueueState().handlers.set(type, handler)
}

export async function runRegisteredJob(type: JobType, payload: any): Promise<unknown> {
  const handler = getQueueState().handlers.get(type)
  if (!handler) {
    throw new Error(`No background job handler registered for type "${type}"`)
  }
  return handler(payload)
}

function getQStashConfig(): { token: string; targetUrl: string } | null {
  const token = process.env.QSTASH_TOKEN?.trim()
  const baseUrl = (process.env.NEXTAUTH_URL || '').trim().replace(/\/$/, '')
  if (!token || token.startsWith('your-') || !baseUrl || /localhost|127\.0\.0\.1/.test(baseUrl)) {
    return null
  }
  return { token, targetUrl: `${baseUrl}/api/jobs/process` }
}

function signJobToken(jobId: string, type: JobType): string {
  const secret = (
    process.env.QSTASH_CURRENT_SIGNING_KEY ||
    process.env.NEXTAUTH_SECRET ||
    'kernelcv-local-queue-secret'
  ).trim()
  return crypto
    .createHmac('sha256', secret)
    .update(`${jobId}:${type}`)
    .digest('base64url')
}

export function verifyInternalJobSignature(jobId: string, type: JobType, provided: string | null): boolean {
  if (!provided) return false
  const expected = signJobToken(jobId, type)
  if (provided.length !== expected.length) return false
  return crypto.timingSafeEqual(Buffer.from(provided), Buffer.from(expected))
}

function pumpWorkerPool(): void {
  const state = getQueueState()
  while (state.activeCount < MAX_CONCURRENCY && state.pending.length > 0) {
    const job = state.pending.shift()!
    state.activeCount += 1
    updateQueueMetrics({ pending: state.pending.length })

    void (async () => {
      try {
        job.attempts += 1
        await runRegisteredJob(job.type, job.payload)
        updateQueueMetrics({ completedDelta: 1 })
      } catch (err: any) {
        job.lastError = err?.message || 'Unknown worker failure'
        if (job.attempts < job.maxAttempts) {
          const backoffMs = 500 * Math.pow(2, job.attempts - 1)
          const timer = setTimeout(() => {
            state.pending.push(job)
            updateQueueMetrics({ pending: state.pending.length })
            pumpWorkerPool()
          }, backoffMs)
          if (typeof (timer as any).unref === 'function') {
            ;(timer as any).unref()
          }
        } else {
          state.dlq.unshift(job)
          if (state.dlq.length > MAX_DLQ_SIZE) state.dlq.pop()
          updateQueueMetrics({ failedDelta: 1, dlqCount: state.dlq.length })
          console.error(`[JOB DLQ] Exhausted retries for ${job.type} (${job.id}): ${job.lastError}`)
        }
      } finally {
        state.activeCount -= 1
        updateQueueMetrics({ pending: state.pending.length })
        if (state.pending.length > 0) pumpWorkerPool()
      }
    })()
  }
}

/**
 * Enqueue a job asynchronously (returns immediately with jobId so caller can respond 202 Accepted).
 */
export async function enqueueJob<T>(
  type: JobType,
  payload: T,
  maxAttempts: number = 3
): Promise<{ jobId: string; transport: 'qstash' | 'async-worker' }> {
  const jobId = `job_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`
  const qstash = getQStashConfig()

  if (qstash) {
    const dispatched = await executeWithCircuitBreaker(
      'qstash',
      async () => {
        const res = await fetch(`https://qstash.upstash.io/v2/publish/${encodeURIComponent(qstash.targetUrl)}`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${qstash.token}`,
            'Content-Type': 'application/json',
            'Upstash-Retries': String(maxAttempts),
            'x-kernelcv-job-sig': signJobToken(jobId, type),
          },
          body: JSON.stringify({ jobId, type, payload }),
        })
        if (!res.ok) throw new Error(`QStash publish failed (${res.status})`)
        return true
      },
      {
        timeoutMs: 2500,
        failureThreshold: 3,
        cooldownMs: 30000,
        fallback: () => false,
      }
    )

    if (dispatched) {
      return { jobId, transport: 'qstash' }
    }
  }

  const state = getQueueState()
  state.pending.push({
    id: jobId,
    type,
    payload,
    attempts: 0,
    maxAttempts,
    createdAt: new Date().toISOString(),
  })
  updateQueueMetrics({ pending: state.pending.length })
  pumpWorkerPool()

  return { jobId, transport: 'async-worker' }
}

export function getDeadLetterJobs(): QueuedJob[] {
  return [...getQueueState().dlq]
}
