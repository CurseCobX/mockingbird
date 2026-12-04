import type { H3Event } from 'h3'
import { getSupabaseAdmin } from './supabase'

export interface DbUserRow {
  email: string
  name: string | null
  avatar_url: string | null
  is_paid: boolean
  submitted_utr: string | null
  paid_at: string | null
  target_score: number
  preferred_cbt_theme: string
  leaderboard_opt_in: boolean
  created_at?: string
}

export interface AuthContext {
  authenticated: boolean
  user: DbUserRow | null
  isPaid: boolean
  isAdmin: boolean
  adminUnlocked: boolean
  hasAccess: boolean
}

export function getAdminEmailSet(): Set<string> {
  const raw = useRuntimeConfig().adminEmails || ''
  return new Set(
    raw
      .split(',')
      .map(s => s.trim().toLowerCase())
      .filter(Boolean),
  )
}

export function isAdminEmail(email?: string | null): boolean {
  if (!email) return false
  return getAdminEmailSet().has(email.trim().toLowerCase())
}

export async function getAuthContext(event: H3Event): Promise<AuthContext> {
  if (event.context._mockingbirdAuth) {
    return event.context._mockingbirdAuth as AuthContext
  }

  const session = await getUserSession(event)
  const sessionEmail = typeof session?.user?.email === 'string'
    ? session.user.email.trim().toLowerCase()
    : ''

  if (!sessionEmail) {
    const empty: AuthContext = {
      authenticated: false,
      user: null,
      isPaid: false,
      isAdmin: false,
      adminUnlocked: false,
      hasAccess: false,
    }
    event.context._mockingbirdAuth = empty
    return empty
  }

  const adminByEmail = isAdminEmail(sessionEmail)
  const adminUnlocked = Boolean((session?.user as { adminUnlocked?: boolean } | undefined)?.adminUnlocked)
  const supabase = getSupabaseAdmin()

  const { data: dbUser, error } = await supabase
    .from('users')
    .select('email, name, avatar_url, is_paid, submitted_utr, paid_at, target_score, preferred_cbt_theme, leaderboard_opt_in')
    .eq('email', sessionEmail)
    .maybeSingle()

  if (error) {
    throw createError({
      statusCode: 500,
      statusMessage: `Failed to verify user record: ${error.message}`,
    })
  }

  const resolvedUser: DbUserRow = dbUser ?? {
    email: sessionEmail,
    name: typeof session.user?.name === 'string' ? session.user.name : null,
    avatar_url: typeof session.user?.avatarUrl === 'string' ? session.user.avatarUrl : null,
    is_paid: false,
    submitted_utr: null,
    paid_at: null,
    target_score: 200,
    preferred_cbt_theme: 'nta',
    leaderboard_opt_in: false,
  }

  const isPaid = Boolean(resolvedUser.is_paid)
  const ctx: AuthContext = {
    authenticated: true,
    user: resolvedUser,
    isPaid,
    isAdmin: adminUnlocked,
    adminUnlocked,
    hasAccess: isPaid || adminByEmail || adminUnlocked,
  }
  event.context._mockingbirdAuth = ctx
  return ctx
}

export async function requireAuthenticatedUser(event: H3Event): Promise<AuthContext & { user: DbUserRow }> {
  const ctx = await getAuthContext(event)
  if (!ctx.authenticated || !ctx.user) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Authentication required. Please sign in with Google.',
    })
  }
  return ctx as AuthContext & { user: DbUserRow }
}

export async function requirePaidUser(event: H3Event): Promise<AuthContext & { user: DbUserRow }> {
  const ctx = await requireAuthenticatedUser(event)
  if (!ctx.hasAccess) {
    throw createError({
      statusCode: 403,
      statusMessage: 'Paid access required. Complete verification on /unlock.',
    })
  }
  return ctx
}

const ASSET_ACCESS_CACHE_TTL_MS = 60_000
const assetAccessCache = new Map<string, { hasAccess: boolean, expiresAt: number }>()

/**
 * Fast-path paid check for high-volume immutable test PNG asset reads:
 * always verifies the signed HTTP-only session cookie first, then caches the
 * DB access lookup for 60s per warm container to avoid 100+ redundant DB round-trips.
 */
export async function requirePaidUserForAsset(event: H3Event): Promise<string> {
  const session = await getUserSession(event)
  const sessionEmail = typeof session?.user?.email === 'string'
    ? session.user.email.trim().toLowerCase()
    : ''

  if (!sessionEmail) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Authentication required. Please sign in with Google.',
    })
  }

  const adminUnlocked = Boolean((session?.user as { adminUnlocked?: boolean } | undefined)?.adminUnlocked)
  if (adminUnlocked || isAdminEmail(sessionEmail)) {
    return sessionEmail
  }

  const now = Date.now()
  const cached = assetAccessCache.get(sessionEmail)
  if (cached && cached.expiresAt > now) {
    if (!cached.hasAccess) {
      throw createError({
        statusCode: 403,
        statusMessage: 'Paid access required. Complete verification on /unlock.',
      })
    }
    return sessionEmail
  }

  const ctx = await requirePaidUser(event)
  if (assetAccessCache.size > 2000) {
    assetAccessCache.clear()
  }
  assetAccessCache.set(sessionEmail, {
    hasAccess: ctx.hasAccess,
    expiresAt: now + ASSET_ACCESS_CACHE_TTL_MS,
  })
  return sessionEmail
}

export async function requireAdminUser(event: H3Event): Promise<AuthContext & { user: DbUserRow }> {
  const ctx = await requireAuthenticatedUser(event)
  if (!ctx.adminUnlocked) {
    throw createError({
      statusCode: 403,
      statusMessage: 'Admin console is locked. Enter the admin passcode to continue.',
    })
  }
  return ctx
}
