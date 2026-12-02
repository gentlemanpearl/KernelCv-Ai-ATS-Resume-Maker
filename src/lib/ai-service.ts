import { geminiClient } from './gemini'
import { openaiClient } from './openai'
import { ollamaClient } from './ollama'
import { executeWithCircuitBreaker } from './resilience/circuit-breaker'

export type AIProvider = 'gemini' | 'openai' | 'ollama'

export interface ProviderStatus {
  available: boolean
  provider: AIProvider
  error?: string
}

const AI_BREAKER_TIMEOUT_MS = Number(process.env.AI_REQUEST_TIMEOUT_MS || 15000)

function buildFallbackSummary(personalInfo: any, experiences: any[], existingSummary?: string): string {
  if (existingSummary && existingSummary.trim()) {
    return existingSummary.trim()
  }
  const latest = Array.isArray(experiences) && experiences.length > 0 ? experiences[0] : null
  const role = latest?.position || personalInfo?.title || 'Software Professional'
  const companyPart = latest?.company ? ` with proven impact at ${latest.company}` : ''
  return `Results-driven ${role}${companyPart}, experienced in delivering scalable, maintainable solutions and cross-functional collaboration.`
}

function buildFallbackBullets(
  bulletPoint: string,
  context: string,
  bulletStyle: 'dash' | 'dot' | 'arrow' | 'number' = 'dot'
): string {
  const prefix =
    bulletStyle === 'dash' ? '— ' : bulletStyle === 'arrow' ? '→ ' : bulletStyle === 'number' ? '1. ' : '• '
  const clean = bulletPoint.trim().replace(/^[•\-→\d.\s]+/, '')
  const roleSuffix = context ? ` (${context.trim()})` : ''
  return `${prefix}Engineered and delivered ${clean}${roleSuffix}, improving execution reliability and measurable team output.`
}

function buildFallbackTailor(resume: any, jobDescription: string) {
  const resumeText = JSON.stringify(resume || {}).toLowerCase()
  const tokens = Array.from(
    new Set(
      (jobDescription.match(/[A-Za-z][A-Za-z0-9+#.-]{2,}/g) || [])
        .map((w) => w.trim())
        .filter((w) => w.length >= 3)
    )
  ).slice(0, 12)

  const missingKeywords = tokens.filter((t) => !resumeText.includes(t.toLowerCase())).slice(0, 6)
  return {
    missingKeywords: missingKeywords.length > 0 ? missingKeywords : ['System Design', 'Scalability'],
    summarySuggestions: 'Highlight your most relevant domain keywords and quantifiable metrics near the top.',
    experienceRecommendations: 'Lead bullets with strong action verbs and include % or latency/revenue impact.',
    skillEmphasis: tokens.slice(0, 5),
    atsScore: '76',
    improvementAreas: ['Keyword alignment', 'Quantified achievements'],
    industryKeywords: tokens.slice(0, 6),
    degraded: true,
  }
}

export class AIService {
  private provider: AIProvider

  constructor() {
    this.provider = this.resolveDefaultProvider()
  }

  private resolveDefaultProvider(): AIProvider {
    const configured = (process.env.AI_PROVIDER || '').toLowerCase() as AIProvider
    if (configured === 'gemini' || configured === 'openai' || configured === 'ollama') {
      return configured
    }

    if (process.env.GEMINI_API_KEY) {
      return 'gemini'
    }

    if (process.env.OPENAI_API_KEY) {
      return 'openai'
    }

    return 'gemini'
  }

  getProvider(): AIProvider {
    return this.provider
  }

  setProvider(provider: AIProvider) {
    this.provider = provider
  }

  private async runWithFailover<T>(
    runners: Record<AIProvider, () => Promise<T>>,
    gracefulFallback?: () => T
  ): Promise<T> {
    const primary = this.getProvider()
    const ordered: AIProvider[] = [primary]
    if (primary !== 'gemini' && geminiClient.isConfigured) ordered.push('gemini')
    if (primary !== 'openai' && openaiClient.isConfigured) ordered.push('openai')

    let lastError: unknown
    for (const provider of ordered) {
      try {
        return await executeWithCircuitBreaker(provider, runners[provider], {
          timeoutMs: AI_BREAKER_TIMEOUT_MS,
          failureThreshold: 3,
          cooldownMs: 30000,
        })
      } catch (err) {
        lastError = err
        console.warn(`[AIService] Provider ${provider} unavailable or tripped circuit:`, (err as any)?.message)
      }
    }

    if (gracefulFallback) {
      return gracefulFallback()
    }
    throw lastError
  }

  async generateSummary(personalInfo: any, experiences: any[], existingSummary?: string): Promise<string> {
    return this.runWithFailover(
      {
        gemini: () => geminiClient.generateSummary(personalInfo, experiences, existingSummary),
        openai: () => openaiClient.generateSummary(personalInfo, experiences, existingSummary),
        ollama: () => ollamaClient.generateSummary(personalInfo, experiences, existingSummary),
      },
      () => buildFallbackSummary(personalInfo, experiences, existingSummary)
    )
  }

  async improveBulletPoint(
    bulletPoint: string,
    context: string,
    bulletStyle: 'dash' | 'dot' | 'arrow' | 'number' = 'dot'
  ): Promise<string> {
    return this.runWithFailover(
      {
        gemini: () => geminiClient.improveBulletPoint(bulletPoint, context, bulletStyle),
        openai: () => openaiClient.improveBulletPoint(bulletPoint, context, bulletStyle),
        ollama: () => ollamaClient.improveBulletPoint(bulletPoint, context, bulletStyle),
      },
      () => buildFallbackBullets(bulletPoint, context, bulletStyle)
    )
  }

  async tailorResume(resume: any, jobDescription: string): Promise<any> {
    return this.runWithFailover(
      {
        gemini: () => geminiClient.tailorResume(resume, jobDescription),
        openai: () => openaiClient.tailorResume(resume, jobDescription),
        ollama: () => ollamaClient.tailorResume(resume, jobDescription),
      },
      () => buildFallbackTailor(resume, jobDescription)
    )
  }

  async generateATSResume(userData: any, jobDescription?: string): Promise<any> {
    return this.runWithFailover({
      gemini: () => geminiClient.generateATSResume(userData, jobDescription),
      openai: () => openaiClient.generateATSResume(userData, jobDescription),
      ollama: () => ollamaClient.generateATSResume(userData, jobDescription),
    })
  }
}

export const aiService = new AIService()
