import crypto from 'crypto'
import { NextResponse } from 'next/server'
import { GeminiClient } from '@/lib/gemini'
import { checkDistributedRateLimit, getClientIp } from '@/lib/rate-limit'
import { chatPayloadSchema, parseAndValidate } from '@/lib/validation'
import { detectPromptInjection, recordSecurityEvent } from '@/lib/security-engine'
import { executeWithCircuitBreaker } from '@/lib/resilience/circuit-breaker'
import { getOrSetWithSWR } from '@/lib/resilience/cache'
import { shouldShedNonCriticalAi } from '@/lib/resilience/load-shedding'
import { recordHttpRequest } from '@/lib/resilience/metrics'

const KERNELCV_SYSTEM_PROMPT = `
You are the official AI Support & Guidance Assistant for KernelCV (Core ATS Resume Engine).
Your goal is to help job seekers, software engineers, and professionals understand how KernelCV works, guide them through features, and answer questions clearly, politely, and authoritatively.

Here is your complete knowledge base about KernelCV:

1. CORE PHILOSOPHY & ATS OPTIMIZATION:
- KernelCV is specifically engineered to beat Applicant Tracking Systems (ATS) used by Fortune 500 companies (Workday, Taleo, Greenhouse, Lever, iCIMS).
- Strictly SINGLE-COLUMN layouts: Multi-column tables, visual charts, icons, and floating text boxes break ATS parsers and cause 75% of candidate rejections before a recruiter ever sees them. KernelCV eliminates this problem.

2. 10 ATS-OPTIMIZED TEMPLATES:
- 3 Free Templates: Default V1, Classic Standard, Modern Clean.
- 7 Pro Templates (Unlocked with ₹9 Lifetime Pro):
  1. Ivy League Elite: Conservative, prestigious single-column format favored by top universities & finance.
  2. Tech Minimalist: Optimized for Software Engineers, SREs, and DevOps.
  3. Corporate Leader: Tailored for VP, Director, and managerial positions.
  4. Nordic Clean: Ultra-readable typography hierarchy with clean section rules.
  5. Compact Metrics: Maximizes data density for candidates with heavy quantifiable achievements.
  6. Academic Chronological: Traditional research, publication, and teaching focus.
  7. Executive Split: Bold header with strict linear single-column body flow.

3. CS & OS REAL-TIME ENGINES:
- ATS Lexer & AST Compiler Diagnostics: Static code analysis evaluating candidate resumes as an Abstract Syntax Tree (AST). Detects missing contact info, unquantified bullets, and dead phrases in O(1) time.
- A4 Frame Page Allocator: Enforces physical A4 boundaries (269mm printable height limit) and calculates exact page usage. Features an "Auto-Compact" defragmenter that vertically compresses spacing to keep resumes strictly on 1 page.
- LRU Caching: Sub-millisecond keyword and template rendering with LRU cache eviction.

4. COLOR PSYCHOLOGY & TYPOGRAPHY:
- Recruiter perception themes: Trustworthy Blue (Tech/Corporate), Formal Slate & Grey (Executive/Finance), Harmonious Green (Healthcare/Science), Creative Purple (Design/Product), Energetic Crimson (Sales/Marketing), Confident Orange (Startups/Media), Traditional Brown (Legal/Consulting), Modern Teal (Engineering/Ops).
- Fonts: Inter, Roboto, Merriweather, Times New Roman, Georgia, Plus Jakarta Sans, Outfit, Monospace.

5. PRICING & PRO MEMBERSHIP:
- Price point: Strictly ₹9 INR for Lifetime Access (One-time payment, 98% discount, zero recurring subscription fees).
- Unlocks: All 7 Pro ATS templates, custom font picker, color psychology palettes, drag-and-drop canvas reordering, blind ATS photo toggle, and unlimited DOCX/PDF exports.

6. EXPORTS & MULTI-CHANNEL BILLING:
- Instant exports: Vector PDF, editable Microsoft Word (.docx), and raw JSON AST backup.
- Billing notifications: Once upgraded, the user immediately receives an official Tax Invoice PDF via Email and a WhatsApp receipt confirmation via Twilio.

7. HOW TO USE KERNELCV:
- Step-by-Step Builder: Step 1 Personal Info -> Step 2 Experience -> Step 3 Education -> Step 4 Skills -> Step 5 Projects -> Step 6 Review & Export.
- Visual Studio: Click "Switch to Visual Studio" or visit "/builder?mode=studio" for real-time live canvas editing.
- Dark Mode: Toggle light/dark theme anytime from the sun/moon icon in the top navbar or studio toolbar.

Tone: Professional, supportive, concise, and enthusiastic. Use bullet points for readability. If user asks how to upgrade, mention the ₹9 one-time Pro access.
`

function generateFallbackResponse(userMessage: string): string {
  const msg = userMessage.toLowerCase()

  if (msg.includes('ats') || msg.includes('score') || msg.includes('parse')) {
    return `### 🎯 How KernelCV's ATS Engine Works

KernelCV evaluates your resume against standard Fortune 500 ATS software (Workday, Greenhouse, Lever):

1. **Strict Single-Column Flow:** Multi-column layouts often scramble text in ATS parsers. Our single-column hierarchy guarantees 99%+ parsing accuracy.
2. **AST Compiler Diagnostics:** Our real-time static linter scans for action verbs, quantified metrics (%, $), and valid contact headers in **O(1)** time.
3. **A4 Budget Allocator:** Ensures your content fits cleanly on 1 physical A4 page without awkward overflow onto a second page.

👉 *Check your score live by clicking "ATS Score" in the Builder or Visual Studio!*`
  }

  if (msg.includes('pro') || msg.includes('price') || msg.includes('cost') || msg.includes('pricing') || msg.includes('9')) {
    return `### 👑 KernelCV Pro Plan (Strictly ₹9 Lifetime Access)

KernelCV Pro is currently available as a **Special Promotion at 98% OFF**:

- **Price:** Strictly **₹9 INR** (One-Time Payment · Lifetime Access)
- **Zero Recurring Fees:** Pay once, keep forever.
- **What's Unlocked:**
  - All **7 Premium Single-Column ATS Templates** (Ivy League, Tech Minimalist, Corporate Leader, etc.)
  - **Color Psychology Engine** (Industry recruiter palettes)
  - **Custom Typography** (Inter, Roboto, Merriweather, Monospace)
  - **Unlimited Word (.docx) & Vector PDF Exports**
  - **Official Tax Invoice by Email & WhatsApp Receipt**

👉 *Click the "👑 Pro (₹9)" button in the top navbar to unlock your account instantly!*`
  }

  if (msg.includes('template') || msg.includes('ivy') || msg.includes('tech')) {
    return `### 📄 KernelCV ATS Templates (10 Formats)

KernelCV includes 10 professionally formatted templates designed for high recruiter callback rates:

- **Free Templates:** Default V1, Classic Standard, Modern Clean.
- **Pro Templates (₹9):**
  - **Ivy League Elite:** Prestigious single-column standard for finance, law, & consulting.
  - **Tech Minimalist:** Clean monospace & sans hierarchy for Software Engineers & SREs.
  - **Corporate Leader:** Executive styling for managers & team leads.
  - **Nordic Clean & Compact Metrics:** High information density with crisp lines.

👉 *Explore the full gallery at **/templates** or open the Templates tab in Visual Studio!*`
  }

  if (msg.includes('export') || msg.includes('word') || msg.includes('pdf') || msg.includes('download')) {
    return `### 📥 Exporting Your Resume

KernelCV provides 3 flexible export formats:

1. **Vector PDF:** High-resolution printable PDF formatted to standard A4 dimensions.
2. **Microsoft Word (.docx):** Fully editable single-column document ready for recruiters who ask for editable doc format.
3. **JSON AST Backup:** Export your structured resume data to easily restore or migrate later.

👉 *Click the **Export** button in the top navbar or Visual Studio toolbar to download in any format!*`
  }

  if (msg.includes('dark') || msg.includes('theme') || msg.includes('color')) {
    return `### 🌙 Dark Mode & Color Psychology

- **Dark Mode Theme:** Click the **Sun / Moon** icon in the top navbar or Visual Studio toolbar to switch between Light and Dark mode anytime.
- **Color Psychology:** In Visual Studio > Styles, choose from 8 recruiter perception palettes (e.g. *Trustworthy Blue* for Tech, *Formal Slate* for Executive roles, *Harmonious Green* for Science).`
  }

  return `### 👋 Welcome to KernelCV Support!

I can help you with anything related to KernelCV:

- **ATS Optimization:** Why single-column resumes pass Fortune 500 screening.
- **10 Templates:** Ivy League, Tech Minimalist, Corporate Leader, and more.
- **KernelCV Pro (₹9):** Lifetime unlock for all templates, colors, and AST linter.
- **Exports:** How to download in Vector PDF, Word (.docx), or JSON.
- **Visual Studio:** Live interactive canvas editing with A4 page budgeting.

*Feel free to ask any specific question!* 🚀`
}

export async function POST(req: Request) {
  const startedAt = performance.now()
  try {
    const clientIp = getClientIp(req)
    const rateCheck = await checkDistributedRateLimit(`chat:${clientIp}`, 25, 60)
    if (!rateCheck.allowed) {
      recordHttpRequest('/api/chat', 429, performance.now() - startedAt)
      return NextResponse.json(
        { error: 'Rate limit exceeded. Please wait a moment before sending another message.' },
        { status: 429, headers: { 'Retry-After': String(rateCheck.resetInSeconds) } }
      )
    }

    const parsed = await parseAndValidate(req, chatPayloadSchema)
    if (!parsed.ok) {
      recordHttpRequest('/api/chat', parsed.response.status, performance.now() - startedAt)
      return parsed.response
    }

    const { messages } = parsed.data
    const lastUserMessage = messages[messages.length - 1]?.content || ''

    // Prompt Injection Guard
    if (detectPromptInjection(lastUserMessage).isSuspicious) {
      recordSecurityEvent('PROMPT_INJECTION_BLOCKED', { ip: clientIp, detail: 'POST /api/chat' })
      recordHttpRequest('/api/chat', 200, performance.now() - startedAt)
      return NextResponse.json(
        {
          success: true,
          reply: '🛡️ Your message contains system-override phrasing that was blocked for security. Please ask a normal question about KernelCV features!',
          provider: 'security-guard',
        },
        { status: 200 }
      )
    }

    // Load-shed live LLM calls to fast heuristic responder under extreme load
    const gemini = new GeminiClient()
    if (gemini.isConfigured && !shouldShedNonCriticalAi()) {
      try {
        const conversationHistory = messages
          .slice(-6)
          .map((m: any) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`)
          .join('\n\n')

        const fullPrompt = `${KERNELCV_SYSTEM_PROMPT}\n\n=== RECENT CONVERSATION ===\n${conversationHistory}\n\nAssistant:`
        const cacheKey = `chat:${crypto.createHash('sha256').update(conversationHistory).digest('hex').slice(0, 20)}`

        const { data: reply } = await getOrSetWithSWR(
          cacheKey,
          () =>
            executeWithCircuitBreaker('gemini', () => gemini.generate(fullPrompt), {
              timeoutMs: 12000,
              failureThreshold: 3,
              cooldownMs: 30000,
            }),
          { ttlSeconds: 300, staleSeconds: 900 }
        )

        if (reply && reply.trim().length > 0) {
          recordHttpRequest('/api/chat', 200, performance.now() - startedAt)
          return NextResponse.json({
            success: true,
            reply: reply.trim(),
            provider: 'gemini',
          })
        }
      } catch (geminiError: any) {
        console.warn('[Gemini Chatbot API fallback to heuristic responder]:', geminiError?.message)
      }
    }

    // Fallback: Instant Heuristic Knowledge Engine
    const fallbackReply = generateFallbackResponse(lastUserMessage)
    recordHttpRequest('/api/chat', 200, performance.now() - startedAt)
    return NextResponse.json({
      success: true,
      reply: fallbackReply,
      provider: 'knowledge-engine',
    })
  } catch (error: any) {
    console.error('Chatbot API Route Error:', error)
    recordHttpRequest('/api/chat', 500, performance.now() - startedAt)
    return NextResponse.json(
      { error: 'An error occurred while processing your message.', details: error.message },
      { status: 500 }
    )
  }
}
