import { z } from 'zod'
import { requireAdminUser } from '../../../utils/auth'
import { getSupabaseAdmin } from '../../../utils/supabase'

const uuidSchema = z.string().uuid()

export default defineEventHandler(async (event) => {
  await requireAdminUser(event)

  const id = getRouterParam(event, 'id')
  const parsed = uuidSchema.safeParse(id)
  if (!parsed.success) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid attempt ID.' })
  }

  const supabase = getSupabaseAdmin()
  const { error } = await supabase
    .from('attempts')
    .delete()
    .eq('id', parsed.data)

  if (error) {
    throw createError({ statusCode: 500, statusMessage: `Failed deleting attempt: ${error.message}` })
  }

  return { ok: true, id: parsed.data }
})
