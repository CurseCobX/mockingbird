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

function summarizePcm(analytics?: Partial<QuizrrAnalyticsPayload> | null) {
  const out = {
    Physics: { score: 0, maxMarks: 0, accuracy: 0 },
    Chemistry: { score: 0, maxMarks: 0, accuracy: 0 },
    Mathematics: { score: 0, maxMarks: 0, accuracy: 0 },
  }
  for (const sub of analytics?.subjectBreakdown || []) {
    const key = normalizePcmKey(sub.subject)
    if (!key) continue
    out[key] = {
      score: Math.round(Number(sub.score || 0) * 10) / 10,
      maxMarks: Math.round(Number(sub.maxMarks || 0) * 10) / 10,
      accuracy: Math.round(Number(sub.accuracy || 0) * 10) / 10,
    }
  }
  return out
}

export default defineEventHandler(async (event) => {
  const { user } = await requirePaidUser(event)
  const query = getQuery(event)
  const mode = query.mode === 'overall' ? 'overall' : 'test'
  const selectedTestId = typeof query.testId === 'string' && query.testId.trim() ? query.testId.trim() : null

  const supabase = getSupabaseAdmin()

  const [{ data: tests }, { data: optedInUsers }] = await Promise.all([
    supabase
      .from('tests')
      .select('id, title')
      .order('created_at', { ascending: false }),
    supabase
      .from('users')
      .select('email, name, avatar_url')
      .eq('leaderboard_opt_in', true),
  ])

  const activeTestId = selectedTestId || tests?.[0]?.id || null
  const userMap = new Map<string, { name: string, avatarUrl: string | null }>()
  for (const u of optedInUsers || []) {
    userMap.set(u.email, {
      name: u.name || u.email.split('@')[0] || 'Student',
      avatarUrl: u.avatar_url || null,
    })
  }

  // Always include current user's profile lookup for friend comparison panel
  const compareEmails = new Set<string>(userMap.keys())
  compareEmails.add(user.email)

  if (mode === 'overall') {
    const { data: attempts, error } = await supabase
      .from('attempts')
      .select('user_email, test_id, score, max_marks, accuracy, analytics_json, created_at')
      .in('user_email', [...compareEmails])
      .order('created_at', { ascending: false })

    if (error) {
      throw createError({ statusCode: 500, statusMessage: `Failed to fetch overall leaderboard: ${error.message}` })
    }

    // Best attempt per (user_email, test_id)
    const bestPerUserTest = new Map<string, typeof attempts[number]>()
    for (const att of attempts || []) {
      const key = `${att.user_email}:${att.test_id}`
      const prev = bestPerUserTest.get(key)
      if (!prev || Number(att.score) > Number(prev.score)) {
        bestPerUserTest.set(key, att)
      }
    }

    const byUser = new Map<string, {
      testsTaken: number
      scoreSum: number
      maxMarksSum: number
      accuracySum: number
      latestAt: string
      pcmAcc: Record<'Physics' | 'Chemistry' | 'Mathematics', { score: number, maxMarks: number, accSum: number, count: number }>
    }>()

    for (const att of bestPerUserTest.values()) {
      const cur = byUser.get(att.user_email) ?? {
        testsTaken: 0,
        scoreSum: 0,
        maxMarksSum: 0,
        accuracySum: 0,
        latestAt: att.created_at,
        pcmAcc: {
          Physics: { score: 0, maxMarks: 0, accSum: 0, count: 0 },
          Chemistry: { score: 0, maxMarks: 0, accSum: 0, count: 0 },
          Mathematics: { score: 0, maxMarks: 0, accSum: 0, count: 0 },
        },
      }
      cur.testsTaken += 1
      cur.scoreSum += Number(att.score)
      cur.maxMarksSum += Number(att.max_marks)
      cur.accuracySum += Number(att.accuracy)
      if (att.created_at > cur.latestAt) cur.latestAt = att.created_at

      const pcm = summarizePcm(att.analytics_json as Partial<QuizrrAnalyticsPayload>)
      for (const k of ['Physics', 'Chemistry', 'Mathematics'] as const) {
        if (pcm[k].maxMarks > 0) {
          cur.pcmAcc[k].score += pcm[k].score
          cur.pcmAcc[k].maxMarks += pcm[k].maxMarks
          cur.pcmAcc[k].accSum += pcm[k].accuracy
          cur.pcmAcc[k].count += 1
        }
      }
      byUser.set(att.user_email, cur)
    }

    const toOverallEntry = (email: string, name: string, avatarUrl: string | null) => {
      const agg = byUser.get(email)
      if (!agg || agg.testsTaken === 0) return null
      const avgScore = Math.round((agg.scoreSum / agg.testsTaken) * 10) / 10
      const avgMax = Math.round((agg.maxMarksSum / agg.testsTaken) * 10) / 10
      const avgScorePct = agg.maxMarksSum > 0 ? Math.round((agg.scoreSum / agg.maxMarksSum) * 1000) / 10 : 0
      const avgAccuracy = Math.round((agg.accuracySum / agg.testsTaken) * 10) / 10
      return {
        emailKey: email === user.email ? 'self' : Buffer.from(email).toString('base64url'),
        name,
        avatarUrl,
        isCurrentUser: email === user.email,
        testsTaken: agg.testsTaken,
        score: avgScore,
        maxMarks: avgMax,
        scorePct: avgScorePct,
        accuracy: avgAccuracy,
        createdAt: agg.latestAt,
        pcmSummary: {
          Physics: {
            score: Math.round((agg.pcmAcc.Physics.score / Math.max(1, agg.pcmAcc.Physics.count)) * 10) / 10,
            maxMarks: Math.round((agg.pcmAcc.Physics.maxMarks / Math.max(1, agg.pcmAcc.Physics.count)) * 10) / 10,
            accuracy: Math.round((agg.pcmAcc.Physics.accSum / Math.max(1, agg.pcmAcc.Physics.count)) * 10) / 10,
          },
          Chemistry: {
            score: Math.round((agg.pcmAcc.Chemistry.score / Math.max(1, agg.pcmAcc.Chemistry.count)) * 10) / 10,
            maxMarks: Math.round((agg.pcmAcc.Chemistry.maxMarks / Math.max(1, agg.pcmAcc.Chemistry.count)) * 10) / 10,
            accuracy: Math.round((agg.pcmAcc.Chemistry.accSum / Math.max(1, agg.pcmAcc.Chemistry.count)) * 10) / 10,
          },
          Mathematics: {
            score: Math.round((agg.pcmAcc.Mathematics.score / Math.max(1, agg.pcmAcc.Mathematics.count)) * 10) / 10,
            maxMarks: Math.round((agg.pcmAcc.Mathematics.maxMarks / Math.max(1, agg.pcmAcc.Mathematics.count)) * 10) / 10,
            accuracy: Math.round((agg.pcmAcc.Mathematics.accSum / Math.max(1, agg.pcmAcc.Mathematics.count)) * 10) / 10,
          },
        },
      }
    }

    const entries = [...userMap.entries()]
      .map(([email, prof]) => toOverallEntry(email, prof.name, prof.avatarUrl))
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .sort((a, b) => (b.scorePct - a.scorePct) || (b.accuracy - a.accuracy))
      .slice(0, 50)
      .map((entry, idx) => ({ rank: idx + 1, ...entry }))

    const selfEntry = toOverallEntry(
      user.email,
      user.name || user.email.split('@')[0] || 'You',
      user.avatar_url,
    )

    return {
      mode: 'overall',
      tests: tests || [],
      selectedTestId: activeTestId,
      optIn: user.leaderboard_opt_in,
      selfSummary: selfEntry,
      entries,
    }
  }

  // Per-test mode
  if (!activeTestId) {
    return {
      mode: 'test',
      tests: [],
      selectedTestId: null,
      optIn: user.leaderboard_opt_in,
      selfSummary: null,
      entries: [],
    }
  }

  const { data: attempts, error } = await supabase
    .from('attempts')
    .select('user_email, score, max_marks, accuracy, analytics_json, created_at')
    .eq('test_id', activeTestId)
    .in('user_email', [...compareEmails])
    .order('score', { ascending: false })
    .order('accuracy', { ascending: false })
    .order('created_at', { ascending: true })

  if (error) {
    throw createError({ statusCode: 500, statusMessage: `Failed to fetch leaderboard: ${error.message}` })
  }

  const bestOptedIn = new Map<string, {
    rank: number
    emailKey: string
    name: string
    avatarUrl: string | null
    isCurrentUser: boolean
    testsTaken: number
    score: number
    maxMarks: number
    scorePct: number
    accuracy: number
    createdAt: string
    pcmSummary: ReturnType<typeof summarizePcm>
  }>()

  let selfBest: Omit<NonNullable<typeof bestOptedIn extends Map<string, infer V> ? V : never>, 'rank'> | null = null

  for (const att of attempts || []) {
    const score = Number(att.score)
    const maxMarks = Number(att.max_marks)
    const accuracy = Number(att.accuracy)
    const scorePct = maxMarks > 0 ? Math.round((score / maxMarks) * 1000) / 10 : 0
    const pcmSummary = summarizePcm(att.analytics_json as Partial<QuizrrAnalyticsPayload>)

    if (att.user_email === user.email && !selfBest) {
      selfBest = {
        emailKey: 'self',
        name: user.name || user.email.split('@')[0] || 'You',
        avatarUrl: user.avatar_url,
        isCurrentUser: true,
        testsTaken: 1,
        score,
        maxMarks,
        scorePct,
        accuracy,
        createdAt: att.created_at,
        pcmSummary,
      }
    }

    const profile = userMap.get(att.user_email)
    if (!profile || bestOptedIn.has(att.user_email)) continue

    bestOptedIn.set(att.user_email, {
      rank: bestOptedIn.size + 1,
      emailKey: att.user_email === user.email ? 'self' : Buffer.from(att.user_email).toString('base64url'),
      name: profile.name,
      avatarUrl: profile.avatarUrl,
      isCurrentUser: att.user_email === user.email,
      testsTaken: 1,
      score,
      maxMarks,
      scorePct,
      accuracy,
      createdAt: att.created_at,
      pcmSummary,
    })
  }

  return {
    mode: 'test',
    tests: tests || [],
    selectedTestId: activeTestId,
    optIn: user.leaderboard_opt_in,
    selfSummary: selfBest,
    entries: [...bestOptedIn.values()].slice(0, 50),
  }
})
