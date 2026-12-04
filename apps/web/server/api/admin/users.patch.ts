import { z } from 'zod'
import { requireAdminUser } from '../../utils/auth'
import { getSupabaseAdmin } from '../../utils/supabase'

const patchUserSchema = z.object({
  email: z.string().email(),
  isPaid: z.boolean().optional(),
  submittedUtr: z.string().trim().max(24).nullable().optional(),
  leaderboardOptIn: z.boolean().optional(),
  targetScore: z.number().int().min(0).max(360).optional(),
})

export default defineEventHandler(async (event) => {
  await requireAdminUser(event)

  const body = await readBody(event)
  const parsed = patchUserSchema.safeParse(body)
  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: parsed.error.issues[0]?.message || 'Invalid user update payload.',
    })
  }

  const email = parsed.data.email.trim().toLowerCase()
  const updates: Record<string, unknown> = {}

  if (parsed.data.isPaid !== undefined) {
    updates.is_paid = parsed.data.isPaid
    updates.paid_at = parsed.data.isPaid ? new Date().toISOString() : null
  }
  if (parsed.data.submittedUtr !== undefined) {
    updates.submitted_utr = parsed.data.submittedUtr || null
  }
  if (parsed.data.leaderboardOptIn !== undefined) {
    updates.leaderboard_opt_in = parsed.data.leaderboardOptIn
  }
  if (parsed.data.targetScore !== undefined) {
    updates.target_score = parsed.data.targetScore
  }

  if (Object.keys(updates).length === 0) {
    return { ok: true }
  }

  const supabase = getSupabaseAdmin()
  const { error } = await supabase
    .from('users')
    .update(updates)
    .eq('email', email)

  if (error) {
    throw createError({ statusCode: 500, statusMessage: `Failed updating user: ${error.message}` })
  }

  return { ok: true, email }
})
