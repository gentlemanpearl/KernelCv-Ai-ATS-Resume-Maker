import { NextAuthOptions, getServerSession, Session } from "next-auth"
import GoogleProvider from "next-auth/providers/google"
import GitHubProvider from "next-auth/providers/github"
import CredentialsProvider from "next-auth/providers/credentials"
import { verifyOtpCode, consumeVerifiedToken, formatPhoneNumber } from "./otp-store"
import { saveUser, getUserByEmail } from "./db"
import { sendWelcomeEmail } from "./notifications/email"
import { sendWelcomeWhatsApp } from "./notifications/whatsapp"
import {
  hashAndEncryptPassword,
  verifyEncryptedPassword,
  needsPasswordRehash,
} from "./password-security"
import {
  registerPayloadSchema,
  loginPayloadSchema,
  safePhoneSchema,
} from "./validation"
import {
  checkRateLimit,
  checkLoginLockout,
  recordFailedLoginAttempt,
  resetLoginAttempts,
  getClientIp,
} from "./rate-limit"
import { recordSecurityEvent } from "./security-engine"

const DUMMY_BCRYPT_HASH = "$2b$12$C6UzMDM.H6dfI/f/IKxGhuX.rN1Q9i1L5W.jM7oQ8R0S1T2U3V4W."

export const authOptions: NextAuthOptions = {
  providers: [
    // 1. Credentials Provider (Hardened Email/Password & Phone+OTP)
    CredentialsProvider({
      id: "credentials",
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
        phone: { label: "Phone", type: "text" },
        otp: { label: "OTP", type: "text" },
        verifiedToken: { label: "Verified Token", type: "text" },
        name: { label: "Name", type: "text" },
        provider: { label: "Provider", type: "text" },
        action: { label: "Action", type: "text" },
      },
      async authorize(credentials, req) {
        if (!credentials) return null

        const clientIp = getClientIp(req as any)
        const authType = credentials.provider || "email"

        // Global IP rate limit across all credential login/register attempts (15 / 5 min)
        const ipRateLimit = checkRateLimit(`auth:ip:${clientIp}`, 15, 300)
        if (!ipRateLimit.allowed) {
          recordSecurityEvent("LOGIN_RATE_LIMITED", {
            ip: clientIp,
            actor: credentials.email || credentials.phone,
            detail: `IP flood threshold exceeded (${ipRateLimit.resetInSeconds}s cooldown)`,
          })
          throw new Error(
            `Too many authentication attempts from your network. Please wait ${ipRateLimit.resetInSeconds} seconds.`
          )
        }

        // A. Phone + OTP Authentication
        if (authType === "phone") {
          const parsedPhoneResult = safePhoneSchema.safeParse(credentials.phone || "")
          if (!parsedPhoneResult.success) {
            throw new Error(parsedPhoneResult.error.issues[0]?.message || "Valid phone number is required")
          }
          const cleanPhone = formatPhoneNumber(parsedPhoneResult.data)
          const phoneLockKey = `phone:${cleanPhone}`

          const lockStatus = checkLoginLockout(phoneLockKey)
          if (lockStatus.locked) {
            recordSecurityEvent("LOGIN_ACCOUNT_LOCKED", { ip: clientIp, actor: cleanPhone })
            throw new Error(lockStatus.error)
          }

          const otp = credentials.otp?.trim()
          const verifiedToken = credentials.verifiedToken?.trim()

          let isVerified = false
          if (verifiedToken && consumeVerifiedToken(cleanPhone, verifiedToken)) {
            isVerified = true
          } else if (otp) {
            if (!/^\d{6}$/.test(otp)) {
              recordFailedLoginAttempt(phoneLockKey)
              throw new Error("OTP code must be 6 numeric digits.")
            }
            const verification = verifyOtpCode(cleanPhone, otp)
            if (verification.success) {
              isVerified = true
            } else {
              const failStatus = recordFailedLoginAttempt(phoneLockKey)
              recordSecurityEvent("OTP_FAILED", { ip: clientIp, actor: cleanPhone })
              throw new Error(failStatus.locked ? failStatus.error : verification.error || "Incorrect OTP code.")
            }
          }

          if (!isVerified) {
            recordFailedLoginAttempt(phoneLockKey)
            recordSecurityEvent("OTP_FAILED", { ip: clientIp, actor: cleanPhone })
            throw new Error("Incorrect or unverified OTP code. Access denied.")
          }

          resetLoginAttempts(phoneLockKey)
          recordSecurityEvent("LOGIN_SUCCESS", { ip: clientIp, actor: cleanPhone, detail: "phone-otp" })

          const lastFour = cleanPhone.replace(/\D/g, "").slice(-4)
          const phoneEmail = `${cleanPhone}@phone.kernelcv.local`
          const existingPhoneUser = await getUserByEmail(phoneEmail)
          const resolvedName = existingPhoneUser?.name || credentials.name?.trim() || `User ${lastFour}`
          const resolvedImage =
            existingPhoneUser?.image || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(cleanPhone)}`

          // Persist new Phone OTP users immediately so sessions and DB stay synchronized
          const savedPhoneUser = existingPhoneUser
            ? existingPhoneUser
            : await saveUser({
                id: `phone_${cleanPhone.replace(/\D/g, "")}`,
                name: resolvedName,
                email: phoneEmail,
                phone: cleanPhone,
                image: resolvedImage,
                plan: "free",
              })

          if (!existingPhoneUser) {
            sendWelcomeWhatsApp({ phone: cleanPhone, name: resolvedName }).catch((err) =>
              console.error("Welcome WhatsApp dispatch error:", err)
            )
          }

          return {
            id: savedPhoneUser.id,
            name: savedPhoneUser.name,
            email: savedPhoneUser.email,
            phone: savedPhoneUser.phone || cleanPhone,
            image: savedPhoneUser.image || resolvedImage,
            provider: "phone",
            plan: savedPhoneUser.plan || "free",
          }
        }

        // Reject unsupported credential provider spoofing (must be email or phone)
        if (authType !== "email") {
          recordSecurityEvent("LOGIN_FAILED", {
            ip: clientIp,
            detail: `Unsupported credential provider attempt: ${authType}`,
          })
          throw new Error("Unsupported authentication method.")
        }

        const action = credentials.action

        // B. REGISTRATION FLOW: Server-side Zod validation + Rate Limit + AES-256-GCM Encrypted Bcrypt
        if (action === "register") {
          const registerIpLimit = checkRateLimit(`auth:register:ip:${clientIp}`, 5, 900)
          if (!registerIpLimit.allowed) {
            recordSecurityEvent("LOGIN_RATE_LIMITED", {
              ip: clientIp,
              actor: credentials.email,
              detail: "Registration rate limit reached",
            })
            throw new Error(
              `Too many registration attempts. Please try again in ${Math.ceil(registerIpLimit.resetInSeconds / 60)} minute(s).`
            )
          }

          const parsedReg = registerPayloadSchema.safeParse({
            name: credentials.name || credentials.email?.split("@")[0],
            email: credentials.email,
            password: credentials.password,
            phone: credentials.phone || undefined,
          })

          if (!parsedReg.success) {
            recordSecurityEvent("REGISTER_VALIDATION_FAILED", {
              ip: clientIp,
              actor: credentials.email,
              detail: parsedReg.error.issues[0]?.message,
            })
            throw new Error(parsedReg.error.issues[0]?.message || "Invalid registration details")
          }

          const { name: formattedName, email: cleanEmail, password, phone } = parsedReg.data
          const existingUser = await getUserByEmail(cleanEmail)

          // Prevent account takeover/overwrite of both credential and OAuth/phone accounts
          if (existingUser) {
            throw new Error("An account with this email already exists. Please sign in instead.")
          }

          const encryptedPassword = await hashAndEncryptPassword(password)

          const newUser = await saveUser({
            id: `usr_${cleanEmail.replace(/[^a-z0-9]/g, "_")}`,
            name: formattedName,
            email: cleanEmail,
            phone: phone || null,
            image: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(formattedName)}`,
            passwordHash: encryptedPassword,
            plan: "free",
          })

          recordSecurityEvent("REGISTER_SUCCESS", { ip: clientIp, actor: cleanEmail })

          return {
            id: newUser.id,
            name: newUser.name,
            email: newUser.email,
            phone: newUser.phone || null,
            image: newUser.image || null,
            provider: "email",
            plan: newUser.plan,
          }
        }

        // C. LOGIN FLOW: Server Validation + Account Lockout + Timing-Safe Encrypted Password Verify
        const parsedLogin = loginPayloadSchema.safeParse({
          email: credentials.email,
          password: credentials.password,
        })

        if (!parsedLogin.success) {
          throw new Error(parsedLogin.error.issues[0]?.message || "Valid email and password are required")
        }

        const { email: cleanEmail, password } = parsedLogin.data
        const emailLockKey = `email:${cleanEmail}`

        // Check per-account progressive brute-force lockout
        const lockoutStatus = checkLoginLockout(emailLockKey)
        if (lockoutStatus.locked) {
          recordSecurityEvent("LOGIN_ACCOUNT_LOCKED", {
            ip: clientIp,
            actor: cleanEmail,
            detail: `Locked for ${lockoutStatus.retryAfterSeconds}s`,
          })
          throw new Error(lockoutStatus.error)
        }

        const existingUser = await getUserByEmail(cleanEmail)

        // OAuth-only account protection
        if (existingUser && !existingUser.passwordHash) {
          recordFailedLoginAttempt(emailLockKey)
          throw new Error(
            "This account was created with Google or phone sign-in. Please sign in with your original provider."
          )
        }

        // Verify password (run dummy bcrypt compare when user absent to prevent timing side-channels)
        const isPasswordCorrect = existingUser?.passwordHash
          ? await verifyEncryptedPassword(password, existingUser.passwordHash)
          : await verifyEncryptedPassword(password, DUMMY_BCRYPT_HASH).then(() => false)

        if (!existingUser || !isPasswordCorrect) {
          const updatedLock = recordFailedLoginAttempt(emailLockKey)
          recordSecurityEvent("LOGIN_FAILED", {
            ip: clientIp,
            actor: cleanEmail,
            detail: `Remaining attempts: ${updatedLock.remainingAttempts}`,
          })

          if (updatedLock.locked) {
            throw new Error(updatedLock.error)
          }

          throw new Error(
            `Invalid email or password. (${updatedLock.remainingAttempts} attempt(s) remaining before temporary lockout.)`
          )
        }

        // Successful Authentication -> reset lockout counters
        resetLoginAttempts(emailLockKey)
        recordSecurityEvent("LOGIN_SUCCESS", { ip: clientIp, actor: cleanEmail, detail: "email-password" })

        // Transparently upgrade legacy unencrypted bcrypt hashes to AES-256-GCM + peppered bcrypt
        if (needsPasswordRehash(existingUser.passwordHash)) {
          try {
            const upgradedCredential = await hashAndEncryptPassword(password)
            await saveUser({
              id: existingUser.id,
              email: existingUser.email,
              passwordHash: upgradedCredential,
            })
            recordSecurityEvent("PASSWORD_REHASH_UPGRADED", { ip: clientIp, actor: cleanEmail })
          } catch (rehashErr) {
            console.warn("Non-fatal password encryption upgrade warning:", rehashErr)
          }
        }

        return {
          id: existingUser.id,
          name: existingUser.name,
          email: existingUser.email,
          phone: existingUser.phone || null,
          image: existingUser.image || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(existingUser.name)}`,
          provider: "email",
          plan: existingUser.plan,
        }
      },
    }),

    // 2. Google OAuth
    ...(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
      ? [
          GoogleProvider({
            clientId: process.env.GOOGLE_CLIENT_ID.trim(),
            clientSecret: process.env.GOOGLE_CLIENT_SECRET.trim(),
            authorization: {
              params: {
                prompt: "select_account",
                access_type: "offline",
                response_type: "code",
              },
            },
          }),
        ]
      : []),

    // 3. GitHub OAuth
    ...(process.env.GITHUB_ID && process.env.GITHUB_SECRET
      ? [
          GitHubProvider({
            clientId: process.env.GITHUB_ID.trim(),
            clientSecret: process.env.GITHUB_SECRET.trim(),
          }),
        ]
      : []),
  ],

  callbacks: {
    signIn: async ({ user, account, profile }) => {
      // Fail closed if an OAuth provider does not supply a verified email address
      if (account?.provider && account.provider !== "credentials") {
        if (!user?.email) {
          return false
        }
        if (account.provider === "google" && (profile as any)?.email_verified === false) {
          return false
        }
      }

      if (user?.email) {
        try {
          const isFirstTime = !(await getUserByEmail(user.email))
          const saved = await saveUser({
            id: user.id || `usr_${Date.now()}`,
            name: user.name || user.email.split("@")[0],
            email: user.email,
            image: user.image || null,
            plan: "free",
          })
          if (saved) {
            ;(user as any).plan = saved.plan
            ;(user as any).id = saved.id
          }
          if (isFirstTime && user.email) {
            sendWelcomeEmail({ email: user.email, name: user.name || undefined }).catch((err) =>
              console.error("Welcome email dispatch error:", err)
            )
          }
        } catch (err) {
          console.error("Error saving OAuth user on sign in:", err)
        }
      }
      return true
    },
    jwt: async ({ token, user, account, trigger }) => {
      if (account) {
        token.provider = account.provider
      }
      if (user) {
        token.uid = user.id
        token.phone = (user as any).phone || null
        token.provider = token.provider || (user as any).provider || "credentials"
        token.plan = (user as any).plan || "free"
      }
      if (trigger === "update" && token.email) {
        try {
          const dbUser = await getUserByEmail(String(token.email))
          if (dbUser) {
            token.plan = dbUser.plan === "pro" ? "pro" : "free"
            token.uid = dbUser.id
          }
        } catch {
          // Non-blocking
        }
      }
      return token
    },
    session: async ({ session, token }) => {
      if (session?.user) {
        const u = session.user as any
        u.id = (token.uid as string) || (token.sub as string) || "user"
        u.phone = token.phone as string | null
        u.provider = token.provider as string | null
        u.plan = (token.plan as "free" | "pro") || "free"

        if (session.user.email) {
          try {
            const dbUser = await getUserByEmail(session.user.email)
            if (dbUser && dbUser.plan === "pro") {
              u.plan = "pro"
              token.plan = "pro"
            }
          } catch {
            // Non-blocking
          }
        }
      }
      return session
    },
  },

  pages: {
    signIn: "/auth/signin",
    error: "/auth/signin",
  },

  session: {
    strategy: "jwt",
    maxAge: 7 * 24 * 60 * 60, // 7 days
    updateAge: 24 * 60 * 60,
  },

  cookies: {
    sessionToken: {
      name:
        process.env.NODE_ENV === "production"
          ? "__Secure-next-auth.session-token"
          : "next-auth.session-token",
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: process.env.NODE_ENV === "production",
      },
    },
  },

  secret:
    process.env.NEXTAUTH_SECRET ||
    (process.env.NODE_ENV !== "production" ? "kernelcv-local-dev-jwt-secret-2026" : undefined),
}

/**
 * Resolve server session fail-closed (returns null if outside request context or unauthenticated).
 */
export async function getSafeServerSession(): Promise<Session | null> {
  try {
    return await getServerSession(authOptions)
  } catch {
    return null
  }
}
