/**
 * ATS Lexer, AST (Abstract Syntax Tree) Parser & Compiler Diagnostic Linter
 * Models formal compiler theory:
 * Lexer -> AST Parser -> Semantic Analysis / Type Checking -> Compiler Diagnostics
 */

import { Resume } from '@/types'

export type AtsTokenType =
  | 'ACTION_VERB'
  | 'WEAK_VERB'
  | 'METRIC_PERCENT'
  | 'METRIC_CURRENCY'
  | 'METRIC_NUMBER'
  | 'TECH_SKILL'
  | 'BUZZWORD'
  | 'WORD'

export interface AtsToken {
  type: AtsTokenType
  value: string
  start: number
  end: number
}

export interface AtsDiagnostic {
  code: string // e.g. W204, E102, W301, W405
  severity: 'error' | 'warning' | 'info'
  section: 'header' | 'summary' | 'experience' | 'skills' | 'education'
  nodeId?: string
  message: string
  remedy: string
  tokenValue?: string
}

export interface AtsBulletAstNode {
  id: string
  rawText: string
  tokens: AtsToken[]
  hasActionVerb: boolean
  hasMetric: boolean
  actionVerb?: string
  metrics: string[]
  skillsDetected: string[]
}

export interface AtsExperienceAstNode {
  id: string
  title: string
  company: string
  startDate: string
  endDate: string
  isCurrent: boolean
  bullets: AtsBulletAstNode[]
}

export interface AtsResumeAst {
  version: '2026.1'
  engine: 'KernelCV Compiler v1'
  nodes: {
    identity: {
      name: string
      email: string
      phone: string
      location?: string
    }
    summary?: {
      rawText: string
      tokensCount: number
    }
    experiences: AtsExperienceAstNode[]
    skills: {
      totalCount: number
      tokens: string[]
    }
    education: {
      degrees: string[]
      institutions: string[]
    }
  }
}

// Lexical Dictionaries
const STRONG_ACTION_VERBS = new Set([
  'accelerated', 'achieved', 'architected', 'automated', 'built', 'championed',
  'collaborated', 'delivered', 'deployed', 'designed', 'developed', 'directed',
  'engineered', 'enhanced', 'established', 'executed', 'expanded', 'formulated',
  'generated', 'headed', 'implemented', 'improved', 'increased', 'initiated',
  'innovated', 'integrated', 'launched', 'led', 'managed', 'maximized',
  'mentored', 'modernized', 'negotiated', 'optimized', 'orchestrated',
  'overhauled', 'pioneered', 'produced', 'reduced', 'refactored', 'resolved',
  'restructured', 'scaled', 'simplified', 'spearheaded', 'streamlined',
  'supervised', 'trained', 'transformed', 'upgraded'
])

const WEAK_VERB_PATTERNS = [
  /^(responsible for)/i,
  /^(worked on)/i,
  /^(helped with)/i,
  /^(assisted in)/i,
  /^(participated in)/i,
  /^(handled)/i,
  /^(duties included)/i,
]

const BUZZWORDS = new Set([
  'hardworking', 'team-player', 'team player', 'go-getter', 'detail-oriented',
  'results-driven', 'synergy', 'dynamic', 'passionate', 'rockstar', 'guru',
  'ninja', 'self-starter', 'motivated'
])

const TECH_SKILL_KEYWORDS = new Set([
  'react', 'next.js', 'typescript', 'javascript', 'python', 'sql', 'node.js',
  'aws', 'docker', 'kubernetes', 'graphql', 'rest', 'tailwind', 'git', 'ci/cd',
  'mongodb', 'postgresql', 'redis', 'c++', 'java', 'golang', 'html5', 'css3',
  'microservices', 'linux', 'azure', 'gcp', 'terraform', 'spark', 'pandas'
])

/**
 * 1. LEXER: Tokenizes raw bullet point or text block
 */
export function tokenizeText(text: string): AtsToken[] {
  const tokens: AtsToken[] = []
  if (!text) return tokens

  // Regex patterns
  const currencyRegex = /([\$₹€£]\s?\d+(?:\.\d+)?\s?[kKmMbB]?|\d+(?:\.\d+)?\s?[kKmMbB]?\s?[\$₹€£])/g
  const percentRegex = /(\d+(?:\.\d+)?%|\d+(?:\.\d+)?x)/g
  const numberRegex = /(?:\b\d{1,3}(?:,\d{3})+(?:\+)?\b|\b\d+(?:\+)?\s?(?:users|operations|engineers|enterprises|clients|projects|features|ms|sec)\b)/gi

  // Words pass
  const wordRegex = /[a-zA-Z0-9\.\+#\-]+/g
  let match: RegExpExecArray | null

  while ((match = wordRegex.exec(text)) !== null) {
    const rawWord = match[0]
    const cleanWord = rawWord.toLowerCase().replace(/^[,\.\(]+|[,\.\)]+$/g, '')
    const start = match.index
    const end = start + rawWord.length

    if (currencyRegex.test(rawWord)) {
      tokens.push({ type: 'METRIC_CURRENCY', value: rawWord, start, end })
    } else if (percentRegex.test(rawWord)) {
      tokens.push({ type: 'METRIC_PERCENT', value: rawWord, start, end })
    } else if (numberRegex.test(rawWord)) {
      tokens.push({ type: 'METRIC_NUMBER', value: rawWord, start, end })
    } else if (STRONG_ACTION_VERBS.has(cleanWord)) {
      tokens.push({ type: 'ACTION_VERB', value: rawWord, start, end })
    } else if (TECH_SKILL_KEYWORDS.has(cleanWord)) {
      tokens.push({ type: 'TECH_SKILL', value: rawWord, start, end })
    } else if (BUZZWORDS.has(cleanWord)) {
      tokens.push({ type: 'BUZZWORD', value: rawWord, start, end })
    } else {
      tokens.push({ type: 'WORD', value: rawWord, start, end })
    }
  }

  return tokens
}

/**
 * 2. AST PARSER: Compiles a clean typed AST representation of the resume
 */
export function compileResumeAst(resume: Resume): AtsResumeAst {
  const experiences: AtsExperienceAstNode[] = (resume.experiences || []).map((exp, expIdx) => {
    const isCurrent = exp.isCurrent || /present|current/i.test(exp.endDate || '')
    const rawBullets: string[] =
      (exp as any).bulletPoints ||
      (exp.description ? exp.description.split(/\n+/).map((s: string) => s.trim()).filter(Boolean) : [])

    const expId = exp.id || `exp-${expIdx}`

    const bullets: AtsBulletAstNode[] = rawBullets.map((bullet, idx) => {
      const tokens = tokenizeText(bullet)
      const actionVerb = tokens.find((t) => t.type === 'ACTION_VERB')?.value
      const metrics = tokens
        .filter((t) => t.type === 'METRIC_PERCENT' || t.type === 'METRIC_CURRENCY' || t.type === 'METRIC_NUMBER')
        .map((t) => t.value)
      const skillsDetected = tokens
        .filter((t) => t.type === 'TECH_SKILL')
        .map((t) => t.value)

      return {
        id: `${expId}-bullet-${idx}`,
        rawText: bullet,
        tokens,
        hasActionVerb: Boolean(actionVerb),
        hasMetric: metrics.length > 0,
        actionVerb,
        metrics,
        skillsDetected,
      }
    })

    return {
      id: expId,
      title: exp.position || (exp as any).title || '',
      company: exp.company || '',
      startDate: exp.startDate || '',
      endDate: exp.endDate || '',
      isCurrent,
      bullets,
    }
  })

  // Harvest skills
  const skillsDetectedSet = new Set<string>()
  if (resume.selectedSkills) {
    Object.values(resume.selectedSkills).forEach((group) => {
      Object.values(group).forEach((cat) => {
        cat.predefined?.forEach((s) => skillsDetectedSet.add(s))
        cat.custom?.forEach((s) => skillsDetectedSet.add(s))
      })
    })
  }
  resume.skills?.forEach((s) => skillsDetectedSet.add(s.name))

  return {
    version: '2026.1',
    engine: 'KernelCV Compiler v1',
    nodes: {
      identity: {
        name: `${resume.personalInfo?.firstName || ''} ${resume.personalInfo?.lastName || ''}`.trim(),
        email: resume.personalInfo?.email || '',
        phone: resume.personalInfo?.phone || '',
        location: resume.personalInfo?.location,
      },
      summary: resume.personalInfo?.summary
        ? {
            rawText: resume.personalInfo.summary,
            tokensCount: tokenizeText(resume.personalInfo.summary).length,
          }
        : undefined,
      experiences,
      skills: {
        totalCount: skillsDetectedSet.size,
        tokens: Array.from(skillsDetectedSet),
      },
      education: {
        degrees: (resume.education || []).map((e) => e.degree).filter(Boolean),
        institutions: (resume.education || []).map((e) => e.institution || (e as any).school).filter(Boolean),
      },
    },
  }
}

/**
 * 3. COMPILER DIAGNOSTIC LINTER: Analyzes the AST and outputs static warnings/errors
 */
export function runCompilerDiagnostics(resume: Resume): AtsDiagnostic[] {
  const diagnostics: AtsDiagnostic[] = []
  const ast = compileResumeAst(resume)

  // A. Contact Check
  if (!ast.nodes.identity.name) {
    diagnostics.push({
      code: 'E101',
      severity: 'error',
      section: 'header',
      message: 'Missing candidate name in root header AST node.',
      remedy: 'Provide first and last name so the ATS parser can index candidate identity.',
    })
  }

  if (!ast.nodes.identity.email) {
    diagnostics.push({
      code: 'E102',
      severity: 'error',
      section: 'header',
      message: 'Missing email contact address.',
      remedy: 'Add a valid professional email address.',
    })
  }

  // B. Summary Check
  if (!ast.nodes.summary || ast.nodes.summary.rawText.length < 40) {
    diagnostics.push({
      code: 'W103',
      severity: 'warning',
      section: 'summary',
      message: 'Professional summary node is omitted or under-length.',
      remedy: 'Add a 2-3 sentence overview highlighting your core domain focus and career velocity.',
    })
  }

  // C. Experience AST Nodes Check
  if (ast.nodes.experiences.length === 0) {
    diagnostics.push({
      code: 'E201',
      severity: 'error',
      section: 'experience',
      message: 'Zero work experience nodes compiled.',
      remedy: 'Add at least one professional work experience or internship entry.',
    })
  } else {
    ast.nodes.experiences.forEach((exp) => {
      if (exp.bullets.length === 0) {
        diagnostics.push({
          code: 'W202',
          severity: 'warning',
          section: 'experience',
          nodeId: exp.id,
          message: `Position "${exp.title}" at "${exp.company}" has no accomplishment bullets.`,
          remedy: 'Add 2-4 quantified achievement bullet points.',
        })
      }

      exp.bullets.forEach((bullet) => {
        // Check for weak verbs
        const isWeak = WEAK_VERB_PATTERNS.some((p) => p.test(bullet.rawText))
        if (isWeak) {
          diagnostics.push({
            code: 'W405',
            severity: 'warning',
            section: 'experience',
            nodeId: bullet.id,
            message: `Passive opening detected in bullet: "${bullet.rawText.slice(0, 30)}..."`,
            remedy: 'Replace passive phrases like "Responsible for" with high-impact action verbs (e.g. "Architected", "Engineered", "Orchestrated").',
          })
        }

        // Check for missing metrics
        if (!bullet.hasMetric) {
          diagnostics.push({
            code: 'W204',
            severity: 'warning',
            section: 'experience',
            nodeId: bullet.id,
            message: `Dead bullet point: Missing measurable business impact metric.`,
            remedy: 'Include specific numbers, percentage improvements, latency drops, or dollar values (e.g., "by 35%", "$4.2M").',
          })
        }

        // Check for buzzwords
        const buzzwordToken = bullet.tokens.find((t) => t.type === 'BUZZWORD')
        if (buzzwordToken) {
          diagnostics.push({
            code: 'W301',
            severity: 'info',
            section: 'experience',
            nodeId: bullet.id,
            tokenValue: buzzwordToken.value,
            message: `Subjective buzzword token "${buzzwordToken.value}" detected.`,
            remedy: 'Substitute unquantified adjectives with concrete technological deliverables.',
          })
        }
      })
    })
  }

  // D. Skills Check
  if (ast.nodes.skills.totalCount < 6) {
    diagnostics.push({
      code: 'W305',
      severity: 'warning',
      section: 'skills',
      message: `Low skill token density (${ast.nodes.skills.totalCount} tokens). Minimum target: 8+ competencies.`,
      remedy: 'Index your core frameworks, libraries, cloud tools, and database proficiencies.',
    })
  }

  return diagnostics
}
