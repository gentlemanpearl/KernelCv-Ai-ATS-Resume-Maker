import { NextResponse } from 'next/server'
import { getSafeServerSession } from '@/lib/auth'
import { saveUser, getUserByEmail, toSafeUser } from '@/lib/db'
import { sendWelcomeEmail } from '@/lib/notifications/email'
import { sendWelcomeWhatsApp } from '@/lib/notifications/whatsapp'
import { checkRateLimit, getClientIp } from '@/lib/rate-limit'
import { userSyncSchema, parseAndValidate } from '@/lib/validation'
import { recordSecurityEvent } from '@/lib/security-engine'

export async function POST(req: Request) {
  try {
    const clientIp = getClientIp(req)
    const ipLimit = checkRateLimit(`user_sync:ip:${clientIp}`, 30, 60)
    if (!ipLimit.allowed) {
      return NextResponse.json(
        { error: 'Rate limit exceeded. Please wait a moment.' },
        { status: 429, headers: { 'Retry-After': String(ipLimit.resetInSeconds) } }
      )
    }

    const session = await getSafeServerSession()

    // Strict Zod schema validation (drops any untrusted plan, role, or passwordHash fields)
    const parsed = await parseAndValidate(req, userSyncSchema)
    if (!parsed.ok) {
      return parsed.response
    }

    const { name, email, phone, image, id } = parsed.data
    const targetEmail = (email || `${(phone || '').replace(/[^\d+]/g, '')}@phone.kernelcv.local`)
      .toLowerCase()
      .trim()

    // Fixed window: 30 requests per 60 seconds per target account
    const rateLimit = checkRateLimit(`user_sync:${targetEmail}`, 30, 60)
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: 'Rate limit exceeded. Please wait a moment.' },
        { status: 429, headers: { 'Retry-After': String(rateLimit.resetInSeconds) } }
      )
    }

    const existingUser = await getUserByEmail(targetEmail)

    // Authorization check: Always require an authenticated NextAuth session matching targetEmail
    if (!session?.user?.email) {
      recordSecurityEvent('IDOR_BLOCKED', {
        ip: clientIp,
        actor: targetEmail,
        detail: 'Unauthenticated profile sync attempt blocked',
      })
      return NextResponse.json(
        { error: 'Unauthorized: Authentication required to synchronize user profile.' },
        { status: 401 }
      )
    }

    const sessionEmail = session.user.email.toLowerCase().trim()
    if (sessionEmail !== targetEmail) {
      recordSecurityEvent('IDOR_BLOCKED', {
        ip: clientIp,
        actor: sessionEmail,
        detail: `Attempted profile modification for ${targetEmail}`,
      })
      return NextResponse.json(
        { error: 'Forbidden: You cannot modify profiles of other accounts.' },
        { status: 403 }
      )
    }

    const isFirstTime = !existingUser

    const user = await saveUser({
      id: existingUser?.id || id,
      name,
      email: targetEmail,
      ...(phone !== undefined ? { phone: phone || null } : {}),
      image: image || null,
      // Security: Existing pro status is preserved inside saveUser; client can never escalate plan here
      plan: existingUser?.plan || 'free',
    })

    if (isFirstTime) {
      if (email) {
        sendWelcomeEmail({ email, name }).catch((e) =>
          console.error('Welcome email dispatch error:', e)
        )
      }
      if (phone) {
        sendWelcomeWhatsApp({ phone, name }).catch((e) =>
          console.error('Welcome WhatsApp dispatch error:', e)
        )
      }
    }

    return NextResponse.json({
      success: true,
      message: isFirstTime ? 'User registered and onboarded' : 'User profile synchronized',
      isFirstTime,
      user: toSafeUser(user),
    })
  } catch (err: any) {
    console.error('User sync error:', err?.message)
    return NextResponse.json(
      { error: 'Failed to synchronize user data' },
      { status: 500 }
    )
  }
}
