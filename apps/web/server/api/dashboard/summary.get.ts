import { requirePaidUser } from '../../utils/auth'
import { getSupabaseAdmin } from '../../utils/supabase'
import type { QuizrrAnalyticsPayload } from '../../utils/grading'

function normalizePcmKey(subject: string): 'Physics' | 'Chemistry' | 'Mathematics' | null {
  const s = subject.trim().toLowerCase()
  if (s.includes('phy')) return 'Physics'
  if (s.includes('chem')) return 'Chemistry'
  if (s.includes('math')) return 'Mathematics'
  return null
}

export default defineEventHandler(async (event) => {
  const { user } = await requirePaidUser(event)
  const supabase = getSupabaseAdmin()

  const [testsRes, userAttemptsRes, allPeerScoresRes, bookmarksRes] = await Promise.all([
    supabase
      .from('tests')
      .select('id, title, duration_sec, metadata_json, asset_manifest, created_at')
      .order('created_at', { ascending: false }),
    supabase
      .from('attempts')
      .select('id, test_id, score, max_marks, accuracy, analytics_json, created_at, tests(title)')
      .eq('user_email', user.email)
      .order('created_at', { ascending: true }),
    supabase
      .from('attempts')
      .select('test_id, score'),
    supabase
      .from('notebook_bookmarks')
      .select('mistake_tag')
      .eq('user_email', user.email),
  ])

  if (testsRes.error) {
    throw createError({ statusCode: 500, statusMessage: `Failed to fetch tests: ${testsRes.error.message}` })
  }
  if (userAttemptsRes.error) {
    throw createError({ statusCode: 500, statusMessage: `Failed to fetch attempts: ${userAttemptsRes.error.message}` })
  }

  // Group all peer scores by test_id to compute percentile per attempt
  const peerScoresByTest = new Map<string, number[]>()
  for (const row of allPeerScoresRes.data || []) {
    const list = peerScoresByTest.get(row.test_id) ?? []
    list.push(Number(row.score))
    peerScoresByTest.set(row.test_id, list)
  }

  const computePercentile = (testId: string, score: number): number => {
    const scores = peerScoresByTest.get(testId) || []
    if (scores.length <= 1) return 100
    const countBelowOrEqual = scores.filter(s => s <= score).length
    return Math.round((countBelowOrEqual / scores.length) * 1000) / 10
  }

  const userAttempts = userAttemptsRes.data || []

  // Progression & Strategy aggregation
  const progression: Array<{
    attemptId: string
    testId: string
    testTitle: string
    score: number
    maxMarks: number
    accuracy: number
    percentile: number
    createdAt: string
  }> = []

  const pcmAcc: Record<'Physics' | 'Chemistry' | 'Mathematics', {
    scoreSum: number
    maxSum: number
    accuracySum: number
    accuracyCount: number
    timeSum: number
    qSum: number
    attemptedSum: number
  }> = {
    Physics: { scoreSum: 0, maxSum: 0, accuracySum: 0, accuracyCount: 0, timeSum: 0, qSum: 0, attemptedSum: 0 },
    Chemistry: { scoreSum: 0, maxSum: 0, accuracySum: 0, accuracyCount: 0, timeSum: 0, qSum: 0, attemptedSum: 0 },
    Mathematics: { scoreSum: 0, maxSum: 0, accuracySum: 0, accuracyCount: 0, timeSum: 0, qSum: 0, attemptedSum: 0 },
  }

  const strategyMap = new Map<string, {
    sequence: string
    attempts: number
    scoreSum: number
    maxSum: number
    accSum: number
    bestScore: number
  }>()

  const attemptsByTest = new Map<string, Array<{
    id: string
    score: number
    maxMarks: number
    accuracy: number
    percentile: number
    createdAt: string
  }>>()

  let totalScoreSum = 0
  let totalAccSum = 0
  let bestPeerPercentile = 0

  for (const att of userAttempts) {
    const relatedTest = Array.isArray(att.tests) ? att.tests[0] : att.tests
    const testTitle = (relatedTest as { title?: string } | null)?.title || 'Mock Test'
    const score = Number(att.score)
    const maxMarks = Number(att.max_marks)
    const accuracy = Number(att.accuracy)
    const percentile = computePercentile(att.test_id, score)

    totalScoreSum += score
    totalAccSum += accuracy
    if (percentile > bestPeerPercentile) bestPeerPercentile = percentile

    progression.push({
      attemptId: att.id,
      testId: att.test_id,
      testTitle,
      score,
      maxMarks,
      accuracy,
      percentile,
      createdAt: att.created_at,
    })

    const list = attemptsByTest.get(att.test_id) ?? []
    list.push({ id: att.id, score, maxMarks, accuracy, percentile, createdAt: att.created_at })
    attemptsByTest.set(att.test_id, list)

    const analytics = (att.analytics_json || {}) as Partial<QuizrrAnalyticsPayload>
    if (Array.isArray(analytics.subjectBreakdown)) {
      for (const sub of analytics.subjectBreakdown) {
        const pcmKey = normalizePcmKey(sub.subject)
        if (!pcmKey) continue
        const bucket = pcmAcc[pcmKey]
        bucket.scoreSum += Number(sub.score || 0)
        bucket.maxSum += Number(sub.maxMarks || 0)
        bucket.accuracySum += Number(sub.accuracy || 0)
        bucket.accuracyCount += 1
        bucket.timeSum += Number(sub.timeSpentSec || 0)
        bucket.qSum += Number(sub.totalQuestions || 0)
        bucket.attemptedSum += Number(sub.correct || 0) + Number(sub.incorrect || 0) + Number(sub.partial || 0)
      }
    }

    const order = analytics.subjectOrderStrategy?.attemptOrder
    if (Array.isArray(order) && order.length > 0) {
      const seqKey = order.join(' → ')
      const cur = strategyMap.get(seqKey) ?? {
        sequence: seqKey,
        attempts: 0,
        scoreSum: 0,
        maxSum: 0,
        accSum: 0,
        bestScore: -Infinity,
      }
      cur.attempts += 1
      cur.scoreSum += score
      cur.maxSum += maxMarks
      cur.accSum += accuracy
      if (score > cur.bestScore) cur.bestScore = score
      strategyMap.set(seqKey, cur)
    }
  }

  const pcmStrength = (['Physics', 'Chemistry', 'Mathematics'] as const).map((subject) => {
    const b = pcmAcc[subject]
    return {
      subject,
      avgScorePct: b.maxSum > 0 ? Math.round((b.scoreSum / b.maxSum) * 1000) / 10 : 0,
      avgAccuracy: b.accuracyCount > 0 ? Math.round((b.accuracySum / b.accuracyCount) * 10) / 10 : 0,
      avgTimePerQSec: b.qSum > 0 ? Math.round(b.timeSum / b.qSum) : 0,
      totalQuestions: b.qSum,
      totalAttempted: b.attemptedSum,
    }
  })

  // Cumulative Mistake-Tag breakdown
  const tagCounts = new Map<string, number>()
  for (const b of bookmarksRes.data || []) {
    const tag = (b.mistake_tag || '').trim() || 'Untagged'
    tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1)
  }
  const mistakeTagBreakdown = [...tagCounts.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count)

  // Subject-Order Strategy Insights
  const subjectOrderInsights = [...strategyMap.values()]
    .map(s => ({
      sequence: s.sequence,
      attempts: s.attempts,
      avgScore: Math.round((s.scoreSum / s.attempts) * 10) / 10,
      avgScorePct: s.maxSum > 0 ? Math.round((s.scoreSum / s.maxSum) * 1000) / 10 : 0,
      avgAccuracy: Math.round((s.accSum / s.attempts) * 10) / 10,
      bestScore: s.bestScore === -Infinity ? 0 : s.bestScore,
    }))
    .sort((a, b) => b.avgScore - a.avgScore)

  // Tests grid
  const tests = (testsRes.data || []).map((t) => {
    const meta = (t.metadata_json || {}) as { testData?: Record<string, unknown> }
    const subjects = meta.testData && typeof meta.testData === 'object' ? Object.keys(meta.testData) : []
    const testAttempts = attemptsByTest.get(t.id) || []
    const latest = testAttempts[testAttempts.length - 1] ?? null
    const bestAttempt = testAttempts.length > 0
      ? testAttempts.reduce((best, cur) => (cur.score > best.score ? cur : best), testAttempts[0]!)
      : null

    return {
      id: t.id,
      title: t.title,
      durationSec: t.duration_sec,
      subjects,
      questionCount: t.asset_manifest ? Object.keys(t.asset_manifest).length : 0,
      createdAt: t.created_at,
      attempted: testAttempts.length > 0,
      attemptsCount: testAttempts.length,
      bestScore: bestAttempt ? bestAttempt.score : null,
      maxMarks: bestAttempt ? bestAttempt.maxMarks : null,
      latestScore: latest ? latest.score : null,
      latestAccuracy: latest ? latest.accuracy : null,
      latestPercentile: latest ? latest.percentile : null,
      latestAttemptId: latest ? latest.id : null,
    }
  })

  const testsTaken = new Set(userAttempts.map(a => a.test_id)).size
  const totalAttempts = userAttempts.length

  return {
    kpis: {
      testsTaken,
      totalAttempts,
      avgScore: totalAttempts > 0 ? Math.round((totalScoreSum / totalAttempts) * 10) / 10 : 0,
      avgAccuracy: totalAttempts > 0 ? Math.round((totalAccSum / totalAttempts) * 10) / 10 : 0,
      bestPeerPercentile: totalAttempts > 0 ? bestPeerPercentile : 0,
      targetScore: user.target_score ?? 200,
    },
    progression,
    pcmStrength,
    mistakeTagBreakdown,
    subjectOrderInsights,
    tests,
  }
})
