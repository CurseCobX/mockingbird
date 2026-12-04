import { z } from 'zod'
import { requirePaidUser } from '../../utils/auth'
import { getSupabaseAdmin } from '../../utils/supabase'

const uuidSchema = z.string().uuid()

export default defineEventHandler(async (event) => {
  const { user, isAdmin } = await requirePaidUser(event)

  const attemptId = getRouterParam(event, 'attemptId')
  const parsed = uuidSchema.safeParse(attemptId)
  if (!parsed.success) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid attempt ID.' })
  }

  const supabase = getSupabaseAdmin()

  const { data: attempt, error } = await supabase
    .from('attempts')
    .select('id, test_id, user_email, score, max_marks, accuracy, attempt_json, analytics_json, created_at, tests(title, asset_manifest)')
    .eq('id', parsed.data)
    .maybeSingle()

  if (error) {
    throw createError({
      statusCode: 500,
      statusMessage: `Failed to fetch attempt: ${error.message}`,
    })
  }

  if (!attempt) {
    throw createError({ statusCode: 404, statusMessage: 'Attempt not found.' })
  }

  if (attempt.user_email !== user.email && !isAdmin) {
    throw createError({ statusCode: 403, statusMessage: 'You do not have access to this attempt.' })
  }

  const relatedTest = Array.isArray(attempt.tests) ? attempt.tests[0] : attempt.tests
  const testMeta = (relatedTest || {}) as { title?: string, asset_manifest?: Record<string, string[]> }

  return {
    id: attempt.id,
    testId: attempt.test_id,
    testTitle: testMeta.title || 'Mock Test',
    score: Number(attempt.score),
    maxMarks: Number(attempt.max_marks),
    accuracy: Number(attempt.accuracy),
    attemptJson: attempt.attempt_json,
    analyticsJson: attempt.analytics_json,
    assetManifest: testMeta.asset_manifest || {},
    createdAt: attempt.created_at,
  }
})
