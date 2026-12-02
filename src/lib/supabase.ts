import { createClient, SupabaseClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL
const supabaseReadReplicaUrl = process.env.SUPABASE_READ_REPLICA_URL?.trim()
const supabaseAnonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.SUPABASE_ANON_KEY ||
  process.env.SUPABASE_PUBLISHABLE_KEY
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY
const supabaseReadKey = process.env.SUPABASE_READ_REPLICA_KEY?.trim()

const DEFAULT_DB_TIMEOUT_MS = Number(process.env.DB_QUERY_TIMEOUT_MS || 5000)

// Singleton instances attached to globalThis for Next.js reload cycles
const globalForSupabase = globalThis as unknown as {
  __kernelCvSupabaseAdmin?: SupabaseClient | null
  __kernelCvSupabaseRead?: SupabaseClient | null
  __kernelCvSupabaseClient?: SupabaseClient | null
}

function createTimeoutFetch(timeoutMs: number): typeof fetch {
  return (input, init) => {
    const signal = init?.signal
      ? AbortSignal.any([init.signal, AbortSignal.timeout(timeoutMs)])
      : AbortSignal.timeout(timeoutMs)
    return fetch(input, { ...init, signal })
  }
}

/**
 * Returns true if Supabase URL and keys are configured in environment.
 */
export function isSupabaseConfigured(): boolean {
  return Boolean(supabaseUrl && (supabaseServiceKey || supabaseAnonKey))
}

/**
 * Returns true when a dedicated Supabase Read Replica URL is configured.
 */
export function isReadReplicaConfigured(): boolean {
  return Boolean(
    supabaseReadReplicaUrl &&
      !supabaseReadReplicaUrl.startsWith('your-') &&
      !supabaseReadReplicaUrl.includes('[PROJECT_REF]')
  )
}

/**
 * Privileged server-side Supabase write client (fail-fast timeout + bypasses RLS for server sync).
 */
export function getSupabaseAdmin(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null

  if (!globalForSupabase.__kernelCvSupabaseAdmin) {
    const key = supabaseServiceKey || supabaseAnonKey!
    globalForSupabase.__kernelCvSupabaseAdmin = createClient(supabaseUrl!, key, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
      global: {
        fetch: createTimeoutFetch(DEFAULT_DB_TIMEOUT_MS),
      },
    })
  }

  return globalForSupabase.__kernelCvSupabaseAdmin
}

/**
 * Read-only Supabase client targeting SUPABASE_READ_REPLICA_URL when configured,
 * falling back cleanly to the primary admin client.
 */
export function getSupabaseReadClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null

  if (isReadReplicaConfigured()) {
    if (!globalForSupabase.__kernelCvSupabaseRead) {
      const key = supabaseReadKey || supabaseServiceKey || supabaseAnonKey!
      globalForSupabase.__kernelCvSupabaseRead = createClient(supabaseReadReplicaUrl!, key, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
        global: {
          fetch: createTimeoutFetch(DEFAULT_DB_TIMEOUT_MS),
        },
      })
    }
    return globalForSupabase.__kernelCvSupabaseRead
  }

  return getSupabaseAdmin()
}

/**
 * Standard Supabase client for client-side or anon operations.
 */
export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null

  if (!globalForSupabase.__kernelCvSupabaseClient) {
    const key = supabaseAnonKey || supabaseServiceKey!
    globalForSupabase.__kernelCvSupabaseClient = createClient(supabaseUrl!, key, {
      global: {
        fetch: createTimeoutFetch(DEFAULT_DB_TIMEOUT_MS),
      },
    })
  }

  return globalForSupabase.__kernelCvSupabaseClient
}
