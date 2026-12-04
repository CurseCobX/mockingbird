import { z } from 'zod'
import { requireAuthenticatedUser } from '../../utils/auth'
import { getSupabaseAdmin } from '../../utils/supabase'

const submitUtrSchema = z.object({
  utr: z
    .string()
    .trim()
    .regex(/^\d{12}$/, 'UTR must be a valid 12-digit UPI reference number.'),
})

export default defineEventHandler(async (event) => {
  const { user, hasAccess } = await requireAuthenticatedUser(event)

  if (hasAccess) {
    return {
      ok: true,
      alreadyUnlocked: true,
      submittedUtr: user.submitted_utr,
    }
  }

  const body = await readBody(event)
  const parsed = submitUtrSchema.safeParse(body)
  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: parsed.error.issues[0]?.message || 'Invalid 12-digit UTR.',
    })
  }

  const { utr } = parsed.data
  const supabase = getSupabaseAdmin()

  // Reject duplicate UTRs submitted by any other account
  const { data: existingOwner, error: lookupError } = await supabase
    .from('users')
    .select('email')
    .eq('submitted_utr', utr)
    .maybeSingle()

  if (lookupError) {
    throw createError({
      statusCode: 500,
      statusMessage: `Failed to check UTR uniqueness: ${lookupError.message}`,
    })
  }

  if (existingOwner && existingOwner.email !== user.email) {
    throw createError({
      statusCode: 409,
      statusMessage: 'This UTR has already been submitted by another account.',
    })
  }

  const { error: updateError } = await supabase
    .from('users')
    .update({ submitted_utr: utr })
    .eq('email', user.email)

  if (updateError) {
    if (updateError.code === '23505') {
      throw createError({
        statusCode: 409,
        statusMessage: 'This UTR has already been used.',
      })
    }
    throw createError({
      statusCode: 500,
      statusMessage: `Failed to save UTR: ${updateError.message}`,
    })
  }

  return {
    ok: true,
    submittedUtr: utr,
  }
})
