import { createClient, type SupabaseClient } from '@supabase/supabase-js'

let cachedClient: SupabaseClient | null = null
let cachedKeySignature = ''

export function getSupabaseAdmin(): SupabaseClient {
  const config = useRuntimeConfig()
  const url = config.supabaseUrl?.trim()
  const serviceKey = config.supabaseServiceRoleKey?.trim()

  if (!url || !serviceKey) {
    throw createError({
      statusCode: 500,
      statusMessage: 'Supabase server configuration missing (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY).',
    })
  }

  const signature = `${url}:${serviceKey.slice(0, 12)}`
  if (!cachedClient || cachedKeySignature !== signature) {
    cachedClient = createClient(url, serviceKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    })
    cachedKeySignature = signature
  }

  return cachedClient
}
