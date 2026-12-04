import { z } from 'zod'
import { requirePaidUser } from '../../utils/auth'
import { getSupabaseAdmin } from '../../utils/supabase'

const uuidSchema = z.string().uuid()
const updateSchema = z.object({
  mistakeTag: z.string().max(100).optional(),
  note: z.string().max(4000).optional(),
})

export default defineEventHandler(async (event) => {
  const { user } = await requirePaidUser(event)
  const id = getRouterParam(event, 'id')
  const parsedId = uuidSchema.safeParse(id)
  if (!parsedId.success) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid bookmark ID.' })
  }

  const body = await readBody(event)
  const parsedBody = updateSchema.safeParse(body)
  if (!parsedBody.success) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid bookmark update.' })
  }

  const updates: Record<string, unknown> = {}
  if (parsedBody.data.mistakeTag !== undefined) updates.mistake_tag = parsedBody.data.mistakeTag.trim() || null
  if (parsedBody.data.note !== undefined) updates.note = parsedBody.data.note.trim() || null

  const supabase = getSupabaseAdmin()
  const { error } = await supabase
    .from('notebook_bookmarks')
    .update(updates)
    .eq('id', parsedId.data)
    .eq('user_email', user.email)

  if (error) {
    throw createError({ statusCode: 500, statusMessage: `Failed to update bookmark: ${error.message}` })
  }

  return { ok: true }
})
