/**
 * Database Layer for KernelCV
 * Connects to Supabase Cloud Database (PostgreSQL) when credentials are configured.
 * Automatically falls back to resilient local persistence so the app runs smoothly in all environments.
 */

import * as fs from 'fs'
import * as os from 'os'
import * as path from 'path'
import { getSupabaseAdmin, getSupabaseReadClient, isSupabaseConfigured } from './supabase'
import { executeWithCircuitBreaker } from './resilience/circuit-breaker'
import { singleFlight, getOrSetWithSWR, cacheDelete } from './resilience/cache'

export interface DbUser {
  id: string
  name: string
  email: string
  phone?: string | null
  image?: string | null
  passwordHash?: string | null
  plan: 'free' | 'pro'
  createdAt: string
  updatedAt: string
}

export type SafeDbUser = Omit<DbUser, 'passwordHash'>

/**
 * Strip sensitive internal credentials (`passwordHash`) before sending user data to any client or API response.
 */
export function toSafeUser(user: DbUser): SafeDbUser {
  const { passwordHash: _omitted, ...safeUser } = user
  return safeUser
}

export interface DbResume {
  id: string
  userId: string
  title: string
  template: string
  templateSettings: any
  personalInfo: any
  experiences: any[]
  education: any[]
  skills: any[]
  projects: any[]
  createdAt: string
  updatedAt: string
}

export interface DbPayment {
  id: string
  userId: string
  orderId?: string
  amount: number
  currency: string
  paymentId: string
  invoiceNumber: string
  method?: string | null
  status: 'SUCCESS' | 'PENDING' | 'FAILED' | 'EXPIRED' | 'CANCELLED'
  createdAt: string
  updatedAt?: string
}

// Development Local JSON File Storage Helper (uses writable /tmp on Vercel serverless)
const DATA_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), 'kernelcv-data')
  : path.join(process.cwd(), '.data')
const USERS_FILE = path.join(DATA_DIR, 'users.json')
const RESUMES_FILE = path.join(DATA_DIR, 'resumes.json')
const PAYMENTS_FILE = path.join(DATA_DIR, 'payments.json')

function ensureStorage() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true })
    }
    if (!fs.existsSync(USERS_FILE)) {
      fs.writeFileSync(USERS_FILE, JSON.stringify([]))
    }
    if (!fs.existsSync(RESUMES_FILE)) {
      fs.writeFileSync(RESUMES_FILE, JSON.stringify([]))
    }
    if (!fs.existsSync(PAYMENTS_FILE)) {
      fs.writeFileSync(PAYMENTS_FILE, JSON.stringify([]))
    }
  } catch {
    // Non-blocking in serverless environments
  }
}

function readJsonFile<T>(filePath: string): T[] {
  try {
    ensureStorage()
    const content = fs.readFileSync(filePath, 'utf-8')
    return JSON.parse(content)
  } catch {
    return []
  }
}

function writeJsonFile<T>(filePath: string, data: T[]) {
  try {
    ensureStorage()
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2))
  } catch (err) {
    console.error(`Error saving to ${filePath}:`, err)
  }
}

// ================= USER OPERATIONS =================

export async function saveUser(userData: {
  id?: string
  name?: string
  email: string
  phone?: string | null
  image?: string | null
  passwordHash?: string | null
  plan?: 'free' | 'pro'
}): Promise<DbUser> {
  const targetEmail = userData.email.toLowerCase().trim()
  const now = new Date().toISOString()

  // 1. Cloud Persistence: Supabase
  const supabase = getSupabaseAdmin()
  if (supabase) {
    try {
      const { data: existingUser } = await supabase
        .from('User')
        .select('*')
        .eq('email', targetEmail)
        .maybeSingle()

      const userPlan = existingUser?.plan?.toLowerCase() === 'pro'
        ? 'PRO'
        : userData.plan?.toUpperCase() === 'PRO'
          ? 'PRO'
          : 'FREE'

      const userPayload = {
        name: userData.name || existingUser?.name || targetEmail.split('@')[0],
        email: targetEmail,
        phone: userData.phone !== undefined ? userData.phone : existingUser?.phone,
        image: userData.image || existingUser?.image,
        passwordHash: userData.passwordHash !== undefined ? userData.passwordHash : existingUser?.passwordHash,
        plan: userPlan,
        updatedAt: now,
      }

      if (existingUser?.id) {
        const { data: updated, error } = await supabase
          .from('User')
          .update(userPayload)
          .eq('id', existingUser.id)
          .select()
          .single()

        if (updated && !error) {
          saveUserLocal({ ...userData, id: updated.id, plan: updated.plan.toLowerCase(), passwordHash: updated.passwordHash })
          return {
            id: updated.id,
            name: updated.name,
            email: updated.email,
            phone: updated.phone,
            image: updated.image,
            passwordHash: updated.passwordHash,
            plan: updated.plan.toLowerCase() === 'pro' ? 'pro' : 'free',
            createdAt: updated.createdAt,
            updatedAt: updated.updatedAt,
          }
        }
      } else {
        const newId = userData.id || `usr_${Date.now()}`
        const { data: inserted, error } = await supabase
          .from('User')
          .insert({
            id: newId,
            ...userPayload,
            createdAt: now,
          })
          .select()
          .single()

        if (inserted && !error) {
          saveUserLocal({ ...userData, id: inserted.id, plan: inserted.plan.toLowerCase(), passwordHash: inserted.passwordHash })
          return {
            id: inserted.id,
            name: inserted.name,
            email: inserted.email,
            phone: inserted.phone,
            image: inserted.image,
            passwordHash: inserted.passwordHash,
            plan: inserted.plan.toLowerCase() === 'pro' ? 'pro' : 'free',
            createdAt: inserted.createdAt,
            updatedAt: inserted.updatedAt,
          }
        }
      }
    } catch (sbErr) {
      console.warn('[Supabase saveUser warning, using local store]:', sbErr)
    }
  }

  // 2. Resilient Local File Store Fallback
  return saveUserLocal(userData)
}

function saveUserLocal(userData: {
  id?: string
  name?: string
  email: string
  phone?: string | null
  image?: string | null
  passwordHash?: string | null
  plan?: 'free' | 'pro'
}): DbUser {
  const users = readJsonFile<DbUser>(USERS_FILE)
  const targetEmail = userData.email.toLowerCase().trim()
  const existingIndex = users.findIndex(
    (u) => u.email.toLowerCase() === targetEmail
  )

  const now = new Date().toISOString()

  if (existingIndex >= 0) {
    const updatedUser: DbUser = {
      ...users[existingIndex],
      name: userData.name || users[existingIndex].name,
      phone: userData.phone !== undefined ? userData.phone : users[existingIndex].phone,
      image: userData.image || users[existingIndex].image,
      passwordHash: userData.passwordHash !== undefined ? userData.passwordHash : users[existingIndex].passwordHash,
      // Security: Never downgrade a paid Pro user
      plan: users[existingIndex].plan === 'pro' ? 'pro' : (userData.plan || users[existingIndex].plan || 'free'),
      updatedAt: now,
    }
    users[existingIndex] = updatedUser
    writeJsonFile(USERS_FILE, users)
    return updatedUser
  }

  const newUser: DbUser = {
    id: userData.id || `usr_${Date.now()}`,
    name: userData.name || targetEmail.split('@')[0],
    email: targetEmail,
    phone: userData.phone || null,
    image: userData.image || null,
    passwordHash: userData.passwordHash || null,
    plan: userData.plan || 'free',
    createdAt: now,
    updatedAt: now,
  }

  users.push(newUser)
  writeJsonFile(USERS_FILE, users)
  return newUser
}

export async function getUserByEmail(email: string): Promise<DbUser | null> {
  const targetEmail = email.toLowerCase().trim()

  return singleFlight(`db:user:email:${targetEmail}`, async () => {
    const supabase = getSupabaseReadClient()
    if (supabase) {
      const data = await executeWithCircuitBreaker(
        'supabase',
        async () => {
          const { data: row, error } = await supabase
            .from('User')
            .select('*')
            .eq('email', targetEmail)
            .maybeSingle()
          if (error) throw new Error(error.message)
          return row
        },
        {
          timeoutMs: 4500,
          failureThreshold: 4,
          cooldownMs: 25000,
          fallback: () => null,
        }
      )

      if (data) {
        return {
          id: data.id,
          name: data.name,
          email: data.email,
          phone: data.phone,
          image: data.image,
          passwordHash: data.passwordHash || null,
          plan: data.plan?.toLowerCase() === 'pro' ? 'pro' : 'free',
          createdAt: data.createdAt,
          updatedAt: data.updatedAt,
        }
      }
    }

    const users = readJsonFile<DbUser>(USERS_FILE)
    return users.find((u) => u.email.toLowerCase() === targetEmail) || null
  })
}

export async function getUserById(id: string): Promise<DbUser | null> {
  return singleFlight(`db:user:id:${id}`, async () => {
    const supabase = getSupabaseReadClient()
    if (supabase) {
      const data = await executeWithCircuitBreaker(
        'supabase',
        async () => {
          const { data: row, error } = await supabase
            .from('User')
            .select('*')
            .eq('id', id)
            .maybeSingle()
          if (error) throw new Error(error.message)
          return row
        },
        {
          timeoutMs: 4500,
          failureThreshold: 4,
          cooldownMs: 25000,
          fallback: () => null,
        }
      )

      if (data) {
        return {
          id: data.id,
          name: data.name,
          email: data.email,
          phone: data.phone,
          image: data.image,
          passwordHash: data.passwordHash || null,
          plan: data.plan?.toLowerCase() === 'pro' ? 'pro' : 'free',
          createdAt: data.createdAt,
          updatedAt: data.updatedAt,
        }
      }
    }

    const users = readJsonFile<DbUser>(USERS_FILE)
    return users.find((u) => u.id === id) || null
  })
}

export async function updateUserPlan(userId: string, plan: 'free' | 'pro'): Promise<boolean> {
  const supabase = getSupabaseAdmin()
  if (supabase) {
    await executeWithCircuitBreaker(
      'supabase',
      async () => {
        const { error } = await supabase
          .from('User')
          .update({ plan: plan.toUpperCase(), updatedAt: new Date().toISOString() })
          .eq('id', userId)
        if (error) throw new Error(error.message)
      },
      { timeoutMs: 4500, failureThreshold: 4, cooldownMs: 25000, fallback: () => null }
    )
  }

  const users = readJsonFile<DbUser>(USERS_FILE)
  const user = users.find((u) => u.id === userId)
  if (user) {
    user.plan = plan
    user.updatedAt = new Date().toISOString()
    writeJsonFile(USERS_FILE, users)
    return true
  }
  return false
}

// ================= RESUME & PORTFOLIO OPERATIONS =================

export async function saveResumeToDb(resumeData: any, userId: string): Promise<DbResume> {
  const now = new Date().toISOString()
  const resumeId = resumeData.id || `res_${Date.now()}`

  const doc: DbResume = {
    id: resumeId,
    userId,
    title: resumeData.title || 'My Resume',
    template: resumeData.template || 'default_v1',
    templateSettings: resumeData.templateSettings || {},
    personalInfo: resumeData.personalInfo || {},
    experiences: resumeData.experiences || [],
    education: resumeData.education || [],
    skills: resumeData.skills || [],
    projects: resumeData.projects || [],
    createdAt: now,
    updatedAt: now,
  }

  // 1. Supabase Cloud Sync (protected by circuit breaker)
  const supabase = getSupabaseAdmin()
  if (supabase) {
    await executeWithCircuitBreaker(
      'supabase',
      async () => {
        const { error } = await supabase
          .from('Resume')
          .upsert({
            id: doc.id,
            userId: doc.userId,
            title: doc.title,
            template: doc.template,
            templateSettings: doc.templateSettings,
            personalInfo: doc.personalInfo,
            experiences: doc.experiences,
            education: doc.education,
            skills: doc.skills,
            projects: doc.projects,
            updatedAt: now,
          })
        if (error) throw new Error(error.message)
      },
      { timeoutMs: 5000, failureThreshold: 4, cooldownMs: 25000, fallback: () => null }
    )
  }

  // 2. Local Fallback Mirror
  const resumes = readJsonFile<DbResume>(RESUMES_FILE)
  const existingIndex = resumes.findIndex((r) => r.id === resumeId)
  if (existingIndex >= 0) {
    doc.createdAt = resumes[existingIndex].createdAt
    resumes[existingIndex] = doc
  } else {
    resumes.push(doc)
  }
  writeJsonFile(RESUMES_FILE, resumes)

  // Invalidate cached resume list immediately after write
  await cacheDelete(`resumes:${userId.toLowerCase().trim()}`)

  return doc
}

export async function getUserResumes(userId: string): Promise<DbResume[]> {
  const cleanId = userId.toLowerCase().trim()
  const { data } = await getOrSetWithSWR<DbResume[]>(
    `resumes:${cleanId}`,
    async () => {
      const supabase = getSupabaseReadClient()
      if (supabase) {
        const rows = await executeWithCircuitBreaker(
          'supabase',
          async () => {
            const { data: sbRows, error } = await supabase
              .from('Resume')
              .select('*')
              .eq('userId', userId)
              .order('updatedAt', { ascending: false })
            if (error) throw new Error(error.message)
            return sbRows
          },
          { timeoutMs: 4500, failureThreshold: 4, cooldownMs: 25000, fallback: () => null }
        )

        if (rows && rows.length > 0) {
          return rows as DbResume[]
        }
      }

      const resumes = readJsonFile<DbResume>(RESUMES_FILE)
      return resumes.filter((r) => r.userId === userId)
    },
    { ttlSeconds: 30, staleSeconds: 120 }
  )

  return data
}

// ================= PAYMENT OPERATIONS =================

export async function recordPaymentToDb(paymentData: {
  userId: string
  orderId?: string
  amount: number
  currency?: string
  paymentId: string
  invoiceNumber: string
  method?: string | null
  status?: 'SUCCESS' | 'PENDING' | 'FAILED' | 'EXPIRED' | 'CANCELLED'
}): Promise<DbPayment> {
  const now = new Date().toISOString()
  const resolvedOrderId = paymentData.orderId || `ord_${Date.now()}`
  const resolvedStatus = paymentData.status || 'SUCCESS'
  const resolvedMethod = paymentData.method ?? 'UPI'
  const record: DbPayment = {
    id: `pay_${Date.now()}`,
    userId: paymentData.userId,
    orderId: resolvedOrderId,
    amount: paymentData.amount,
    currency: paymentData.currency || 'INR',
    paymentId: paymentData.paymentId,
    invoiceNumber: paymentData.invoiceNumber,
    method: resolvedMethod,
    status: resolvedStatus,
    createdAt: now,
    updatedAt: now,
  }

  const supabase = getSupabaseAdmin()
  if (supabase) {
    try {
      const { error } = await supabase
        .from('Payment')
        .upsert(
          {
            id: record.id,
            userId: record.userId,
            orderId: resolvedOrderId,
            paymentId: record.paymentId,
            amount: record.amount,
            currency: record.currency,
            status: resolvedStatus,
            method: resolvedMethod,
            invoiceNumber: record.invoiceNumber,
            createdAt: now,
            updatedAt: now,
          },
          { onConflict: 'orderId' }
        )
      if (error) {
        console.warn('[Supabase recordPaymentToDb warning]:', error.message)
      }
    } catch (err) {
      console.warn('[Supabase recordPaymentToDb error]:', err)
    }
  }

  const payments = readJsonFile<DbPayment>(PAYMENTS_FILE)
  const existingIdx = payments.findIndex(
    (p) => (p.orderId && p.orderId === resolvedOrderId) || p.paymentId === record.paymentId
  )
  if (existingIdx >= 0) {
    record.id = payments[existingIdx].id
    record.createdAt = payments[existingIdx].createdAt
    payments[existingIdx] = record
  } else {
    payments.push(record)
  }
  writeJsonFile(PAYMENTS_FILE, payments)

  // Upgrade user plan to Pro only after verified SUCCESS payment
  if (resolvedStatus === 'SUCCESS') {
    await updateUserPlan(paymentData.userId, 'pro')
  }

  return record
}

export async function getPaymentByOrderId(orderId: string): Promise<DbPayment | null> {
  const cleanOrderId = orderId.trim()
  if (!cleanOrderId) return null

  const supabase = getSupabaseReadClient()
  if (supabase) {
    try {
      const row = await executeWithCircuitBreaker(
        'supabase',
        async () => {
          const { data, error } = await supabase
            .from('Payment')
            .select('*')
            .eq('orderId', cleanOrderId)
            .maybeSingle()
          if (error) throw new Error(error.message)
          return data
        },
        { timeoutMs: 4500, failureThreshold: 4, cooldownMs: 25000, fallback: () => null }
      )
      if (row) {
        return row as DbPayment
      }
    } catch {
      // Fallback to local store
    }
  }

  const payments = readJsonFile<DbPayment>(PAYMENTS_FILE)
  return payments.find((p) => p.orderId === cleanOrderId) || null
}

export async function getPaymentByPaymentId(paymentId: string): Promise<DbPayment | null> {
  const cleanPaymentId = paymentId.trim()
  if (!cleanPaymentId) return null

  const supabase = getSupabaseReadClient()
  if (supabase) {
    try {
      const row = await executeWithCircuitBreaker(
        'supabase',
        async () => {
          const { data, error } = await supabase
            .from('Payment')
            .select('*')
            .eq('paymentId', cleanPaymentId)
            .maybeSingle()
          if (error) throw new Error(error.message)
          return data
        },
        { timeoutMs: 4500, failureThreshold: 4, cooldownMs: 25000, fallback: () => null }
      )
      if (row) {
        return row as DbPayment
      }
    } catch {
      // Fallback to local store
    }
  }

  const payments = readJsonFile<DbPayment>(PAYMENTS_FILE)
  return payments.find((p) => p.paymentId === cleanPaymentId) || null
}

export async function getLatestPaidPaymentForUser(userId: string): Promise<DbPayment | null> {
  const cleanUserId = userId.trim()
  if (!cleanUserId) return null

  const supabase = getSupabaseReadClient()
  if (supabase) {
    try {
      const row = await executeWithCircuitBreaker(
        'supabase',
        async () => {
          const { data, error } = await supabase
            .from('Payment')
            .select('*')
            .eq('userId', cleanUserId)
            .eq('status', 'SUCCESS')
            .order('createdAt', { ascending: false })
            .limit(1)
            .maybeSingle()
          if (error) throw new Error(error.message)
          return data
        },
        { timeoutMs: 4500, failureThreshold: 4, cooldownMs: 25000, fallback: () => null }
      )
      if (row) {
        return row as DbPayment
      }
    } catch {
      // Fallback to local store
    }
  }

  const payments = readJsonFile<DbPayment>(PAYMENTS_FILE)
  const matching = payments
    .filter((p) => p.userId === cleanUserId && p.status === 'SUCCESS')
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
  return matching[0] || null
}
