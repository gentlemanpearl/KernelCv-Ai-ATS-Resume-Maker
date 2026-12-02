import { NextResponse } from 'next/server'
import { getSafeServerSession } from '@/lib/auth'
import { saveResumeToDb, getUserResumes } from '@/lib/db'
import { checkRateLimit, getClientIp } from '@/lib/rate-limit'
import { resumeSyncPostSchema, safeUserIdSchema, parseAndValidate } from '@/lib/validation'
import { sanitizeResumePayload, recordSecurityEvent } from '@/lib/security-engine'

function isAuthorizedOwner(session: any, requestedUserId: string): boolean {
  if (!session?.user) return false
  const authorizedIds = [
    (session.user as any).id,
    session.user.email,
    (session.user as any).phone,
  ]
    .filter(Boolean)
    .map((v) => String(v).toLowerCase().trim())

  const reqLower = requestedUserId.toLowerCase().trim()
  return authorizedIds.some((id) => id === reqLower)
}

export async function POST(req: Request) {
  try {
    const clientIp = getClientIp(req)
    const rateCheck = checkRateLimit(`resumes:post:${clientIp}`, 30, 60)
    if (!rateCheck.allowed) {
      return NextResponse.json(
        { error: 'Rate limit exceeded. Please wait a moment.' },
        { status: 429, headers: { 'Retry-After': String(rateCheck.resetInSeconds) } }
      )
    }

    const session = await getSafeServerSession()
    if (!session?.user) {
      recordSecurityEvent('IDOR_BLOCKED', {
        ip: clientIp,
        detail: 'Unauthenticated POST /api/resumes/sync blocked',
      })
      return NextResponse.json(
        { error: 'Unauthorized: Please sign in to save resumes.' },
        { status: 401 }
      )
    }

    const parsed = await parseAndValidate(req, resumeSyncPostSchema, { maxBytes: 1_048_576 })
    if (!parsed.ok) {
      return parsed.response
    }

    const { resume, userId } = parsed.data

    // Strict IDOR Protection
    if (!isAuthorizedOwner(session, userId)) {
      recordSecurityEvent('IDOR_BLOCKED', {
        ip: clientIp,
        actor: session.user.email || undefined,
        detail: `Forbidden write attempt to userId=${userId}`,
      })
      return NextResponse.json(
        { error: 'Forbidden: You do not have permission to modify this user account.' },
        { status: 403 }
      )
    }

    // XSS & Prompt Injection Sanitization before persistence
    const { sanitizedResume, audit } = sanitizeResumePayload(resume as any)
    if (!audit.isSafe) {
      recordSecurityEvent('PROMPT_INJECTION_BLOCKED', {
        ip: clientIp,
        actor: session.user.email || undefined,
        detail: audit.threatsDetected[0],
      })
      return NextResponse.json(
        { error: 'Potentially unsafe content detected in resume payload.' },
        { status: 400 }
      )
    }

    const savedDoc = await saveResumeToDb(sanitizedResume, userId)

    return NextResponse.json({
      success: true,
      message: 'Resume saved to database successfully',
      resume: savedDoc,
    })
  } catch (err: any) {
    console.error('Save resume error:', err?.message)
    return NextResponse.json(
      { error: 'Failed to save resume' },
      { status: 500 }
    )
  }
}

export async function GET(req: Request) {
  try {
    const clientIp = getClientIp(req)
    const rateCheck = checkRateLimit(`resumes:get:${clientIp}`, 60, 60)
    if (!rateCheck.allowed) {
      return NextResponse.json(
        { error: 'Rate limit exceeded. Please wait a moment.' },
        { status: 429, headers: { 'Retry-After': String(rateCheck.resetInSeconds) } }
      )
    }

    const { searchParams } = new URL(req.url)
    const userId = searchParams.get('userId')

    if (!userId) {
      return NextResponse.json({ error: 'userId query parameter is required' }, { status: 400 })
    }

    const parsedId = safeUserIdSchema.safeParse(userId)
    if (!parsedId.success) {
      return NextResponse.json({ error: 'Invalid userId format' }, { status: 400 })
    }

    const session = await getSafeServerSession()
    if (!session?.user) {
      recordSecurityEvent('IDOR_BLOCKED', {
        ip: clientIp,
        detail: `Unauthenticated GET /api/resumes/sync blocked for ${parsedId.data}`,
      })
      return NextResponse.json(
        { error: 'Unauthorized: Please sign in to access saved resumes.' },
        { status: 401 }
      )
    }

    // Strict IDOR Protection
    if (!isAuthorizedOwner(session, parsedId.data)) {
      recordSecurityEvent('IDOR_BLOCKED', {
        ip: clientIp,
        actor: session.user.email || undefined,
        detail: `Forbidden read attempt for userId=${parsedId.data}`,
      })
      return NextResponse.json(
        { error: 'Forbidden: You are not authorized to view resumes for this user.' },
        { status: 403 }
      )
    }

    const resumes = await getUserResumes(parsedId.data)
    return NextResponse.json({ success: true, resumes })
  } catch (err: any) {
    console.error('Fetch resumes error:', err?.message)
    return NextResponse.json(
      { error: 'Failed to fetch resumes' },
      { status: 500 }
    )
  }
}
