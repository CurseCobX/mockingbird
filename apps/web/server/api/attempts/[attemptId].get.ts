import { z } from 'zod'
import type { TestResultJsonOutput } from '#layers/shared/shared/types'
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

  // Fetch all peer attempts on this test_id for Live Peer Rank, Percentile & Peer Ghost Stats
  const [peerAttemptsRes, bookmarksRes] = await Promise.all([
    supabase
      .from('attempts')
      .select('id, score, accuracy, attempt_json')
      .eq('test_id', attempt.test_id)
      .order('score', { ascending: false })
      .order('accuracy', { ascending: false }),
    supabase
      .from('notebook_bookmarks')
      .select('id, que_id, mistake_tag, note')
      .eq('user_email', user.email)
      .eq('test_id', attempt.test_id),
  ])

  const peerRows = peerAttemptsRes.data || []
  const userScore = Number(attempt.score)
  const peerScores = peerRows.map(r => Number(r.score))
  const totalAttempts = peerRows.length || 1
  const rankIdx = peerRows.findIndex(r => r.id === attempt.id)
  const rank = rankIdx >= 0 ? rankIdx + 1 : peerScores.filter(s => s > userScore).length + 1
  const belowOrEqual = peerScores.filter(s => s <= userScore).length
  const percentile = peerScores.length <= 1
    ? 100
    : Math.round((belowOrEqual / peerScores.length) * 1000) / 10

  const avgPeerScore = peerScores.length > 0
    ? Math.round((peerScores.reduce((a, b) => a + b, 0) / peerScores.length) * 10) / 10
    : userScore
  const topPeerScore = peerScores.length > 0 ? Math.max(...peerScores) : userScore

  // Compute Peer Ghost Stats per queId
  const qAgg = new Map<number, { sampleSize: number, correctCount: number, totalTimeSec: number }>()
  for (const pRow of peerRows) {
    const pJson = pRow.attempt_json as Partial<TestResultJsonOutput> | null
    if (!pJson?.testResultData) continue
    for (const subData of Object.values(pJson.testResultData)) {
      for (const secData of Object.values(subData)) {
        for (const q of Object.values(secData)) {
          if (!q || typeof q.queId !== 'number') continue
          const cur = qAgg.get(q.queId) ?? { sampleSize: 0, correctCount: 0, totalTimeSec: 0 }
          cur.sampleSize += 1
          if (q.result?.status === 'correct' || q.result?.status === 'bonus' || q.result?.status === 'dropped') {
            cur.correctCount += 1
          }
          cur.totalTimeSec += Math.max(0, Math.round(q.timeSpent || 0))
          qAgg.set(q.queId, cur)
        }
      }
    }
  }

  const questionStats: Record<number, { correctPct: number, avgTimeSec: number, sampleSize: number }> = {}
  for (const [queId, agg] of qAgg.entries()) {
    questionStats[queId] = {
      correctPct: agg.sampleSize > 0 ? Math.round((agg.correctCount / agg.sampleSize) * 100) : 0,
      avgTimeSec: agg.sampleSize > 0 ? Math.round(agg.totalTimeSec / agg.sampleSize) : 0,
      sampleSize: agg.sampleSize,
    }
  }

  const existingBookmarks: Record<number, { id: string, mistakeTag: string, note: string }> = {}
  for (const bm of bookmarksRes.data || []) {
    existingBookmarks[bm.que_id] = {
      id: bm.id,
      mistakeTag: bm.mistake_tag || '',
      note: bm.note || '',
    }
  }

  const relatedTest = Array.isArray(attempt.tests) ? attempt.tests[0] : attempt.tests
  const testMeta = (relatedTest || {}) as { title?: string, asset_manifest?: Record<string, string[]> }

  return {
    id: attempt.id,
    testId: attempt.test_id,
    testTitle: testMeta.title || 'Mock Test',
    score: userScore,
    maxMarks: Number(attempt.max_marks),
    accuracy: Number(attempt.accuracy),
    attemptJson: attempt.attempt_json,
    analyticsJson: attempt.analytics_json,
    assetManifest: testMeta.asset_manifest || {},
    createdAt: attempt.created_at,
    peerBenchmarks: {
      rank,
      totalAttempts,
      percentile,
      avgPeerScore,
      topPeerScore,
      peerScores,
      questionStats,
    },
    existingBookmarks,
  }
})
