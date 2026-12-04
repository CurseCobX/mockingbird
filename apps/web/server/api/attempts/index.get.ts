import { requirePaidUser } from '../../utils/auth'
import { getSupabaseAdmin } from '../../utils/supabase'

export default defineEventHandler(async (event) => {
  const { user } = await requirePaidUser(event)
  const supabase = getSupabaseAdmin()

  const { data, error } = await supabase
    .from('attempts')
    .select('id, test_id, score, max_marks, accuracy, analytics_json, created_at, tests(title)')
    .eq('user_email', user.email)
    .order('created_at', { ascending: false })
    .limit(50)

  if (error) {
    throw createError({
      statusCode: 500,
      statusMessage: `Failed to fetch attempts: ${error.message}`,
    })
  }

  return (data || []).map((row) => {
    const relatedTest = Array.isArray(row.tests) ? row.tests[0] : row.tests
    return {
      id: row.id,
      testId: row.test_id,
      testTitle: (relatedTest as { title?: string } | null)?.title || 'Mock Test',
      score: Number(row.score),
      maxMarks: Number(row.max_marks),
      accuracy: Number(row.accuracy),
      analyticsJson: row.analytics_json,
      createdAt: row.created_at,
    }
  })
})
