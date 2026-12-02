# 🚀 Deployment Guide - AI Resume Platform

This guide outlines deployment options for the AI Resume platform using Vercel (recommended) or Docker.

---

## 1. Prerequisites & Environment Setup

Ensure you have configured all necessary production environment variables in your deployment platform:

```env
# Database (Supabase PostgreSQL)
DATABASE_URL="postgresql://postgres.[PROJECT_REF]:[PASSWORD]@aws-1-ap-southeast-1.pooler.supabase.com:6543/postgres?pgbouncer=true"
DIRECT_URL="postgresql://postgres.[PROJECT_REF]:[PASSWORD]@aws-1-ap-southeast-1.pooler.supabase.com:5432/postgres"
NEXT_PUBLIC_SUPABASE_URL="https://[PROJECT_REF].supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="your-supabase-anon-key"
SUPABASE_SERVICE_ROLE_KEY="your-supabase-service-role-key"

# Authentication (NextAuth)
NEXTAUTH_URL="https://your-domain.com"
NEXTAUTH_SECRET="generate-a-secure-32-byte-secret"

# OAuth (Google)
GOOGLE_CLIENT_ID="your-google-oauth-client-id"
GOOGLE_CLIENT_SECRET="your-google-oauth-client-secret"

# AI Service (Google Gemini)
GEMINI_API_KEY="your-google-gemini-api-key"

# Payments (Cashfree - ₹9 Pro Plan)
CASHFREE_APP_ID="your-cashfree-app-id"
CASHFREE_SECRET_KEY="your-cashfree-secret-key"
CASHFREE_ENV="PRODUCTION"
```

---

## 2. Option A: Vercel Deployment (Recommended)

Next.js 16 is natively optimized for Vercel:

1. Push your repository to GitHub / GitLab.
2. Import the repository in [Vercel Dashboard](https://vercel.com/new).
3. Set the **Framework Preset** to `Next.js`.
4. Add all environment variables listed above under **Environment Variables**.
5. Set **Build Command** to `npm run build`.
6. Click **Deploy**.

---

## 3. Option B: Docker Container Deployment

To run the application inside Docker:

```bash
# Build the production Docker image
docker build -t ai-resume .

# Run the container mapping port 3000
docker run -d \
  --name ai_resume \
  -p 3000:3000 \
  --env-file .env.production \
  --restart unless-stopped \
  ai-resume
```

Using Docker Compose:

```bash
docker compose up -d --build
```

---

## 4. Database Migrations

Before first launch or after schema modifications, sync your database tables with Prisma:

```bash
npx prisma db push
```

To run offline unit tests prior to deployment:

```bash
node scripts/offline-unit-tests.mjs
```

---

## 5. High-Load Scaling, Monitoring & Spike Runbook

### In-App Resilience Features Already Wired
- **Two-Tier Caching & Anti-Stampede (`src/lib/resilience/cache.ts`)**: Bounded L1 LRU cache + optional Upstash Redis REST (`UPSTASH_REDIS_REST_URL`) with ±15% TTL jitter, single-flight coalescing, and `stale-if-error` fallback.
- **DB Pooling & Read Replicas (`src/lib/supabase.ts`, `src/lib/db.ts`)**: Fail-fast 5s timeouts, circuit breaker protection, Supabase PgBouncer `DATABASE_URL` support, and automatic read routing to `SUPABASE_READ_REPLICA_URL` when configured.
- **Circuit Breakers & Fallbacks (`src/lib/resilience/circuit-breaker.ts`, `src/lib/ai-service.ts`)**: Fast 15s AI timeouts, failover between providers, and rule-based fallback formatting so `/api/ai/*` and `/api/chat` stay available even if an LLM API degrades.
- **Async Background Queue (`src/lib/resilience/queue.ts`)**: Notification endpoints accept `?async=true` (or `FORCE_ASYNC_NOTIFICATIONS=true`) to return `202 Accepted` immediately via Upstash QStash or a bounded local worker with retries and DLQ.
- **Edge Caching & Degradation (`next.config.ts`, `src/proxy.ts`, `/waiting-room`)**: `s-maxage=300, stale-while-revalidate=3600, stale-if-error=86400` on public pages, scanner UA blocking, plus emergency kill-switches (`SHED_NON_CRITICAL_AI=true`, `READ_ONLY_MODE=true`, `WAITING_ROOM_ENABLED=true`).
- **Golden Signals & Readiness**:
  - `GET /api/health` (fast load-balancer check) and `GET /api/health?deep=1` (DB/Redis/breakers/event-loop lag check).
  - `GET /api/metrics` (JSON alert evaluation) and `GET /api/metrics?format=prometheus` protected by `METRICS_AUTH_TOKEN`.

### External Infrastructure Setup Checklist (Provision in Cloud Dashboard)
1. **Cloudflare / Edge CDN**: Point DNS through Cloudflare proxy, enable Auto-Minify/Brotli, WAF bot protection, and edge rate-limiting on `/api/auth/*` and `/api/ai/*`.
2. **Database Connection Pooling & Read Replica**: Use Supabase Transaction Pooler (`port 6543`) for `DATABASE_URL`; add a Supabase Read Replica and set `SUPABASE_READ_REPLICA_URL` under high read volume.
3. **Redis & Async Queue**: Provision Upstash Redis + QStash and add `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `QSTASH_TOKEN`, and `QSTASH_CURRENT_SIGNING_KEY`.
4. **Alerts**: Scrape `/api/metrics?format=prometheus` with Grafana Cloud / Better Stack / Datadog, alerting on `p95 > 800ms` (crit `1500ms`), `5xx > 0.5%` (crit `2%`), memory `> 80%`, or event-loop lag `> 50ms`.

### Pre-Launch Load Testing
```bash
# Built-in zero-dependency spike simulator:
node scripts/load-test-runner.mjs --mode=spike --url=https://staging.yourdomain.com

# Full k6 suite against staging:
k6 run -e BASE_URL=https://staging.yourdomain.com -e PROFILE=spike scripts/load-test-k6.js
```
