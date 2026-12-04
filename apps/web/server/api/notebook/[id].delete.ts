import { z } from 'zod'
import { requirePaidUser } from '../../utils/auth'
import { getSupabaseAdmin } from '../../utils/supabase'

const uuidSchema = z.string().uuid()

export default defineEventHandler(async (event) => {
  const { user } = await requirePaidUser(event)
  const id = getRouterParam(event, 'id')
  const parsedId = uuidSchema.safeParse(id)
  if (!parsedId.success) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid bookmark ID.' })
  }

  const supabase = getSupabaseAdmin()
  const { error } = await supabase
    .from('notebook_bookmarks')
    .delete()
    .eq('id', parsedId.data)
    .eq('user_email', user.email)

  if (error) {
    throw createError({ statusCode: 500, statusMessage: `Failed to delete bookmark: ${error.message}` })
  }

  return { ok: true }
})
