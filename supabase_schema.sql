-- ==============================================================================
-- ResumeAI - Supabase PostgreSQL Database Schema
-- Run this script in your Supabase SQL Editor:
-- https://supabase.com/dashboard/project/evhntzzivggxpqzoeqwp/sql/new
-- ==============================================================================

-- 1. USERS TABLE
CREATE TABLE IF NOT EXISTS public."User" (
  "id" TEXT PRIMARY KEY,
  "name" TEXT,
  "email" TEXT UNIQUE,
  "emailVerified" TIMESTAMPTZ,
  "phone" TEXT UNIQUE,
  "phoneVerified" TIMESTAMPTZ,
  "image" TEXT,
  "passwordHash" TEXT,
  "plan" TEXT NOT NULL DEFAULT 'FREE',
  "role" TEXT NOT NULL DEFAULT 'USER',
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS "idx_user_email" ON public."User"("email");
CREATE INDEX IF NOT EXISTS "idx_user_phone" ON public."User"("phone");

-- 2. RESUMES & PORTFOLIOS TABLE
CREATE TABLE IF NOT EXISTS public."Resume" (
  "id" TEXT PRIMARY KEY,
  "userId" TEXT NOT NULL REFERENCES public."User"("id") ON DELETE CASCADE,
  "title" TEXT NOT NULL DEFAULT 'My Resume',
  "template" TEXT NOT NULL DEFAULT 'default_v1',
  "templateSettings" JSONB DEFAULT '{}'::jsonb,
  "personalInfo" JSONB DEFAULT '{}'::jsonb,
  "experiences" JSONB DEFAULT '[]'::jsonb,
  "education" JSONB DEFAULT '[]'::jsonb,
  "skills" JSONB DEFAULT '[]'::jsonb,
  "projects" JSONB DEFAULT '[]'::jsonb,
  "isPublic" BOOLEAN NOT NULL DEFAULT FALSE,
  "shareToken" TEXT UNIQUE,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS "idx_resume_userId" ON public."Resume"("userId");
CREATE INDEX IF NOT EXISTS "idx_resume_userId_updatedAt" ON public."Resume"("userId", "updatedAt" DESC);
CREATE INDEX IF NOT EXISTS "idx_resume_shareToken" ON public."Resume"("shareToken");

-- 3. PAYMENTS & SUBSCRIPTIONS TABLE (₹9 INR Pro Orders)
CREATE TABLE IF NOT EXISTS public."Payment" (
  "id" TEXT PRIMARY KEY,
  "userId" TEXT NOT NULL REFERENCES public."User"("id") ON DELETE CASCADE,
  "orderId" TEXT UNIQUE NOT NULL,
  "paymentId" TEXT UNIQUE,
  "amount" INTEGER NOT NULL DEFAULT 9,
  "currency" TEXT NOT NULL DEFAULT 'INR',
  "status" TEXT NOT NULL DEFAULT 'SUCCESS',
  "method" TEXT,
  "invoiceNumber" TEXT UNIQUE NOT NULL,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS "idx_payment_userId" ON public."Payment"("userId");
CREATE INDEX IF NOT EXISTS "idx_payment_paymentId" ON public."Payment"("paymentId");
CREATE INDEX IF NOT EXISTS "idx_payment_status_createdAt" ON public."Payment"("status", "createdAt" DESC);

-- 4. NOTIFICATION AUDIT LOG (Email & WhatsApp dispatch history)
CREATE TABLE IF NOT EXISTS public."NotificationLog" (
  "id" TEXT PRIMARY KEY,
  "userId" TEXT REFERENCES public."User"("id") ON DELETE SET NULL,
  "type" TEXT NOT NULL,
  "recipient" TEXT NOT NULL,
  "status" TEXT NOT NULL,
  "payload" JSONB,
  "sentAt" TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS "idx_notification_userId" ON public."NotificationLog"("userId");
CREATE INDEX IF NOT EXISTS "idx_notification_recipient" ON public."NotificationLog"("recipient");

-- 5. NEXTAUTH ACCOUNTS (OAuth: Google, GitHub)
CREATE TABLE IF NOT EXISTS public."Account" (
  "id" TEXT PRIMARY KEY,
  "userId" TEXT NOT NULL REFERENCES public."User"("id") ON DELETE CASCADE,
  "type" TEXT NOT NULL,
  "provider" TEXT NOT NULL,
  "providerAccountId" TEXT NOT NULL,
  "refresh_token" TEXT,
  "access_token" TEXT,
  "expires_at" INTEGER,
  "token_type" TEXT,
  "scope" TEXT,
  "id_token" TEXT,
  "session_state" TEXT,
  CONSTRAINT "uq_provider_account" UNIQUE ("provider", "providerAccountId")
);

CREATE INDEX IF NOT EXISTS "idx_account_userId" ON public."Account"("userId");

-- 6. NEXTAUTH SESSIONS & VERIFICATION TOKENS
CREATE TABLE IF NOT EXISTS public."Session" (
  "id" TEXT PRIMARY KEY,
  "sessionToken" TEXT UNIQUE NOT NULL,
  "userId" TEXT NOT NULL REFERENCES public."User"("id") ON DELETE CASCADE,
  "expires" TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS "idx_session_userId" ON public."Session"("userId");

CREATE TABLE IF NOT EXISTS public."VerificationToken" (
  "identifier" TEXT NOT NULL,
  "token" TEXT UNIQUE NOT NULL,
  "expires" TIMESTAMPTZ NOT NULL,
  CONSTRAINT "uq_identifier_token" UNIQUE ("identifier", "token")
);

-- ==============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- Allows secure read/write via PostgREST with Publishable and Service Role keys
-- ==============================================================================
ALTER TABLE public."User" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Resume" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Payment" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."NotificationLog" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Account" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Session" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."VerificationToken" ENABLE ROW LEVEL SECURITY;

-- Allow full access to server / client operations (controlled by backend Next.js API layer)
DROP POLICY IF EXISTS "Enable all access for User" ON public."User";
CREATE POLICY "Enable all access for User" ON public."User" FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Enable all access for Resume" ON public."Resume";
CREATE POLICY "Enable all access for Resume" ON public."Resume" FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Enable all access for Payment" ON public."Payment";
CREATE POLICY "Enable all access for Payment" ON public."Payment" FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Enable all access for NotificationLog" ON public."NotificationLog";
CREATE POLICY "Enable all access for NotificationLog" ON public."NotificationLog" FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Enable all access for Account" ON public."Account";
CREATE POLICY "Enable all access for Account" ON public."Account" FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Enable all access for Session" ON public."Session";
CREATE POLICY "Enable all access for Session" ON public."Session" FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Enable all access for VerificationToken" ON public."VerificationToken";
CREATE POLICY "Enable all access for VerificationToken" ON public."VerificationToken" FOR ALL USING (true) WITH CHECK (true);
