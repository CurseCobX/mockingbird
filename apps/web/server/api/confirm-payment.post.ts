import { timingSafeEqual } from 'node:crypto'
import { z } from 'zod'
import { getSupabaseAdmin } from '../utils/supabase'

const confirmPaymentSchema = z.object({
  utr: z
    .string()
    .trim()
    .regex(/^\d{12}$/, 'UTR must be a 12-digit UPI reference number.'),
  amount: z.coerce.number().finite().positive(),
})

function verifyBearerSecret(authHeader: string | undefined, expectedSecret: string): boolean {
  if (!authHeader || !expectedSecret) return false
  const prefix = 'Bearer '
  if (!authHeader.startsWith(prefix)) return false
  const provided = authHeader.slice(prefix.length).trim()
  const a = Buffer.from(provided, 'utf8')
  const b = Buffer.from(expectedSecret, 'utf8')
  if (a.length !== b.length) return false
  return timingSafeEqual(a, b)
}

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig()
  const webhookSecret = config.webhookSecret?.trim() || ''

  if (!webhookSecret) {
    throw createError({
      statusCode: 500,
      statusMessage: 'WEBHOOK_SECRET is not configured on the server.',
    })
  }

  const authHeader = getHeader(event, 'authorization')
  if (!verifyBearerSecret(authHeader, webhookSecret)) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Invalid or missing webhook Authorization bearer token.',
    })
  }

  const body = await readBody(event)
  const parsed = confirmPaymentSchema.safeParse(body)
  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: parsed.error.issues[0]?.message || 'Invalid webhook payload.',
    })
  }

  const { utr, amount } = parsed.data
  const minPrice = Math.max(250, Number(config.minPrice || 250))

  if (amount < minPrice) {
    throw createError({
      statusCode: 400,
      statusMessage: `Payment amount (${amount}) is below minimum required price (${minPrice}).`,
    })
  }

  const supabase = getSupabaseAdmin()

  const { data: matchedUser, error: findError } = await supabase
    .from('users')
    .select('email, is_paid, paid_at')
    .eq('submitted_utr', utr)
    .maybeSingle()

  if (findError) {
    throw createError({
      statusCode: 500,
      statusMessage: `Database lookup failed: ${findError.message}`,
    })
  }

  if (!matchedUser) {
    throw createError({
      statusCode: 404,
      statusMessage: 'No pending user found matching this UTR.',
    })
  }

  if (matchedUser.is_paid) {
    return {
      ok: true,
      alreadyPaid: true,
      email: matchedUser.email,
      paidAt: matchedUser.paid_at,
    }
  }

  const paidAt = new Date().toISOString()
  const { error: updateError } = await supabase
    .from('users')
    .update({
      is_paid: true,
      paid_at: paidAt,
    })
    .eq('email', matchedUser.email)

  if (updateError) {
    throw createError({
      statusCode: 500,
      statusMessage: `Failed to unlock user: ${updateError.message}`,
    })
  }

  return {
    ok: true,
    email: matchedUser.email,
    is_paid: true,
    paidAt,
  }
})
