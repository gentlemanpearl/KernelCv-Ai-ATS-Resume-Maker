import { NextResponse } from 'next/server'
import { saveOtp, formatPhoneNumber } from '@/lib/otp-store'
import { checkDistributedRateLimit, getClientIp } from '@/lib/rate-limit'
import { otpSendSchema, parseAndValidate } from '@/lib/validation'
import { recordSecurityEvent } from '@/lib/security-engine'
import { executeWithCircuitBreaker } from '@/lib/resilience/circuit-breaker'
import { recordHttpRequest } from '@/lib/resilience/metrics'
import crypto from 'crypto'

export async function POST(req: Request) {
  const startedAt = performance.now()
  try {
    const clientIp = getClientIp(req)

    // Strict server-side validation
    const parsed = await parseAndValidate(req, otpSendSchema)
    if (!parsed.ok) {
      recordHttpRequest('/api/auth/otp/send', parsed.response.status, performance.now() - startedAt)
      return parsed.response
    }

    const formattedPhone = formatPhoneNumber(parsed.data.phone)

    // Rate Limit 1: Max 1 request every 25 seconds per phone number (distributed when Redis configured)
    const phoneLimit = await checkDistributedRateLimit(`otp:phone:${formattedPhone}`, 1, 25)
    if (!phoneLimit.allowed) {
      recordSecurityEvent('OTP_RATE_LIMITED', { ip: clientIp, actor: formattedPhone })
      recordHttpRequest('/api/auth/otp/send', 429, performance.now() - startedAt)
      return NextResponse.json(
        {
          error: `Please wait ${phoneLimit.resetInSeconds} seconds before requesting a new code.`,
          retryAfter: phoneLimit.resetInSeconds,
        },
        {
          status: 429,
          headers: { 'Retry-After': String(phoneLimit.resetInSeconds) },
        }
      )
    }

    // Rate Limit 2: Max 6 OTP requests per 10 minutes per IP (anti-flooding)
    const ipLimit = await checkDistributedRateLimit(`otp:ip:${clientIp}`, 6, 600)
    if (!ipLimit.allowed) {
      recordSecurityEvent('OTP_RATE_LIMITED', { ip: clientIp, actor: formattedPhone })
      recordHttpRequest('/api/auth/otp/send', 429, performance.now() - startedAt)
      return NextResponse.json(
        {
          error: `Too many requests from your network. Please wait ${ipLimit.resetInSeconds} seconds.`,
          retryAfter: ipLimit.resetInSeconds,
        },
        {
          status: 429,
          headers: { 'Retry-After': String(ipLimit.resetInSeconds) },
        }
      )
    }

    // Cryptographically secure 6-digit numeric OTP using crypto.randomInt
    const generatedOtp = crypto.randomInt(100000, 1000000).toString()

    // Store in shared OTP store with 5-minute expiration
    saveOtp(formattedPhone, generatedOtp, 5)

    // 1. Production SMS Gateway (Twilio / MSG91)
    const twilioSid = process.env.TWILIO_ACCOUNT_SID?.replace(/["']/g, '').trim()
    const twilioToken = process.env.TWILIO_AUTH_TOKEN?.replace(/["']/g, '').trim()
    const twilioFrom = process.env.TWILIO_PHONE_NUMBER?.replace(/["']/g, '').trim()
    const hasTwilioCreds =
      Boolean(twilioSid && twilioToken && twilioFrom) &&
      !twilioSid?.startsWith('your-') &&
      !twilioToken?.startsWith('your-')

    if (hasTwilioCreds && twilioSid && twilioToken && twilioFrom) {
      try {
        const url = `https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`
        const auth = Buffer.from(`${twilioSid}:${twilioToken}`).toString('base64')
        const body = new URLSearchParams({
          From: twilioFrom,
          To: formattedPhone,
          Body: `Your KernelCV verification code is ${generatedOtp}. Valid for 5 minutes. Do not share this code.`,
        })

        const res = await executeWithCircuitBreaker(
          'twilio',
          () =>
            fetch(url, {
              method: 'POST',
              headers: {
                Authorization: `Basic ${auth}`,
                'Content-Type': 'application/x-www-form-urlencoded',
              },
              body: body.toString(),
              signal: AbortSignal.timeout(5000),
            }),
          { timeoutMs: 5500, failureThreshold: 4, cooldownMs: 30000 }
        )

        if (!res.ok) {
          const resData = await res.json().catch(() => ({}))
          console.warn('Twilio SMS delivery error:', resData?.code || res.status)
          if (process.env.NODE_ENV === 'production') {
            return NextResponse.json(
              {
                error:
                  'Failed to send verification SMS. Please check your phone number or sign in with Email / Google / GitHub.',
              },
              { status: 502 }
            )
          }
        } else {
          return NextResponse.json({
            success: true,
            message: 'OTP sent to your phone via SMS',
            phone: formattedPhone,
          })
        }
      } catch (smsError: any) {
        console.error('Twilio SMS delivery error:', smsError?.message)
        if (process.env.NODE_ENV === 'production') {
          return NextResponse.json(
            {
              error:
                'SMS service is temporarily unreachable. Please try again or use Email / Google / GitHub sign-in.',
            },
            { status: 502 }
          )
        }
      }
    }

    // 2. Development / Testing Fallback (Never log or succeed silently without SMS gateway in production)
    if (process.env.NODE_ENV === 'production') {
      return NextResponse.json(
        {
          error:
            'Phone OTP SMS service is not configured yet. Please sign in with Email or Google/GitHub.',
        },
        { status: 503 }
      )
    }

    console.log(`\n========================================`)
    console.log(`[SMS OTP AUTH - DEV MODE]`)
    console.log(`Target Phone: ***${formattedPhone.slice(-4)}`)
    console.log(`Secret OTP: ${generatedOtp}`)
    console.log(`Expires in: 5 minutes`)
    console.log(`========================================\n`)

    recordHttpRequest('/api/auth/otp/send', 200, performance.now() - startedAt)
    return NextResponse.json({
      success: true,
      message: 'OTP sent successfully to your phone via SMS',
      phone: formattedPhone,
    })
  } catch (err: any) {
    console.error('OTP Send error:', err?.message)
    recordHttpRequest('/api/auth/otp/send', 500, performance.now() - startedAt)
    return NextResponse.json(
      { error: 'Failed to send OTP' },
      { status: 500 }
    )
  }
}
