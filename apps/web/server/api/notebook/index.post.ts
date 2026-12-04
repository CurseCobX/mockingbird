import { z } from 'zod'
import { requirePaidUser } from '../../utils/auth'
import { getSupabaseAdmin } from '../../utils/supabase'

const createBookmarkSchema = z.object({
  testId: z.string().uuid(),
  queId: z.number().int().positive(),
  section: z.string().min(1).max(200),
  secQueId: z.number().int().positive(),
  assetKeys: z.array(z.string()).default([]),
  mistakeTag: z.string().max(100).optional(),
  note: z.string().max(4000).optional(),
})

export default defineEventHandler(async (event) => {
  const { user } = await requirePaidUser(event)
  const body = await readBody(event)
  const parsed = createBookmarkSchema.safeParse(body)

  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: parsed.error.issues[0]?.message || 'Invalid bookmark payload.',
    })
  }

  const { testId, queId, section, secQueId, assetKeys, mistakeTag, note } = parsed.data
  const supabase = getSupabaseAdmin()

  const { data, error } = await supabase
    .from('notebook_bookmarks')
    .upsert(
      {
        user_email: user.email,
        test_id: testId,
        que_id: queId,
        section,
        sec_que_id: secQueId,
        asset_keys: assetKeys,
        mistake_tag: mistakeTag?.trim() || null,
        note: note?.trim() || null,
      },
      { onConflict: 'user_email,test_id,que_id' },
    )
    .select('id, test_id, que_id, section, sec_que_id, asset_keys, mistake_tag, note, created_at')
    .single()

  if (error) {
    throw createError({
      statusCode: 500,
      statusMessage: `Failed to save bookmark: ${error.message}`,
    })
  }

  return {
    id: data.id,
    testId: data.test_id,
    queId: data.que_id,
    section: data.section,
    secQueId: data.sec_que_id,
    assetKeys: data.asset_keys,
    mistakeTag: data.mistake_tag || '',
    note: data.note || '',
    createdAt: data.created_at,
  }
})
