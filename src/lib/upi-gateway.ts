/**
 * Direct UPI & YouPI-PG Payment Gateway Engine for KernelCV (₹9 Pro Subscription)
 * Merchant Receiving VPA: 9508887325@ybl (Mr PEARL KUMAR CHOUDHARY)
 *
 * Security Invariants:
 *  - Server enforces fixed price: 900 paise (₹9.00 INR)
 *  - Customer browser submits 12-digit UTR -> enters PROCESSING state ONLY (fail-closed)
 *  - Pro entitlement unlocks ONLY upon server-side verification:
 *      (a) Signed YouPI-PG webhook (OBSERVED_SUCCESS / RECONCILED / SUCCESS), OR
 *      (b) Signed Bank SMS/Email credit alert matching exact paise + 12-digit UTR, OR
 *      (c) Authenticated Merchant Admin approval (PAYMENT_ADMIN_SECRET)
 *  - Strict duplicate-UTR & webhook deliveryId replay protection
 */

import fs from 'fs'
import os from 'os'
import path from 'path'
import crypto from 'crypto'
import qrcode from './qr-lib'
import {
  saveUser,
  recordPaymentToDb,
  getPaymentByOrderId,
  getPaymentByPaymentId,
} from './db'
import { cacheGet, cacheSet } from './resilience/cache'
import { sendSubscriptionReceiptEmail } from './notifications/email'
import { sendSubscriptionReceiptWhatsApp } from './notifications/whatsapp'

export const DEFAULT_MERCHANT_VPA = '9508887325@ybl'
export const DEFAULT_MERCHANT_NAME = 'Mr PEARL KUMAR CHOUDHARY'
export const PRO_PRICE_INR = 9
export const PRO_PRICE_PAISE = 900
export const ORDER_ACTIVE_WINDOW_MS = 5 * 60 * 1000 // 5 minutes per UPI PG slot

export type UpiOrderStatus =
  | 'ACTIVE'
  | 'PROCESSING'
  | 'PAID'
  | 'MANUAL_REVIEW'
  | 'FAILED'
  | 'EXPIRED'
  | 'CANCELLED'

export type VerificationSource =
  | 'YOUPI_WEBHOOK'
  | 'BANK_SMS_ALERT'
  | 'BANK_EMAIL_ALERT'
  | 'MERCHANT_ADMIN_VERIFIED'

export interface UpiPaymentOrder {
  orderId: string
  paymentId: string
  youpiPaymentId?: string
  gatewayMode: 'DIRECT_UPI' | 'YOUPI_PG'
  vpa: string
  payeeName: string
  amount: number
  amountPaise: number
  currency: 'INR'
  status: UpiOrderStatus
  settlementState?: string
  verificationLevel?: string
  failureReason?: string
  customerEmail?: string
  customerPhone?: string
  customerName?: string
  userId?: string
  upiUri: string
  youpiCheckoutUrl?: string
  utr?: string
  verificationSource?: VerificationSource
  invoiceNumber?: string
  createdAt: string
  expiresAt: string
  paidAt?: string
  updatedAt: string
}

export interface BankAlertObservation {
  id: string
  amountPaise: number
  utr: string
  channel: 'SMS' | 'EMAIL'
  sender?: string
  rawPreview: string
  matchedOrderId?: string
  receivedAt: string
}

interface UpiStoreState {
  orders: UpiPaymentOrder[]
  observations: BankAlertObservation[]
  processedDeliveryIds: string[]
  usedUtrs: string[]
  processedEmailIds?: string[]
}

const DATA_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), 'kernelcv-data')
  : path.join(process.cwd(), '.data')
const UPI_STORE_FILE = path.join(DATA_DIR, 'upi-orders.json')

const AUTHORIZED_BANK_EMAIL_DOMAINS = [
  'bank.in',
  'fin.in',
  'hdfcbank.net',
  'hdfcbank.com',
  'icicibank.com',
  'sbi.co.in',
  'axisbank.com',
  'axisbank.co.in',
  'kotak.com',
  'kotak.co.in',
  'idfcfirstbank.com',
  'idfcbank.com',
  'idbibank.com',
  'yesbank.in',
  'yesbank.com',
  'yes.bank.in',
  'phonepe.com',
  'indusind.com',
  'bankofbaroda.co.in',
  'bankofbaroda.com',
  'pnb.co.in',
  'pnbindia.in',
  'canarabank.com',
  'unionbankofindia.co.in',
  'indianbank.in',
  'indianbank.co.in',
  'indianbank.com',
  'bankofindia.co.in',
  'bankofindia.com',
  'ucobank.com',
  'centralbankofindia.co.in',
  'pnb.bank.in',
  'rblbank.com',
  'federalbank.co.in',
  'paytm.com',
  'paytmbank.com',
  'fi.money',
  'jupiter.money',
]

export function getMerchantPgConfig() {
  return {
    vpa: (process.env.MERCHANT_UPI_VPA || DEFAULT_MERCHANT_VPA).trim(),
    payeeName: (process.env.MERCHANT_UPI_NAME || DEFAULT_MERCHANT_NAME).trim(),
    amount: PRO_PRICE_INR,
    amountPaise: PRO_PRICE_PAISE,
    currency: 'INR' as const,
  }
}

/**
 * Build standard NPCI UPI intent URI compatible with PhonePe, GPay, Paytm, BHIM, CRED.
 */
export function buildUpiPaymentUri(params: {
  vpa: string
  payeeName: string
  amountRupees: number
  orderId: string
  note?: string
}): string {
  const qs = new URLSearchParams({
    pa: params.vpa,
    pn: params.payeeName,
    am: params.amountRupees.toFixed(2),
    cu: 'INR',
    tr: params.orderId,
    tn: params.note || `KernelCV Pro (${params.orderId})`,
  })
  return `upi://pay?${qs.toString()}`
}

/**
 * Generate crisp ISO/IEC 18004 scannable QR SVG and base64 data URL (pure JS).
 */
export function generateUpiQrCode(upiUri: string): { svg: string; dataUrl: string } {
  const qr = qrcode(0, 'M')
  qr.addData(upiUri)
  qr.make()
  const count = qr.getModuleCount()
  const boxSize = 240
  const margin = 12
  const moduleSize = (boxSize - margin * 2) / count

  let pathData = ''
  for (let r = 0; r < count; r++) {
    for (let c = 0; c < count; c++) {
      if (qr.isDark(r, c)) {
        const x = (margin + c * moduleSize).toFixed(2)
        const y = (margin + r * moduleSize).toFixed(2)
        const s = (moduleSize + 0.08).toFixed(2)
        pathData += `M${x},${y}h${s}v${s}h-${s}z`
      }
    }
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${boxSize} ${boxSize}" width="${boxSize}" height="${boxSize}" shape-rendering="crispEdges"><rect width="${boxSize}" height="${boxSize}" fill="#ffffff" rx="12"/><path d="${pathData}" fill="#0f172a"/></svg>`
  const dataUrl = `data:image/svg+xml;base64,${Buffer.from(svg, 'utf8').toString('base64')}`
  return { svg, dataUrl }
}

// ================= PERSISTENCE HELPERS =================

function readStore(): UpiStoreState {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true })
    if (!fs.existsSync(UPI_STORE_FILE)) {
      const empty: UpiStoreState = {
        orders: [],
        observations: [],
        processedDeliveryIds: [],
        usedUtrs: [],
        processedEmailIds: [],
      }
      fs.writeFileSync(UPI_STORE_FILE, JSON.stringify(empty, null, 2))
      return empty
    }
    const raw = JSON.parse(fs.readFileSync(UPI_STORE_FILE, 'utf8'))
    return {
      orders: Array.isArray(raw.orders) ? raw.orders : [],
      observations: Array.isArray(raw.observations) ? raw.observations : [],
      processedDeliveryIds: Array.isArray(raw.processedDeliveryIds) ? raw.processedDeliveryIds : [],
      usedUtrs: Array.isArray(raw.usedUtrs) ? raw.usedUtrs : [],
      processedEmailIds: Array.isArray(raw.processedEmailIds) ? raw.processedEmailIds : [],
    }
  } catch {
    return { orders: [], observations: [], processedDeliveryIds: [], usedUtrs: [], processedEmailIds: [] }
  }
}

function writeStore(state: UpiStoreState): void {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true })
    // Retain bounded tail to keep disk footprint tidy
    const trimmed: UpiStoreState = {
      orders: state.orders.slice(-500),
      observations: state.observations.slice(-500),
      processedDeliveryIds: state.processedDeliveryIds.slice(-1000),
      usedUtrs: state.usedUtrs.slice(-2000),
      processedEmailIds: (state.processedEmailIds || []).slice(-1000),
    }
    fs.writeFileSync(UPI_STORE_FILE, JSON.stringify(trimmed, null, 2))
  } catch (err) {
    console.error('Failed saving UPI order store:', err)
  }
}

export function isEmailAlertProcessed(emailKey: string): boolean {
  const state = readStore()
  return Boolean(state.processedEmailIds?.includes(emailKey))
}

export function markEmailAlertProcessed(emailKey: string): void {
  const state = readStore()
  const list = state.processedEmailIds || []
  if (!list.includes(emailKey)) {
    list.push(emailKey)
    state.processedEmailIds = list
    writeStore(state)
  }
}

function expireStaleOrders(state: UpiStoreState): boolean {
  const nowMs = Date.now()
  let changed = false
  for (const order of state.orders) {
    if (order.status === 'ACTIVE' && new Date(order.expiresAt).getTime() < nowMs) {
      order.status = 'EXPIRED'
      order.updatedAt = new Date().toISOString()
      changed = true
    }
  }
  return changed
}

// ================= ORDER LIFECYCLE =================

export function createUpiOrder(params: {
  email?: string
  phone?: string
  name?: string
  userId?: string
  gatewayMode?: 'DIRECT_UPI' | 'YOUPI_PG'
  youpiPaymentId?: string
  youpiCheckoutUrl?: string
  externalOrderId?: string
}): UpiPaymentOrder {
  const cfg = getMerchantPgConfig()
  const now = new Date()
  const expires = new Date(now.getTime() + ORDER_ACTIVE_WINDOW_MS)
  const orderId = params.externalOrderId || `ORD_${now.getTime()}_${crypto.randomBytes(3).toString('hex').toUpperCase()}`
  const paymentId = params.youpiPaymentId || `pay_upi_${crypto.randomBytes(6).toString('hex')}`
  const upiUri = buildUpiPaymentUri({
    vpa: cfg.vpa,
    payeeName: cfg.payeeName,
    amountRupees: cfg.amount,
    orderId,
  })

  const order: UpiPaymentOrder = {
    orderId,
    paymentId,
    youpiPaymentId: params.youpiPaymentId,
    gatewayMode: params.gatewayMode || 'DIRECT_UPI',
    vpa: cfg.vpa,
    payeeName: cfg.payeeName,
    amount: cfg.amount,
    amountPaise: cfg.amountPaise,
    currency: 'INR',
    status: 'ACTIVE',
    customerEmail: params.email?.toLowerCase().trim() || undefined,
    customerPhone: params.phone?.trim() || undefined,
    customerName: params.name?.trim() || undefined,
    userId: params.userId,
    upiUri,
    youpiCheckoutUrl: params.youpiCheckoutUrl,
    createdAt: now.toISOString(),
    expiresAt: expires.toISOString(),
    updatedAt: now.toISOString(),
  }

  const state = readStore()
  expireStaleOrders(state)
  state.orders.push(order)
  writeStore(state)
  // Best-effort mirror to distributed cache (Upstash Redis when configured) so serverless workers stay consistent
  cacheSet(`upi:order:${order.orderId}`, order, 7 * 86400, 86400).catch(() => {})
  return order
}

export async function persistUpiOrderDistributed(order: UpiPaymentOrder): Promise<void> {
  const state = readStore()
  const idx = state.orders.findIndex((o) => o.orderId === order.orderId)
  if (idx >= 0) {
    state.orders[idx] = order
  } else {
    state.orders.push(order)
  }
  writeStore(state)
  await cacheSet(`upi:order:${order.orderId}`, order, 30 * 86400, 86400)
}

export function getUpiOrder(orderId: string): UpiPaymentOrder | null {
  const state = readStore()
  if (expireStaleOrders(state)) {
    writeStore(state)
  }
  return state.orders.find((o) => o.orderId === orderId) || null
}

export async function getUpiOrderAsync(orderId: string): Promise<UpiPaymentOrder | null> {
  const cleanOrderId = orderId.trim()
  if (!cleanOrderId) return null

  const local = getUpiOrder(cleanOrderId)
  if (local) return local

  // Check distributed cache (Redis) across serverless instances
  try {
    const cached = await cacheGet<UpiPaymentOrder>(`upi:order:${cleanOrderId}`)
    if (cached?.value) {
      const state = readStore()
      if (!state.orders.some((o) => o.orderId === cleanOrderId)) {
        state.orders.push(cached.value)
        expireStaleOrders(state)
        writeStore(state)
      }
      return state.orders.find((o) => o.orderId === cleanOrderId) || cached.value
    }
  } catch {
    // Non-blocking cache miss
  }

  // Fallback to persistent database Payment table (if paid/recorded on another instance)
  try {
    const dbPay = await getPaymentByOrderId(cleanOrderId)
    if (dbPay) {
      const cfg = getMerchantPgConfig()
      const statusMap: Record<string, UpiOrderStatus> = {
        SUCCESS: 'PAID',
        PENDING: 'PROCESSING',
        FAILED: 'FAILED',
        EXPIRED: 'EXPIRED',
        CANCELLED: 'CANCELLED',
      }
      const reconstructed: UpiPaymentOrder = {
        orderId: cleanOrderId,
        paymentId: dbPay.paymentId,
        gatewayMode: dbPay.method?.includes('YOUPI') ? 'YOUPI_PG' : 'DIRECT_UPI',
        vpa: cfg.vpa,
        payeeName: cfg.payeeName,
        amount: Number(dbPay.amount) || cfg.amount,
        amountPaise: Math.round((Number(dbPay.amount) || cfg.amount) * 100),
        currency: 'INR',
        status: statusMap[dbPay.status] || 'PROCESSING',
        userId: dbPay.userId,
        upiUri: buildUpiPaymentUri({
          vpa: cfg.vpa,
          payeeName: cfg.payeeName,
          amountRupees: Number(dbPay.amount) || cfg.amount,
          orderId: cleanOrderId,
        }),
        utr: dbPay.paymentId.startsWith('upi_') ? dbPay.paymentId.slice(4) : undefined,
        invoiceNumber: dbPay.invoiceNumber,
        createdAt: dbPay.createdAt,
        expiresAt: new Date(new Date(dbPay.createdAt).getTime() + ORDER_ACTIVE_WINDOW_MS).toISOString(),
        paidAt: dbPay.status === 'SUCCESS' ? (dbPay.updatedAt || dbPay.createdAt) : undefined,
        updatedAt: dbPay.updatedAt || dbPay.createdAt,
      }
      const state = readStore()
      state.orders.push(reconstructed)
      writeStore(state)
      return reconstructed
    }
  } catch {
    // Non-blocking
  }

  return null
}

export function listRecentUpiOrders(limit: number = 30): UpiPaymentOrder[] {
  const state = readStore()
  if (expireStaleOrders(state)) {
    writeStore(state)
  }
  return [...state.orders].reverse().slice(0, limit)
}

export function isUtrAlreadyUsed(utr: string, excludingOrderId?: string): boolean {
  const cleanUtr = utr.trim()
  const state = readStore()
  if (state.usedUtrs.includes(cleanUtr)) {
    const ownerOrder = state.orders.find((o) => o.utr === cleanUtr && o.status === 'PAID')
    if (ownerOrder && ownerOrder.orderId === excludingOrderId) {
      return false
    }
    return true
  }
  return state.orders.some(
    (o) =>
      o.orderId !== excludingOrderId &&
      o.utr === cleanUtr &&
      o.status !== 'EXPIRED' &&
      o.status !== 'CANCELLED' &&
      o.status !== 'FAILED'
  )
}

export async function isUtrSettledAsync(utr: string, excludingOrderId?: string): Promise<boolean> {
  const cleanUtr = utr.trim()
  if (!cleanUtr) return false

  const state = readStore()
  if (state.usedUtrs.includes(cleanUtr)) {
    const ownerOrder = state.orders.find((o) => o.utr === cleanUtr && o.status === 'PAID')
    if (ownerOrder && ownerOrder.orderId === excludingOrderId) {
      return false
    }
    return true
  }

  try {
    const cached = await cacheGet<{ orderId: string }>(`upi:utr:${cleanUtr}`)
    if (cached?.value && cached.value.orderId !== excludingOrderId) {
      return true
    }
  } catch {
    // Non-blocking
  }

  try {
    const dbPay = await getPaymentByPaymentId(`upi_${cleanUtr}`)
    if (dbPay && dbPay.status === 'SUCCESS' && dbPay.orderId !== excludingOrderId) {
      return true
    }
  } catch {
    // Non-blocking
  }

  return false
}

export async function isUtrAlreadyUsedAsync(utr: string, excludingOrderId?: string): Promise<boolean> {
  const cleanUtr = utr.trim()
  if (!cleanUtr) return false
  if (isUtrAlreadyUsed(cleanUtr, excludingOrderId)) return true
  return isUtrSettledAsync(cleanUtr, excludingOrderId)
}

export function isDeliveryProcessed(deliveryId: string): boolean {
  const state = readStore()
  return state.processedDeliveryIds.includes(deliveryId)
}

export async function isDeliveryProcessedAsync(deliveryId: string): Promise<boolean> {
  if (!deliveryId) return false
  if (isDeliveryProcessed(deliveryId)) return true
  try {
    const cached = await cacheGet<boolean>(`upi:delivery:${deliveryId}`)
    return Boolean(cached?.value)
  } catch {
    return false
  }
}

export function markDeliveryProcessed(deliveryId: string): void {
  const state = readStore()
  if (!state.processedDeliveryIds.includes(deliveryId)) {
    state.processedDeliveryIds.push(deliveryId)
    writeStore(state)
  }
  cacheSet(`upi:delivery:${deliveryId}`, true, 7 * 86400, 86400).catch(() => {})
}

export async function markDeliveryProcessedAsync(deliveryId: string): Promise<void> {
  if (!deliveryId) return
  markDeliveryProcessed(deliveryId)
  await cacheSet(`upi:delivery:${deliveryId}`, true, 7 * 86400, 86400)
}

function normalizePhoneTail(phone?: string): string {
  return (phone || '').replace(/\D/g, '').slice(-10)
}

function isSameUpiCustomer(a?: UpiPaymentOrder | null, b?: UpiPaymentOrder | null): boolean {
  if (!a || !b) return false
  if (a.userId && b.userId && a.userId === b.userId) return true
  if (a.customerEmail && b.customerEmail && a.customerEmail.toLowerCase() === b.customerEmail.toLowerCase()) return true
  const pa = normalizePhoneTail(a.customerPhone)
  const pb = normalizePhoneTail(b.customerPhone)
  return Boolean(pa.length === 10 && pa === pb)
}

/**
 * Customer submits 12-digit UTR after scanning PhonePe / GPay / Paytm QR.
 * Security: Does NOT auto-unlock Pro on its own unless a previously verified Bank Alert
 * matches exact 900 paise + identical 12-digit UTR! Otherwise marks PROCESSING for confirmation.
 */
export async function submitOrderUtr(orderId: string, utr: string): Promise<{
  ok: boolean
  code: number
  error?: string
  order?: UpiPaymentOrder
  autoVerified?: boolean
}> {
  const cleanUtr = utr.trim()
  if (!/^\d{12}$/.test(cleanUtr)) {
    return { ok: false, code: 400, error: 'UTR / UPI Reference number must be exactly 12 digits.' }
  }

  const state = readStore()
  expireStaleOrders(state)

  // Hydrate from distributed cache / DB if not present on this serverless worker
  if (!state.orders.some((o) => o.orderId === orderId)) {
    const remoteOrder = await getUpiOrderAsync(orderId)
    if (remoteOrder) {
      state.orders.push(remoteOrder)
    }
  }

  const order = state.orders.find((o) => o.orderId === orderId)
  if (!order) {
    return { ok: false, code: 404, error: 'Payment order not found.' }
  }

  if (order.status === 'PAID') {
    return { ok: true, code: 200, order, autoVerified: true }
  }

  // If UTR already settled a PAID order, only auto-return if it belongs to the same customer
  if (await isUtrSettledAsync(cleanUtr, orderId)) {
    const paidOwner = state.orders.find((o) => o.utr === cleanUtr && o.status === 'PAID')
    if (paidOwner && isSameUpiCustomer(paidOwner, order)) {
      return { ok: true, code: 200, order: paidOwner, autoVerified: true }
    }
    return {
      ok: false,
      code: 409,
      error: 'This 12-digit UTR has already been redeemed for another completed transaction.',
    }
  }

  const orderClaimConflict = state.orders.find(
    (o) =>
      o.orderId !== orderId &&
      o.utr === cleanUtr &&
      o.status !== 'EXPIRED' &&
      o.status !== 'CANCELLED' &&
      o.status !== 'FAILED'
  )

  if (orderClaimConflict) {
    if (!isSameUpiCustomer(orderClaimConflict, order)) {
      return {
        ok: false,
        code: 409,
        error: 'This 12-digit UTR has already been claimed by another user transaction.',
      }
    }
    // Same customer opened a new checkout session and re-entered their pending UTR: move claim cleanly
    orderClaimConflict.utr = undefined
    orderClaimConflict.status = 'CANCELLED'
    orderClaimConflict.updatedAt = new Date().toISOString()
  }

  if (order.status === 'EXPIRED' || order.status === 'CANCELLED' || order.status === 'FAILED') {
    return { ok: false, code: 409, error: `Order is ${order.status}. Please initiate a new ₹9 payment session.` }
  }

  // Check if a verified bank credit observation already arrived matching this exact UTR & amount (900 paise)
  let matchingObs: BankAlertObservation | undefined = state.observations.find(
    (obs) => obs.utr === cleanUtr && obs.amountPaise === order.amountPaise && !obs.matchedOrderId
  )
  if (!matchingObs) {
    try {
      const distObs = await cacheGet<BankAlertObservation>(`upi:obs:${cleanUtr}`)
      if (distObs?.value && distObs.value.amountPaise === order.amountPaise && !distObs.value.matchedOrderId) {
        matchingObs = distObs.value
        state.observations.push(matchingObs)
      }
    } catch {
      // Non-blocking
    }
  }

  order.utr = cleanUtr
  order.status = 'PROCESSING'
  order.updatedAt = new Date().toISOString()

  if (matchingObs) {
    matchingObs.matchedOrderId = order.orderId
    await cacheSet(`upi:obs:${cleanUtr}`, matchingObs, 86400, 3600).catch(() => {})
  }

  writeStore(state)
  await cacheSet(`upi:order:${order.orderId}`, order, 7 * 86400, 86400).catch(() => {})

  if (matchingObs) {
    const fulfilled = await fulfillPaidOrder(order.orderId, {
      utr: cleanUtr,
      source: matchingObs.channel === 'EMAIL' ? 'BANK_EMAIL_ALERT' : 'BANK_SMS_ALERT',
    })
    return { ok: true, code: 200, order: fulfilled || order, autoVerified: true }
  }

  return { ok: true, code: 200, order, autoVerified: false }
}

/**
 * Idempotently mark order PAID, upgrade user to Pro in Supabase + local DB,
 * record Payment row, and dispatch Email + WhatsApp receipts.
 */
export async function fulfillPaidOrder(
  orderId: string,
  meta: {
    utr?: string
    paymentId?: string
    source: VerificationSource
    deliveryId?: string
    settlementState?: string
    verificationLevel?: string
  }
): Promise<UpiPaymentOrder | null> {
  // Ensure distributed order record is hydrated if missing on this worker
  if (!getUpiOrder(orderId)) {
    await getUpiOrderAsync(orderId)
  }

  const state = readStore()
  const order = state.orders.find((o) => o.orderId === orderId)
  if (!order) return null

  // Idempotent guard: already fulfilled
  if (order.status === 'PAID') {
    let changed = false
    if (meta.settlementState && order.settlementState !== meta.settlementState) {
      order.settlementState = meta.settlementState
      order.updatedAt = new Date().toISOString()
      changed = true
    }
    if (meta.deliveryId && !state.processedDeliveryIds.includes(meta.deliveryId)) {
      state.processedDeliveryIds.push(meta.deliveryId)
      changed = true
    }
    if (changed) {
      writeStore(state)
      await cacheSet(`upi:order:${order.orderId}`, order, 30 * 86400, 86400).catch(() => {})
    }
    if (meta.deliveryId) {
      await markDeliveryProcessedAsync(meta.deliveryId)
    }
    return order
  }

  const finalUtr = meta.utr?.trim() || order.utr || `UPI${Date.now().toString().slice(-9)}`
  if (meta.utr && (await isUtrAlreadyUsedAsync(finalUtr, orderId))) {
    // Reject duplicate UTR across distinct orders
    return null
  }

  const nowIso = new Date().toISOString()
  const invoiceNumber = order.invoiceNumber || `INV-${Date.now().toString().slice(-6)}`
  const finalPaymentId = meta.paymentId || `upi_${finalUtr}`

  order.status = 'PAID'
  order.utr = finalUtr
  order.paymentId = finalPaymentId
  order.invoiceNumber = invoiceNumber
  order.verificationSource = meta.source
  order.settlementState = meta.settlementState || order.settlementState
  order.verificationLevel = meta.verificationLevel || order.verificationLevel
  order.failureReason = undefined
  order.paidAt = nowIso
  order.updatedAt = nowIso

  if (!state.usedUtrs.includes(finalUtr)) {
    state.usedUtrs.push(finalUtr)
  }
  if (meta.deliveryId && !state.processedDeliveryIds.includes(meta.deliveryId)) {
    state.processedDeliveryIds.push(meta.deliveryId)
  }

  writeStore(state)
  await Promise.allSettled([
    cacheSet(`upi:order:${order.orderId}`, order, 30 * 86400, 86400),
    cacheSet(`upi:utr:${finalUtr}`, { orderId: order.orderId }, 30 * 86400, 86400),
    meta.deliveryId ? cacheSet(`upi:delivery:${meta.deliveryId}`, true, 7 * 86400, 86400) : Promise.resolve(),
  ])

  // 1. Upgrade User Plan to 'pro' & Persist Payment Record
  try {
    const targetEmail = (
      order.customerEmail ||
      (order.customerPhone ? `${order.customerPhone.replace(/[^\d+]/g, '')}@phone.kernelcv.local` : '')
    )
      .toLowerCase()
      .trim()

    if (targetEmail) {
      const savedUser = await saveUser({
        id: order.userId,
        email: targetEmail,
        phone: order.customerPhone || null,
        name: order.customerName || undefined,
        plan: 'pro',
      })

      await recordPaymentToDb({
        userId: savedUser.id,
        orderId: order.orderId,
        amount: order.amount,
        currency: 'INR',
        paymentId: finalPaymentId,
        invoiceNumber,
        method: order.gatewayMode === 'YOUPI_PG' ? 'YOUPI_PG_UPI' : 'DIRECT_UPI',
        status: 'SUCCESS',
      })
    }
  } catch (dbErr) {
    console.warn('[UPI Gateway DB fulfillment warning]:', dbErr)
  }

  // 2. Dispatch Email Tax Invoice + WhatsApp Receipt
  const tasks: Promise<unknown>[] = []
  if (order.customerEmail) {
    tasks.push(
      sendSubscriptionReceiptEmail({
        email: order.customerEmail,
        name: order.customerName,
        amount: order.amount,
        currency: 'INR',
        paymentId: finalPaymentId,
        invoiceNumber,
      })
    )
  }
  if (order.customerPhone) {
    tasks.push(
      sendSubscriptionReceiptWhatsApp({
        phone: order.customerPhone,
        name: order.customerName,
        amount: order.amount,
        paymentId: finalPaymentId,
        invoiceNumber,
      })
    )
  }
  await Promise.allSettled(tasks)

  return order
}

// ================= YOUPI-PG AUTHORITATIVE SYNC & CANCELLATION =================

export interface YoupiGatewayConfig {
  apiUrl: string
  merchantId: string
  merchantKey: string
  webhookSecret: string
  requireReconciled: boolean
}

export function getYoupiGatewayConfig(): YoupiGatewayConfig | null {
  const apiUrl = process.env.YOUPI_API_URL?.trim().replace(/\/+$/, '') || ''
  const merchantId = process.env.YOUPI_MERCHANT_ID?.trim() || ''
  const webhookSecret = process.env.YOUPI_WEBHOOK_SECRET?.trim() || ''
  const merchantKey = process.env.YOUPI_MERCHANT_KEY?.trim() || ''

  // YouPI-PG strictly validates X-Merchant-Key against the dedicated merchant API key hash (never webhookSecret)
  if (!apiUrl || !merchantId || !merchantKey) {
    return null
  }

  return {
    apiUrl,
    merchantId,
    merchantKey,
    webhookSecret,
    requireReconciled: process.env.YOUPI_REQUIRE_RECONCILED === 'true',
  }
}

export async function markOrderOutcome(
  orderId: string,
  status: Exclude<UpiOrderStatus, 'PAID'>,
  extra?: {
    failureReason?: string
    utr?: string
    settlementState?: string
    verificationLevel?: string
    deliveryId?: string
  }
): Promise<UpiPaymentOrder | null> {
  if (!getUpiOrder(orderId)) {
    await getUpiOrderAsync(orderId)
  }

  const state = readStore()
  const order = state.orders.find((o) => o.orderId === orderId)
  if (!order) return null

  // Never downgrade an already PAID order
  if (order.status === 'PAID') {
    return order
  }

  order.status = status
  if (extra?.failureReason) order.failureReason = extra.failureReason
  if (extra?.utr) order.utr = extra.utr.trim()
  if (extra?.settlementState) order.settlementState = extra.settlementState
  if (extra?.verificationLevel) order.verificationLevel = extra.verificationLevel
  order.updatedAt = new Date().toISOString()

  if (extra?.deliveryId && !state.processedDeliveryIds.includes(extra.deliveryId)) {
    state.processedDeliveryIds.push(extra.deliveryId)
  }

  writeStore(state)
  await Promise.allSettled([
    cacheSet(`upi:order:${order.orderId}`, order, 7 * 86400, 86400),
    extra?.deliveryId ? cacheSet(`upi:delivery:${extra.deliveryId}`, true, 7 * 86400, 86400) : Promise.resolve(),
  ])

  return order
}

export async function syncYoupiOrderStatus(order: UpiPaymentOrder): Promise<UpiPaymentOrder> {
  if (order.gatewayMode !== 'YOUPI_PG') return order
  if (order.status === 'PAID' || order.status === 'CANCELLED') return order

  const cfg = getYoupiGatewayConfig()
  const youpiId = order.youpiPaymentId || order.paymentId
  if (!cfg || !youpiId) return order

  try {
    const res = await fetch(`${cfg.apiUrl}/api/v1/payments/${encodeURIComponent(youpiId)}`, {
      method: 'GET',
      headers: {
        'X-Merchant-Id': cfg.merchantId,
        'X-Merchant-Key': cfg.merchantKey,
      },
      signal: AbortSignal.timeout(2500),
    })

    if (!res.ok) return order
    const data = await res.json()
    const p = data?.payment || data
    if (!p || typeof p !== 'object') return order

    const remoteStatus = String(p.status || p.internalStatus || '').toUpperCase()
    const settlementState = p.settlementState ? String(p.settlementState).toUpperCase() : undefined
    const verificationLevel = p.verificationLevel ? String(p.verificationLevel) : undefined
    const remoteUtr = p.utr ? String(p.utr).trim() : undefined
    const remotePaise = Number(p.amountPaise ?? Math.round(Number(p.amount || 0) * 100))

    // Enforce exact locked price (900 paise)
    if (Number.isFinite(remotePaise) && remotePaise > 0 && remotePaise !== order.amountPaise) {
      return (
        (await markOrderOutcome(order.orderId, 'FAILED', {
          failureReason: `Amount mismatch from YouPI-PG: expected ${order.amountPaise} paise, got ${remotePaise}.`,
        })) || order
      )
    }

    const isPaidSignal =
      remoteStatus === 'RECONCILED' ||
      (remoteStatus === 'OBSERVED_SUCCESS' && (!cfg.requireReconciled || settlementState === 'RECONCILED')) ||
      (remoteStatus === 'SUCCESS' && (!p.method || String(p.method).toUpperCase().includes('UPI')))

    if (isPaidSignal) {
      if (remoteUtr && (await isUtrAlreadyUsedAsync(remoteUtr, order.orderId))) {
        return (
          (await markOrderOutcome(order.orderId, 'MANUAL_REVIEW', {
            failureReason: 'Duplicate UTR detected during YouPI-PG status sync.',
            utr: remoteUtr,
          })) || order
        )
      }
      const fulfilled = await fulfillPaidOrder(order.orderId, {
        utr: remoteUtr,
        paymentId: youpiId,
        source: 'YOUPI_WEBHOOK',
        settlementState,
        verificationLevel,
      })
      return fulfilled || order
    }

    if (remoteStatus === 'OBSERVED_SUCCESS' && cfg.requireReconciled) {
      return (
        (await markOrderOutcome(order.orderId, 'PROCESSING', {
          utr: remoteUtr,
          settlementState: settlementState || 'NOT_RECONCILED',
          verificationLevel,
        })) || order
      )
    }

    if (remoteStatus === 'MANUAL_REVIEW') {
      return (
        (await markOrderOutcome(order.orderId, 'MANUAL_REVIEW', {
          failureReason: 'Flagged by YouPI-PG for manual verification (concurrent or ambiguous UPI alert).',
          utr: remoteUtr,
          settlementState,
          verificationLevel,
        })) || order
      )
    }

    if (remoteStatus === 'FAILED' || remoteStatus === 'EXPIRED' || remoteStatus === 'CANCELLED') {
      return (
        (await markOrderOutcome(order.orderId, remoteStatus as 'FAILED' | 'EXPIRED' | 'CANCELLED', {
          failureReason: p.failureReason || p.error || `Payment ${remoteStatus.toLowerCase()} on YouPI-PG.`,
          utr: remoteUtr,
          settlementState,
        })) || order
      )
    }
  } catch {
    // Non-blocking: fall back cleanly to local state when YouPI-PG is offline
  }

  return order
}

export async function cancelUpiOrder(orderId: string): Promise<{
  ok: boolean
  code: number
  order?: UpiPaymentOrder | null
  error?: string
}> {
  const existing = await getUpiOrderAsync(orderId)
  if (!existing) {
    return { ok: false, code: 404, error: 'Payment order not found.' }
  }
  if (existing.status === 'PAID') {
    return { ok: false, code: 409, order: existing, error: 'Payment already completed and cannot be cancelled.' }
  }

  const updated =
    existing.status === 'CANCELLED'
      ? existing
      : await markOrderOutcome(orderId, 'CANCELLED', { failureReason: 'Cancelled by customer' })

  if (existing.gatewayMode === 'YOUPI_PG') {
    const cfg = getYoupiGatewayConfig()
    const youpiId = existing.youpiPaymentId || existing.paymentId
    if (cfg && youpiId) {
      try {
        await fetch(`${cfg.apiUrl}/api/v1/checkout/${encodeURIComponent(youpiId)}/cancel`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Merchant-Id': cfg.merchantId,
            'X-Merchant-Key': cfg.merchantKey,
          },
          body: JSON.stringify({ orderId: existing.orderId }),
          signal: AbortSignal.timeout(2500),
        })
      } catch {
        // Non-blocking: local order is already cancelled
      }
    }
  }

  return { ok: true, code: 200, order: updated }
}

// ================= BANK SMS / EMAIL ALERT PARSER & ATTRIBUTION =================

export function isAuthorizedBankEmailSender(sender?: string): boolean {
  if (!sender) return false
  const match = sender.match(/<([^>]+)>/)
  const cleanEmail = (match ? match[1] : sender).trim().toLowerCase()
  const domain = cleanEmail.includes('@') ? cleanEmail.split('@')[1] : cleanEmail
  if (!domain) return false

  const extraDomains = (process.env.BANK_ALLOWED_EMAIL_DOMAINS || '')
    .split(',')
    .map((d) => d.trim().toLowerCase())
    .filter(Boolean)

  const allowed = extraDomains.length > 0
    ? [...AUTHORIZED_BANK_EMAIL_DOMAINS, ...extraDomains]
    : AUTHORIZED_BANK_EMAIL_DOMAINS

  return allowed.some((d) => domain === d || domain.endsWith('.' + d))
}

/**
 * Extract INR amount (in paise) and 12-digit UTR from Indian Bank SMS or Email alert text.
 */
export function parseBankCreditAlert(alertText: string): {
  isCredit: boolean
  amountPaise: number | null
  utr: string | null
} {
  const text = (alertText || '').replace(/\s+/g, ' ').trim()

  // Reject spam/KYC/failure/collect-request alerts per YouPI-PG parser safety rules
  const fraudOrNonCredit =
    /(?:\bpayment\s+failed\b|\btransaction\s+failed\b|\bhas\s+failed\b|\bdeclined\b|\bcollect\s+request\b|\bmandate\s+created\b|\botp\s+is\b|\bdo\s+not\s+share\s+otp\b|\bkyc\s+(?:update|pending|expired)\b|\bwill\s+be\s+blocked\b)/i.test(
      text
    )

  const hasCreditVerb =
    /(credited|has\s+credit|received|deposited|credit\s+alert|paid\s+to\s+you|\bcr\s+to\b)/i.test(text)
  const isPureDebit =
    /(debited\s+from|amount\s+debited|is\s+debited|sent\s+(?:rs\.?|inr|₹)|transferred\s+to|you\s+paid\s+(?:rs\.?|inr|₹))/i.test(
      text
    ) &&
    !/(credited\s+to|has\s+credit|credited\s+with|credited\s+by|received\s+(?:rs\.?|inr|₹)|paid\s+to\s+you|payment\s+received)/i.test(
      text
    )
  const isCredit = !fraudOrNonCredit && hasCreditVerb && !isPureDebit

  // Strip account/available/ledger balance segments before extracting currency amounts
  const sanitizedForAmount = text.replace(
    /(?:avl\.?\s*bal(?:ance)?|avail\.?\s*bal(?:ance)?|available\s*(?:bal(?:ance)?|limit)|clear\s*bal(?:ance)?|closing\s*bal(?:ance)?|ledger\s*bal(?:ance)?|curr(?:ent)?\s*bal(?:ance)?|total\s*bal(?:ance)?|bal(?:ance)?)(?:\s+(?:is|was|as\s+on))?\s*[:\-]?\s*(?:rs\.?|inr|₹)\.?\s*(?:x+[\d,.]*|[\d,]+(?:\.\d{1,2})?)/gi,
    ' '
  )

  let amountPaise: number | null = null
  const contextAmountMatch = sanitizedForAmount.match(
    /(?:credited(?:\s+(?:with|for|by))?|received(?:\s+payment)?(?:\s+of)?|credit\s+of|credit\s+alert[:\s]*|paid\s+you)\s*(?:rs\.?|inr|₹)\.?\s*([\d,]+(?:\.\d{1,2})?)/i
  )
  const prefixMatch = sanitizedForAmount.match(/(?:rs\.?|inr|₹)\.?\s*([\d,]+(?:\.\d{1,2})?)/i)
  const suffixMatch = sanitizedForAmount.match(/([\d,]+(?:\.\d{1,2})?)\s*(?:rs\.?|inr|₹)/i)
  const rawAmt = contextAmountMatch?.[1] || prefixMatch?.[1] || suffixMatch?.[1]

  if (rawAmt) {
    const cleanNum = Number(rawAmt.replace(/,/g, ''))
    if (Number.isFinite(cleanNum) && cleanNum > 0) {
      amountPaise = Math.round(cleanNum * 100)
    }
  }

  // Prioritize explicit UTR / RRN / UPI Ref markers before falling back to standalone 12-digit tokens
  const explicitUtrMatch = text.match(
    /(?:utr(?:\s*no\.?)?|rrn|upi\s*(?:ref|txn|transaction)\s*(?:no\.?|id)?|txnid|ref(?:\s*no\.?)?|reference(?:\s*(?:no\.?|id))?|upi\/[a-z0-9]{2,6}\/)[:\s.#\/-]*(\d{12})\b/i
  )
  let fallbackUtr: string | null = null
  if (!explicitUtrMatch) {
    const candidateMatches = [...text.matchAll(/\b(\d{12})\b/g)]
    for (const m of candidateMatches) {
      const idx = m.index ?? 0
      const preceding = text.slice(Math.max(0, idx - 24), idx).toLowerCase()
      // Avoid mistaking bank A/C numbers or card suffixes for a 12-digit UTR
      if (/(?:a\/c|acct|account)\s*(?:no\.?)?[:\s#-]*$/.test(preceding)) continue
      fallbackUtr = m[1]
      break
    }
  }

  return {
    isCredit,
    amountPaise,
    utr: explicitUtrMatch?.[1] || fallbackUtr,
  }
}

/**
 * Ingest a verified bank alert (from Android SMS forwarder or Gmail observer).
 * Matches exact paise (900) and UTR against PROCESSING/ACTIVE orders without guessing ambiguously.
 */
export async function ingestBankAlert(params: {
  alertText: string
  channel: 'SMS' | 'EMAIL'
  sender?: string
  explicitOrderId?: string
}): Promise<{
  ok: boolean
  matched: boolean
  reason: string
  order?: UpiPaymentOrder | null
  observationId: string
}> {
  if (params.channel === 'EMAIL' && params.sender && !isAuthorizedBankEmailSender(params.sender)) {
    return {
      ok: false,
      matched: false,
      reason: 'Rejected email alert from unauthorized/personal email domain (spoofing defense).',
      observationId: '',
    }
  }

  // Reject personal 10-digit mobile numbers on SMS alerts to block spoofed friend texts claiming "Rs 9 credited"
  if (params.channel === 'SMS' && params.sender) {
    const cleanSmsSender = params.sender.replace(/[\s()-]/g, '').trim()
    if (/^(?:\+?91|0)?[6-9]\d{9}$/.test(cleanSmsSender)) {
      return {
        ok: false,
        matched: false,
        reason: 'Rejected SMS alert from personal 10-digit mobile number (only official bank DLT/sender IDs accepted).',
        observationId: '',
      }
    }
  }

  const parsed = parseBankCreditAlert(params.alertText)
  if (!parsed.isCredit || parsed.amountPaise === null || !parsed.utr) {
    return {
      ok: false,
      matched: false,
      reason: 'Could not extract verified bank credit event, exact INR amount, and 12-digit UTR.',
      observationId: '',
    }
  }

  const state = readStore()
  expireStaleOrders(state)

  if (await isUtrSettledAsync(parsed.utr)) {
    return {
      ok: false,
      matched: false,
      reason: `Duplicate UTR ${parsed.utr} already consumed by a completed order.`,
      observationId: '',
    }
  }

  if (params.explicitOrderId && !state.orders.some((o) => o.orderId === params.explicitOrderId)) {
    const distOrder = await getUpiOrderAsync(params.explicitOrderId)
    if (distOrder) {
      state.orders.push(distOrder)
    }
  }

  const obsId = `obs_${crypto.randomBytes(6).toString('hex')}`
  const obs: BankAlertObservation = {
    id: obsId,
    amountPaise: parsed.amountPaise,
    utr: parsed.utr,
    channel: params.channel,
    sender: params.sender,
    rawPreview: params.alertText.slice(0, 140),
    receivedAt: new Date().toISOString(),
  }

  // 1. Strict UTR + Paise Match against PROCESSING order
  let targetOrder = state.orders.find(
    (o) =>
      o.status === 'PROCESSING' &&
      o.utr === parsed.utr &&
      o.amountPaise === parsed.amountPaise
  )

  // 2. If explicitOrderId specified, verify amount matches cleanly before matching
  if (!targetOrder && params.explicitOrderId) {
    const explicitOrder = state.orders.find((o) => o.orderId === params.explicitOrderId)
    if (explicitOrder && explicitOrder.amountPaise !== parsed.amountPaise) {
      return {
        ok: false,
        matched: false,
        reason: `Amount mismatch for ${explicitOrder.orderId}: expected ₹${(explicitOrder.amountPaise / 100).toFixed(2)}, got ₹${(parsed.amountPaise / 100).toFixed(2)}.`,
        observationId: '',
      }
    }
    if (explicitOrder && (explicitOrder.status === 'ACTIVE' || explicitOrder.status === 'PROCESSING')) {
      targetOrder = explicitOrder
    }
  }

  if (!targetOrder) {
    const activeSameAmount = state.orders.filter(
      (o) => (o.status === 'ACTIVE' || o.status === 'PROCESSING') && o.amountPaise === parsed.amountPaise
    )
    if (activeSameAmount.length === 1) {
      targetOrder = activeSameAmount[0]
    }
  }

  if (targetOrder) {
    obs.matchedOrderId = targetOrder.orderId
  }

  state.observations.push(obs)
  writeStore(state)
  if (!obs.matchedOrderId) {
    await cacheSet(`upi:obs:${parsed.utr}`, obs, 86400, 3600).catch(() => {})
  }

  if (!targetOrder) {
    return {
      ok: true,
      matched: false,
      reason: `Recorded bank credit ₹${(parsed.amountPaise / 100).toFixed(2)} (UTR ${parsed.utr}). Waiting for matching customer UTR or unambiguous active session.`,
      observationId: obsId,
    }
  }

  const fulfilled = await fulfillPaidOrder(targetOrder.orderId, {
    utr: parsed.utr,
    source: params.channel === 'EMAIL' ? 'BANK_EMAIL_ALERT' : 'BANK_SMS_ALERT',
  })

  return {
    ok: true,
    matched: Boolean(fulfilled),
    reason: fulfilled
      ? `Matched ₹${(parsed.amountPaise / 100).toFixed(2)} (UTR ${parsed.utr}) and unlocked Pro.`
      : 'Match skipped due to duplicate UTR check.',
    order: fulfilled,
    observationId: obsId,
  }
}
