/**
 * Cryptographic Password Security & At-Rest Encryption Module (Ring 0)
 *
 * Implements 3-layer Defense-in-Depth for user credentials:
 *   Layer 1: Server-side HMAC-SHA256 Pepper pre-hashing (eliminates 72-byte bcrypt limit & rainbow tables)
 *   Layer 2: Salted Adaptive bcrypt hashing (cost factor 12)
 *   Layer 3: AES-256-GCM Authenticated Envelope Encryption at rest (`enc:v1:<iv>:<tag>:<cipher>`)
 *
 * Even if the database or backup JSON file is compromised, attackers only obtain
 * AES-256-GCM ciphertext and cannot mount offline GPU cracking without the server master key.
 */

import crypto from 'crypto'
import bcrypt from 'bcryptjs'

const BCRYPT_COST_FACTOR = 12
const ENCRYPTED_PREFIX = 'enc:v1:'
const CIPHER_ALGO = 'aes-256-gcm'

/**
 * Derive a deterministic 32-byte encryption key and separate pepper key from server environment secrets.
 */
function getServerMasterSecret(): string {
  const secret =
    process.env.PASSWORD_ENCRYPTION_KEY ||
    process.env.NEXTAUTH_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!secret) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('CRITICAL SECURITY ERROR: No encryption secret configured in production.')
    }
    return 'kernelcv-local-dev-master-key-change-in-production'
  }
  return secret.trim()
}

function getEncryptionKey(): Buffer {
  // Domain-separated HKDF-like SHA-256 derivation for AES-256-GCM key
  return crypto
    .createHash('sha256')
    .update(`kernelcv:aes-key:v1:${getServerMasterSecret()}`)
    .digest()
}

function getPasswordPepper(): string {
  // Separate domain-separated pepper key so encryption key != pepper key
  return crypto
    .createHash('sha256')
    .update(`kernelcv:pepper:v1:${getServerMasterSecret()}`)
    .digest('hex')
}

/**
 * Pre-hash password with server pepper using HMAC-SHA256.
 * Prevents bcrypt's silent 72-byte password truncation vulnerability.
 */
function pepperPassword(plainPassword: string): string {
  return crypto
    .createHmac('sha256', getPasswordPepper())
    .update(plainPassword.normalize('NFKC'))
    .digest('base64')
}

/**
 * Encrypt arbitrary sensitive string at rest using AES-256-GCM.
 * Returns format: `enc:v1:<iv_b64url>:<authTag_b64url>:<ciphertext_b64url>`
 */
export function encryptAtRest(plaintext: string): string {
  const key = getEncryptionKey()
  const iv = crypto.randomBytes(12) // 96-bit NIST-recommended IV for GCM
  const cipher = crypto.createCipheriv(CIPHER_ALGO, key, iv)

  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()])
  const authTag = cipher.getAuthTag()

  return `${ENCRYPTED_PREFIX}${iv.toString('base64url')}:${authTag.toString('base64url')}:${encrypted.toString('base64url')}`
}

/**
 * Decrypt AES-256-GCM envelope ciphertext produced by `encryptAtRest`.
 * Verifies authentication tag to guarantee confidentiality and tamper resistance.
 */
export function decryptAtRest(payload: string): string {
  if (!payload.startsWith(ENCRYPTED_PREFIX)) {
    throw new Error('Invalid encrypted payload format')
  }

  const body = payload.slice(ENCRYPTED_PREFIX.length)
  const parts = body.split(':')
  if (parts.length !== 3) {
    throw new Error('Malformed encrypted payload segments')
  }

  const [ivB64, tagB64, cipherB64] = parts
  const key = getEncryptionKey()
  const iv = Buffer.from(ivB64, 'base64url')
  const authTag = Buffer.from(tagB64, 'base64url')
  const ciphertext = Buffer.from(cipherB64, 'base64url')

  const decipher = crypto.createDecipheriv(CIPHER_ALGO, key, iv)
  decipher.setAuthTag(authTag)

  const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()])
  return decrypted.toString('utf8')
}

/**
 * Hash AND encrypt a user password for database storage.
 * 1. HMAC-SHA256 peppering (handles any length up to 128+ chars securely)
 * 2. Salted bcrypt hashing (cost factor 12)
 * 3. AES-256-GCM encryption at rest (`enc:v1:...`)
 */
export async function hashAndEncryptPassword(plainPassword: string): Promise<string> {
  if (!plainPassword || typeof plainPassword !== 'string') {
    throw new Error('Password must be a non-empty string')
  }

  const peppered = pepperPassword(plainPassword)
  const bcryptHash = await bcrypt.hash(peppered, BCRYPT_COST_FACTOR)
  return encryptAtRest(bcryptHash)
}

/**
 * Verify a candidate plaintext password against a stored password credential.
 * Supports:
 *   - Encrypted peppered bcrypt hashes (`enc:v1:...`)
 *   - Legacy raw bcrypt hashes (`$2a$...`, `$2b$...`, `$2y$...`) for seamless zero-downtime migration
 */
export async function verifyEncryptedPassword(
  plainPassword: string,
  storedCredential: string | null | undefined
): Promise<boolean> {
  if (!plainPassword || !storedCredential || typeof plainPassword !== 'string') {
    return false
  }

  try {
    // 1. Modern 3-layer format: AES-256-GCM(bcrypt(HMAC-SHA256(password)))
    if (storedCredential.startsWith(ENCRYPTED_PREFIX)) {
      const decryptedBcryptHash = decryptAtRest(storedCredential)
      const peppered = pepperPassword(plainPassword)
      return await bcrypt.compare(peppered, decryptedBcryptHash)
    }

    // 2. Legacy plain bcrypt fallback ($2a$ / $2b$ / $2y$)
    if (/^\$2[aby]\$\d{2}\$/.test(storedCredential)) {
      return await bcrypt.compare(plainPassword, storedCredential)
    }

    return false
  } catch {
    return false
  }
}

/**
 * Returns true if the stored credential uses a legacy hash format and should be
 * transparently re-encrypted to `enc:v1:...` upon successful login.
 */
export function needsPasswordRehash(storedCredential: string | null | undefined): boolean {
  if (!storedCredential) return false
  return !storedCredential.startsWith(ENCRYPTED_PREFIX)
}

/**
 * Constant-time string equality check to prevent timing side-channel attacks.
 */
export function timingSafeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8')
  const bufB = Buffer.from(b, 'utf8')
  if (bufA.length !== bufB.length) {
    // Run dummy compare to keep execution timing uniform
    crypto.timingSafeEqual(bufA, bufA)
    return false
  }
  return crypto.timingSafeEqual(bufA, bufB)
}
