import { z } from 'zod'
import { requirePaidUser } from '../../utils/auth'
import { getSupabaseAdmin } from '../../utils/supabase'

const preferencesSchema = z.object({
  targetScore: z.number().int().min(0).max(360).optional(),
  preferredCbtTheme: z.enum(['nta', 'apple_glass', 'gay_ui', 'allen', 'fiitjee', 'default']).optional(),
  leaderboardOptIn: z.boolean().optional(),
})

export default defineEventHandler(async (event) => {
  const { user } = await requirePaidUser(event)
  const body = await readBody(event)
  const parsed = preferencesSchema.safeParse(body)

  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: parsed.error.issues[0]?.message || 'Invalid preferences.',
    })
  }

  const updates: Record<string, unknown> = {}
  if (parsed.data.targetScore !== undefined) updates.target_score = parsed.data.targetScore
  if (parsed.data.preferredCbtTheme !== undefined) updates.preferred_cbt_theme = parsed.data.preferredCbtTheme
  if (parsed.data.leaderboardOptIn !== undefined) updates.leaderboard_opt_in = parsed.data.leaderboardOptIn

  if (Object.keys(updates).length === 0) {
    return { ok: true }
  }

  const supabase = getSupabaseAdmin()
  const { error } = await supabase
    .from('users')
    .update(updates)
    .eq('email', user.email)

  if (error) {
    throw createError({
      statusCode: 500,
      statusMessage: `Failed to update preferences: ${error.message}`,
    })
  }

  return { ok: true, ...parsed.data }
})
