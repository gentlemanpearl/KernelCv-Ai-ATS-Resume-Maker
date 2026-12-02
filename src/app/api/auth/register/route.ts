import { NextResponse } from 'next/server'
import { registerPayloadSchema, parseAndValidate } from '@/lib/validation'
import { hashAndEncryptPassword } from '@/lib/password-security'
import { getUserByEmail, saveUser, toSafeUser } from '@/lib/db'
import { checkDistributedRateLimit, getClientIp } from '@/lib/rate-limit'
import { recordSecurityEvent } from '@/lib/security-engine'
import { recordHttpRequest } from '@/lib/resilience/metrics'
import { sendWelcomeEmail } from '@/lib/notifications/email'
import { sendWelcomeWhatsApp } from '@/lib/notifications/whatsapp'

export async function POST(req: Request) {
  const startedAt = performance.now()
  try {
    const clientIp = getClientIp(req)

    // Strict registration rate limit: 5 registrations per 15 minutes per IP (distributed Redis when configured)
    const ipLimit = await checkDistributedRateLimit(`api:register:ip:${clientIp}`, 5, 900)
    if (!ipLimit.allowed) {
      recordSecurityEvent('LOGIN_RATE_LIMITED', { ip: clientIp, detail: 'POST /api/auth/register' })
      recordHttpRequest('/api/auth/register', 429, performance.now() - startedAt)
      return NextResponse.json(
        { error: `Too many registration attempts. Please try again in ${ipLimit.resetInSeconds}s.` },
        {
          status: 429,
          headers: { 'Retry-After': String(ipLimit.resetInSeconds) },
        }
      )
    }

    // Strict server-side Zod schema validation
    const parsed = await parseAndValidate(req, registerPayloadSchema)
    if (!parsed.ok) {
      return parsed.response
    }

    const { name, email, password, phone } = parsed.data
    const existing = await getUserByEmail(email)

    // Block re-registration for ANY existing account (prevents OAuth pre-account takeover)
    if (existing) {
      return NextResponse.json(
        { error: 'An account with this email already exists. Please sign in instead.' },
        { status: 409 }
      )
    }

    // 3-layer password protection: HMAC pepper + bcrypt(12) + AES-256-GCM at rest
    const encryptedPassword = await hashAndEncryptPassword(password)

    const user = await saveUser({
      id: `usr_${email.replace(/[^a-z0-9]/g, '_')}`,
      name,
      email,
      phone: phone || null,
      image: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(name)}`,
      passwordHash: encryptedPassword,
      plan: 'free',
    })

    recordSecurityEvent('REGISTER_SUCCESS', { ip: clientIp, actor: email })

    // Non-blocking welcome alerts
    sendWelcomeEmail({ email, name }).catch((e) => console.error('Welcome email error:', e))
    if (phone) {
      sendWelcomeWhatsApp({ phone, name }).catch((e) => console.error('Welcome WhatsApp error:', e))
    }

    recordHttpRequest('/api/auth/register', 201, performance.now() - startedAt)
    return NextResponse.json(
      {
        success: true,
        message: 'Account created securely.',
        user: toSafeUser(user),
      },
      { status: 201 }
    )
  } catch (err: any) {
    console.error('Registration endpoint error:', err)
    recordHttpRequest('/api/auth/register', 500, performance.now() - startedAt)
    return NextResponse.json(
      { error: 'Failed to create account. Please try again.' },
      { status: 500 }
    )
  }
}
