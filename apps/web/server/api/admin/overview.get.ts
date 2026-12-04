import { requireAdminUser } from '../../utils/auth'
import { getSupabaseAdmin } from '../../utils/supabase'

export default defineEventHandler(async (event) => {
  await requireAdminUser(event)
  const supabase = getSupabaseAdmin()

  const [usersRes, testsRes, attemptsRes] = await Promise.all([
    supabase
      .from('users')
      .select('email, name, avatar_url, is_paid, submitted_utr, paid_at, target_score, preferred_cbt_theme, leaderboard_opt_in, created_at')
      .order('created_at', { ascending: false }),
    supabase
      .from('tests')
      .select('id, title, duration_sec, pdf_file_hash, asset_manifest, created_at')
      .order('created_at', { ascending: false }),
    supabase
      .from('attempts')
      .select('id, test_id, user_email, score, max_marks, accuracy, created_at, tests(title)')
      .order('created_at', { ascending: false })
      .limit(200),
  ])

  if (usersRes.error) {
    throw createError({ statusCode: 500, statusMessage: `Failed fetching users: ${usersRes.error.message}` })
  }
  if (testsRes.error) {
    throw createError({ statusCode: 500, statusMessage: `Failed fetching tests: ${testsRes.error.message}` })
  }
  if (attemptsRes.error) {
    throw createError({ statusCode: 500, statusMessage: `Failed fetching attempts: ${attemptsRes.error.message}` })
  }

  const attemptsByUser = new Map<string, number>()
  const attemptsByTest = new Map<string, number>()
  for (const att of attemptsRes.data || []) {
    attemptsByUser.set(att.user_email, (attemptsByUser.get(att.user_email) || 0) + 1)
    attemptsByTest.set(att.test_id, (attemptsByTest.get(att.test_id) || 0) + 1)
  }

  const users = (usersRes.data || []).map(u => ({
    email: u.email,
    name: u.name,
    avatarUrl: u.avatar_url,
    isPaid: Boolean(u.is_paid),
    submittedUtr: u.submitted_utr,
    paidAt: u.paid_at,
    targetScore: u.target_score,
    preferredCbtTheme: u.preferred_cbt_theme,
    leaderboardOptIn: Boolean(u.leaderboard_opt_in),
    attemptsCount: attemptsByUser.get(u.email) || 0,
    createdAt: u.created_at,
  }))

  const tests = (testsRes.data || []).map(t => ({
    id: t.id,
    title: t.title,
    durationSec: t.duration_sec,
    pdfFileHash: t.pdf_file_hash,
    questionCount: t.asset_manifest ? Object.keys(t.asset_manifest).length : 0,
    attemptsCount: attemptsByTest.get(t.id) || 0,
    createdAt: t.created_at,
  }))

  const attempts = (attemptsRes.data || []).map((att) => {
    const relatedTest = Array.isArray(att.tests) ? att.tests[0] : att.tests
    return {
      id: att.id,
      testId: att.test_id,
      testTitle: (relatedTest as { title?: string } | null)?.title || 'Mock Test',
      userEmail: att.user_email,
      score: Number(att.score),
      maxMarks: Number(att.max_marks),
      accuracy: Number(att.accuracy),
      createdAt: att.created_at,
    }
  })

  return {
    stats: {
      totalUsers: users.length,
      paidUsers: users.filter(u => u.isPaid).length,
      pendingUtrs: users.filter(u => !u.isPaid && Boolean(u.submittedUtr)).length,
      totalTests: tests.length,
      totalAttempts: attempts.length,
    },
    users,
    tests,
    attempts,
  }
})
