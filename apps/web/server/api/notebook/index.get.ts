import { requirePaidUser } from '../../utils/auth'
import { getSupabaseAdmin } from '../../utils/supabase'

export default defineEventHandler(async (event) => {
  const { user } = await requirePaidUser(event)
  const supabase = getSupabaseAdmin()

  const { data, error } = await supabase
    .from('notebook_bookmarks')
    .select('id, test_id, que_id, section, sec_que_id, asset_keys, mistake_tag, note, created_at, tests(title)')
    .eq('user_email', user.email)
    .order('created_at', { ascending: false })

  if (error) {
    throw createError({
      statusCode: 500,
      statusMessage: `Failed to fetch notebook bookmarks: ${error.message}`,
    })
  }

  return (data || []).map((row) => {
    const relatedTest = Array.isArray(row.tests) ? row.tests[0] : row.tests
    return {
      id: row.id,
      testId: row.test_id,
      testTitle: (relatedTest as { title?: string } | null)?.title || 'Mock Test',
      queId: row.que_id,
      section: row.section,
      secQueId: row.sec_que_id,
      assetKeys: Array.isArray(row.asset_keys) ? (row.asset_keys as string[]) : [],
      mistakeTag: row.mistake_tag || '',
      note: row.note || '',
      createdAt: row.created_at,
    }
  })
})
