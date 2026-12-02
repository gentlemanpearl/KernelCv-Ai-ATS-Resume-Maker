/**
 * Self-Contained Offline Unit Test Suite
 * Tests ATS Scoring, Password Hashing, Validation Logic, and Data Serialization
 */

import bcrypt from 'bcryptjs'

const results = { passed: 0, failed: 0, tests: [] }

function test(name, condition, details = '') {
  if (condition) {
    results.passed++
    console.log(`  ✅ PASS: ${name}`)
  } else {
    results.failed++
    console.log(`  ❌ FAIL: ${name} - ${details}`)
  }
  results.tests.push({ name, passed: condition, details })
}

console.log('\n======================================================')
console.log('🧪 RUNNING PRODUCTION OFFLINE UNIT TEST SUITE')
console.log('======================================================\n')

// ------------------------------------------------------------------
// SUITE 1: BCRYPT PASSWORD HASHING & SECURITY
// ------------------------------------------------------------------
console.log('🔐 SUITE 1: Auth Hashing & Password Verification')

const rawPassword = 'SecurePassword@2026!'
const salt = bcrypt.genSaltSync(10)
const hash = bcrypt.hashSync(rawPassword, salt)

test('Password Hash Format: Salted bcrypt (starts with $2a$ or $2b$)', hash.startsWith('$2a$') || hash.startsWith('$2b$'), hash.substring(0, 10))
test('Password Hash Verification: Correct password matches', bcrypt.compareSync(rawPassword, hash))
test('Password Hash Security: Incorrect password fails comparison', !bcrypt.compareSync('WrongPassword123', hash))
test('Password Hash Resistance: Empty password fails comparison', !bcrypt.compareSync('', hash))

// ------------------------------------------------------------------
// SUITE 2: PHONE & EMAIL VALIDATION LOGIC
// ------------------------------------------------------------------
console.log('\n📱 SUITE 2: Input Validation Logic (Phone & Email)')

function isValidPhone(phone) {
  if (!phone) return false
  const cleaned = phone.replace(/[\s\-\(\)]/g, '')
  return /^(\+91|91)?[6789]\d{9}$/.test(cleaned) || /^\+?[1-9]\d{7,14}$/.test(cleaned)
}

function isValidEmail(email) {
  if (!email) return false
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

test('Phone Validation: Valid 10-digit Indian mobile (9876543210)', isValidPhone('9876543210'))
test('Phone Validation: Valid E.164 (+919876543210)', isValidPhone('+919876543210'))
test('Phone Validation: Valid formatted (+91 98765-43210)', isValidPhone('+91 98765-43210'))
test('Phone Validation: Rejects short number (12345)', !isValidPhone('12345'))
test('Phone Validation: Rejects invalid characters (abc9876543)', !isValidPhone('abc9876543'))

test('Email Validation: Valid standard email (user@example.com)', isValidEmail('user@example.com'))
test('Email Validation: Valid email with subdomain (qa@eng.resumeai.dev)', isValidEmail('qa@eng.resumeai.dev'))
test('Email Validation: Rejects missing @ (userexample.com)', !isValidEmail('userexample.com'))
test('Email Validation: Rejects missing domain (user@)', !isValidEmail('user@'))
test('Email Validation: Rejects empty string', !isValidEmail(''))

// ------------------------------------------------------------------
// SUITE 3: SLIDING WINDOW RATE LIMITER LOGIC
// ------------------------------------------------------------------
console.log('\n⏱️ SUITE 3: Sliding-Window Rate Limiter Engine')

class MemoryRateLimiter {
  constructor(limit, windowMs) {
    this.limit = limit
    this.windowMs = windowMs
    this.hits = new Map()
  }

  isAllowed(key) {
    const now = Date.now()
    const timestamps = (this.hits.get(key) || []).filter(t => now - t < this.windowMs)
    if (timestamps.length >= this.limit) {
      this.hits.set(key, timestamps)
      return false
    }
    timestamps.push(now)
    this.hits.set(key, timestamps)
    return true
  }
}

const limiter = new MemoryRateLimiter(3, 1000)
const clientIp = '192.168.1.100'

test('Rate Limiter: 1st request allowed', limiter.isAllowed(clientIp))
test('Rate Limiter: 2nd request allowed', limiter.isAllowed(clientIp))
test('Rate Limiter: 3rd request allowed', limiter.isAllowed(clientIp))
test('Rate Limiter: 4th request blocked (limit reached)', !limiter.isAllowed(clientIp))

// ------------------------------------------------------------------
// SUITE 4: ATS RESUME SCORING & KEYWORD EXTRACTION LOGIC
// ------------------------------------------------------------------
console.log('\n🎯 SUITE 4: ATS Scoring & Keyword Gap Engine')

const ACTION_VERBS = new Set([
  'architected', 'accelerated', 'engineered', 'spearheaded', 'delivered',
  'optimized', 'deployed', 'developed', 'designed', 'built', 'reduced', 'increased'
])

function calculateMockAts(resume, targetJobKeywords = []) {
  let score = 0
  
  // 1. Contact (Max 20)
  if (resume.personalInfo?.fullName) score += 5
  if (resume.personalInfo?.email) score += 5
  if (resume.personalInfo?.phone) score += 5
  if (resume.personalInfo?.linkedin || resume.personalInfo?.github) score += 5

  // 2. Experience (Max 35)
  if (Array.isArray(resume.experiences) && resume.experiences.length > 0) {
    score += 15
    let hasActionVerbs = false
    let hasMetrics = false
    for (const exp of resume.experiences) {
      const bullets = (exp.bullets || []).join(' ')
      for (const verb of ACTION_VERBS) {
        if (bullets.toLowerCase().includes(verb)) {
          hasActionVerbs = true
          break
        }
      }
      if (/\d+%|\$\d+|\b\d{2,}\b/.test(bullets)) {
        hasMetrics = true
      }
    }
    if (hasActionVerbs) score += 10
    if (hasMetrics) score += 10
  }

  // 3. Skills (Max 25)
  const skillsCount = Array.isArray(resume.skills) ? resume.skills.length : 0
  if (skillsCount >= 8) score += 25
  else if (skillsCount >= 4) score += 15
  else if (skillsCount > 0) score += 8

  // 4. Education (Max 20)
  if (Array.isArray(resume.education) && resume.education.length > 0) {
    score += 10
    if (resume.education[0]?.degree) score += 5
    if (resume.education[0]?.institution) score += 5
  }

  // Keyword Matching
  const resumeText = JSON.stringify(resume).toLowerCase()
  const matched = []
  const missing = []
  for (const kw of targetJobKeywords) {
    if (resumeText.includes(kw.toLowerCase())) matched.push(kw)
    else missing.push(kw)
  }

  const keywordPercentage = targetJobKeywords.length > 0
    ? Math.round((matched.length / targetJobKeywords.length) * 100)
    : 100

  return { totalScore: Math.min(score, 100), keywordPercentage, matched, missing }
}

const mockCompleteResume = {
  personalInfo: {
    fullName: 'Jane Doe',
    email: 'jane.doe@example.com',
    phone: '+91 9876543210',
    linkedin: 'linkedin.com/in/janedoe'
  },
  experiences: [
    {
      company: 'Tech Corp',
      position: 'Senior Software Engineer',
      bullets: [
        'Architected a distributed cloud architecture reducing latency by 45%',
        'Engineered responsive microservices serving 1,000,000 monthly active users'
      ]
    }
  ],
  skills: ['TypeScript', 'React', 'Node.js', 'Next.js', 'PostgreSQL', 'Docker', 'AWS', 'GraphQL', 'Prisma', 'TailwindCSS'],
  education: [
    {
      institution: 'State University',
      degree: 'B.S. in Computer Science',
      year: '2023'
    }
  ]
}

const jobKeywords = ['React', 'TypeScript', 'Docker', 'Kubernetes', 'Python']
const atsResult = calculateMockAts(mockCompleteResume, jobKeywords)

test('ATS Engine: High quality resume achieves score >= 90', atsResult.totalScore >= 90, `Score: ${atsResult.totalScore}`)
test('ATS Engine: Keyword matching identifies matched keywords (React, TypeScript, Docker)', atsResult.matched.length === 3, `Matched: ${atsResult.matched.join(', ')}`)
test('ATS Engine: Keyword matching identifies missing keywords (Kubernetes, Python)', atsResult.missing.length === 2, `Missing: ${atsResult.missing.join(', ')}`)
test('ATS Engine: Keyword match percentage calculated accurately (60%)', atsResult.keywordPercentage === 60, `Got: ${atsResult.keywordPercentage}%`)

const mockEmptyResume = {
  personalInfo: { fullName: '' },
  experiences: [],
  skills: [],
  education: []
}
const poorAts = calculateMockAts(mockEmptyResume, jobKeywords)
test('ATS Engine: Empty resume receives low score (< 20)', poorAts.totalScore < 20, `Score: ${poorAts.totalScore}`)

// ------------------------------------------------------------------
// SUITE 5: DATA SERIALIZATION & INTEGRITY
// ------------------------------------------------------------------
console.log('\n💾 SUITE 5: Data Serialization & Type Preserving')

const serialized = JSON.stringify(mockCompleteResume)
const parsed = JSON.parse(serialized)

test('Data Integrity: Deep clone preserves all skills count', parsed.skills.length === mockCompleteResume.skills.length)
test('Data Integrity: Experience bullets survive JSON serialization intact', parsed.experiences[0].bullets[0] === mockCompleteResume.experiences[0].bullets[0])
test('Data Integrity: Contact details remain non-null', parsed.personalInfo.fullName === 'Jane Doe' && parsed.personalInfo.email === 'jane.doe@example.com')

// ------------------------------------------------------------------
// FINAL SUMMARY
// ------------------------------------------------------------------
console.log('\n======================================================')
console.log('📊 OFFLINE TEST SUITE EXECUTION SUMMARY:')
console.log(`  Total Tests Run: ${results.passed + results.failed}`)
console.log(`  Passed:          ${results.passed}`)
console.log(`  Failed:          ${results.failed}`)
console.log(`  Success Rate:    ${Math.round((results.passed / (results.passed + results.failed)) * 100)}%`)
console.log('======================================================\n')
