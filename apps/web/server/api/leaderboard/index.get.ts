import { requirePaidUser } from '../../utils/auth'
import { getSupabaseAdmin } from '../../utils/supabase'

export default defineEventHandler(async (event) => {
  const { user } = await requirePaidUser(event)
  const query = getQuery(event)
  const selectedTestId = typeof query.testId === 'string' && query.testId.trim() ? query.testId.trim() : null

  const supabase = getSupabaseAdmin()

  const { data: tests } = await supabase
    .from('tests')
    .select('id, title')
    .order('created_at', { ascending: false })

  const activeTestId = selectedTestId || tests?.[0]?.id || null

  if (!activeTestId) {
    return {
      tests: [],
      selectedTestId: null,
      optIn: user.leaderboard_opt_in,
      entries: [],
    }
  }

  const { data: optedInUsers } = await supabase
    .from('users')
    .select('email, name, avatar_url')
    .eq('leaderboard_opt_in', true)

  const userMap = new Map<string, { name: string, avatarUrl: string | null }>()
  for (const u of optedInUsers || []) {
    userMap.set(u.email, {
      name: u.name || u.email.split('@')[0] || 'Student',
      avatarUrl: u.avatar_url || null,
    })
  }

  if (userMap.size === 0) {
    return {
      tests: tests || [],
      selectedTestId: activeTestId,
      optIn: user.leaderboard_opt_in,
      entries: [],
    }
  }

  const { data: attempts, error } = await supabase
    .from('attempts')
    .select('user_email, score, max_marks, accuracy, created_at')
    .eq('test_id', activeTestId)
    .in('user_email', [...userMap.keys()])
    .order('score', { ascending: false })
    .order('accuracy', { ascending: false })
    .order('created_at', { ascending: true })

  if (error) {
    throw createError({
      statusCode: 500,
      statusMessage: `Failed to fetch leaderboard: ${error.message}`,
    })
  }

  // Keep best attempt per opted-in user
  const bestByEmail = new Map<string, {
    rank: number
    name: string
    avatarUrl: string | null
    isCurrentUser: boolean
    score: number
    maxMarks: number
    accuracy: number
    createdAt: string
  }>()

  for (const att of attempts || []) {
    if (bestByEmail.has(att.user_email)) continue
    const profile = userMap.get(att.user_email)
    if (!profile) continue
    bestByEmail.set(att.user_email, {
      rank: bestByEmail.size + 1,
      name: profile.name,
      avatarUrl: profile.avatarUrl,
      isCurrentUser: att.user_email === user.email,
      score: Number(att.score),
      maxMarks: Number(att.max_marks),
      accuracy: Number(att.accuracy),
      createdAt: att.created_at,
    })
  }

  return {
    tests: tests || [],
    selectedTestId: activeTestId,
    optIn: user.leaderboard_opt_in,
    entries: [...bestByEmail.values()].slice(0, 50),
  }
})
