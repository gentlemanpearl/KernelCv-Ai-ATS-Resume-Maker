import { NextResponse } from 'next/server'
import { verifyOtpCode, formatPhoneNumber, issueVerifiedToken } from '@/lib/otp-store'
import { checkRateLimit, checkLoginLockout, recordFailedLoginAttempt, resetLoginAttempts, getClientIp } from '@/lib/rate-limit'
import { otpVerifySchema, parseAndValidate } from '@/lib/validation'
import { recordSecurityEvent } from '@/lib/security-engine'

export async function POST(req: Request) {
  try {
    const clientIp = getClientIp(req)

    // IP brute-force protection on OTP verification
    const ipLimit = checkRateLimit(`otp:verify:ip:${clientIp}`, 12, 300)
    if (!ipLimit.allowed) {
      recordSecurityEvent('OTP_RATE_LIMITED', { ip: clientIp, detail: 'POST /api/auth/otp/verify' })
      return NextResponse.json(
        { error: `Too many verification attempts. Please wait ${ipLimit.resetInSeconds}s.` },
        {
          status: 429,
          headers: { 'Retry-After': String(ipLimit.resetInSeconds) },
        }
      )
    }

    // Strict server-side validation
    const parsed = await parseAndValidate(req, otpVerifySchema)
    if (!parsed.ok) {
      return parsed.response
    }

    const formattedPhone = formatPhoneNumber(parsed.data.phone)
    const lockKey = `phone:${formattedPhone}`

    const lockout = checkLoginLockout(lockKey)
    if (lockout.locked) {
      recordSecurityEvent('LOGIN_ACCOUNT_LOCKED', { ip: clientIp, actor: formattedPhone })
      return NextResponse.json(
        { error: lockout.error },
        {
          status: 429,
          headers: { 'Retry-After': String(lockout.retryAfterSeconds) },
        }
      )
    }

    const verification = verifyOtpCode(formattedPhone, parsed.data.otp)

    if (!verification.success) {
      const failStatus = recordFailedLoginAttempt(lockKey)
      recordSecurityEvent('OTP_FAILED', { ip: clientIp, actor: formattedPhone })
      return NextResponse.json(
        {
          error: failStatus.locked
            ? failStatus.error
            : verification.error || 'Invalid or expired OTP code.',
        },
        { status: failStatus.locked ? 429 : 401 }
      )
    }

    resetLoginAttempts(lockKey)
    recordSecurityEvent('LOGIN_SUCCESS', { ip: clientIp, actor: formattedPhone, detail: 'otp-verify' })

    // Issue cryptographically random short-lived proof token
    const verifiedToken = issueVerifiedToken(formattedPhone)

    const cleanDigits = formattedPhone.replace(/\D/g, '')
    const lastFour = cleanDigits.slice(-4)
    const displayName = parsed.data.name || `User ${lastFour}`
    const userEmail = `${formattedPhone}@phone.kernelcv.local`

    return NextResponse.json({
      success: true,
      message: 'OTP verified successfully',
      verifiedToken,
      user: {
        id: `phone_${cleanDigits}`,
        name: displayName,
        email: userEmail,
        phone: formattedPhone,
        plan: 'free',
      },
    })
  } catch (err: any) {
    console.error('OTP Verify error:', err?.message)
    return NextResponse.json(
      { error: 'Failed to verify OTP' },
      { status: 500 }
    )
  }
}
