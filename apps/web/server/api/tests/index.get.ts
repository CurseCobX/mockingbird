import { requirePaidUser } from '../../utils/auth'
import { getSupabaseAdmin } from '../../utils/supabase'

export default defineEventHandler(async (event) => {
  const { user } = await requirePaidUser(event)
  const supabase = getSupabaseAdmin()

  // NEVER select answer_key_json
  const { data: tests, error } = await supabase
    .from('tests')
    .select('id, title, duration_sec, pdf_file_hash, metadata_json, asset_manifest, created_at')
    .order('created_at', { ascending: false })

  if (error) {
    throw createError({
      statusCode: 500,
      statusMessage: `Failed to fetch tests: ${error.message}`,
    })
  }

  const { data: userAttempts } = await supabase
    .from('attempts')
    .select('id, test_id, score, max_marks, created_at')
    .eq('user_email', user.email)
    .order('created_at', { ascending: false })

  const attemptsByTest = new Map<string, Array<{ id: string, score: number, maxMarks: number, createdAt: string }>>()
  for (const att of userAttempts || []) {
    const list = attemptsByTest.get(att.test_id) ?? []
    list.push({
      id: att.id,
      score: Number(att.score),
      maxMarks: Number(att.max_marks),
      createdAt: att.created_at,
    })
    attemptsByTest.set(att.test_id, list)
  }

  return (tests || []).map((t) => {
    const meta = (t.metadata_json || {}) as { testData?: Record<string, unknown> }
    const subjects = meta.testData && typeof meta.testData === 'object' ? Object.keys(meta.testData) : []
    const attempts = attemptsByTest.get(t.id) || []
    const bestScore = attempts.length > 0 ? Math.max(...attempts.map(a => a.score)) : null

    return {
      id: t.id,
      title: t.title,
      durationSec: t.duration_sec,
      pdfFileHash: t.pdf_file_hash,
      subjects,
      questionCount: t.asset_manifest ? Object.keys(t.asset_manifest).length : 0,
      createdAt: t.created_at,
      attemptsCount: attempts.length,
      bestScore,
      latestAttemptId: attempts[0]?.id ?? null,
    }
  })
})
