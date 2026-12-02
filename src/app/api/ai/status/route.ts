import { NextResponse } from 'next/server'
import { aiService } from '@/lib/ai-service'
import { getOrSetWithSWR } from '@/lib/resilience/cache'
import { recordHttpRequest } from '@/lib/resilience/metrics'
import { getAllCircuitBreakerSnapshots } from '@/lib/resilience/circuit-breaker'

export async function GET() {
  const startedAt = performance.now()
  try {
    const { data, cached } = await getOrSetWithSWR(
      'ai:status',
      async () => {
        const services = {
          gemini: false,
          openai: false,
          ollama: false,
        }

        const hasGeminiKey = Boolean(process.env.GEMINI_API_KEY?.trim())
        if (hasGeminiKey) services.gemini = true

        const hasOpenAIKey = Boolean(process.env.OPENAI_API_KEY?.trim())
        if (hasOpenAIKey) services.openai = true

        // Skip blocking localhost Ollama probe when running on Vercel cloud serverless
        if (!process.env.VERCEL && (process.env.AI_PROVIDER === 'ollama' || process.env.OLLAMA_BASE_URL)) {
          try {
            const ollamaUrl = process.env.OLLAMA_BASE_URL || 'http://localhost:11434'
            const ollamaResponse = await fetch(`${ollamaUrl}/api/tags`, {
              method: 'GET',
              headers: { 'Content-Type': 'application/json' },
              signal: AbortSignal.timeout(1500),
            })
            services.ollama = ollamaResponse.ok
          } catch {
            services.ollama = false
          }
        }

        const primaryProvider = aiService.getProvider()
        const isAvailable = services.gemini || services.openai || services.ollama

        return {
          status: isAvailable ? 'available' : 'unavailable',
          services,
          primaryProvider,
          hasGeminiKey,
          hasOpenAIKey,
          geminiModel: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
        }
      },
      { ttlSeconds: 60, staleSeconds: 300 }
    )

    const statusCode = data.status === 'available' ? 200 : 503
    recordHttpRequest('/api/ai/status', statusCode, performance.now() - startedAt)

    return NextResponse.json(
      {
        ...data,
        cached,
        circuitBreakers: getAllCircuitBreakerSnapshots(),
      },
      {
        status: statusCode,
        headers: {
          'Cache-Control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=300, stale-if-error=3600',
        },
      }
    )
  } catch {
    recordHttpRequest('/api/ai/status', 503, performance.now() - startedAt)
    return NextResponse.json({ status: 'unavailable' }, { status: 503 })
  }
}
