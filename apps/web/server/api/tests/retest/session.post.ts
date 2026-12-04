import { z } from 'zod'
import { requirePaidUser } from '../../../utils/auth'
import { getSupabaseAdmin } from '../../../utils/supabase'
import { sanitizeTestMetadata } from '../../../utils/grading'

const retestRequestSchema = z.object({
  refs: z.array(z.object({
    testId: z.string().uuid(),
    queId: z.number().int().positive(),
  })).optional(),
  attemptId: z.string().uuid().optional(),
  filter: z.enum(['wrong', 'painful', 'all']).optional(),
  tag: z.string().optional(),
  limit: z.number().int().min(1).max(75).optional(),
})

export default defineEventHandler(async (event) => {
  const { user } = await requirePaidUser(event)
  const body = await readBody(event)
  const parsed = retestRequestSchema.safeParse(body || {})
  if (!parsed.success) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid retest request.' })
  }

  const { refs, attemptId, filter = 'wrong', tag, limit = 30 } = parsed.data
  const supabase = getSupabaseAdmin()

  const targetRefs: Array<{ testId: string, queId: number }> = []
  const seenKey = new Set<string>()
  const pushRef = (testId: string, queId: number) => {
    const k = `${testId}:${queId}`
    if (!seenKey.has(k) && targetRefs.length < limit) {
      seenKey.add(k)
      targetRefs.push({ testId, queId })
    }
  }

  if (refs && refs.length > 0) {
    for (const r of refs) pushRef(r.testId, r.queId)
  }
  else if (attemptId) {
    const { data: attemptRow } = await supabase
      .from('attempts')
      .select('test_id, user_email, attempt_json, analytics_json')
      .eq('id', attemptId)
      .eq('user_email', user.email)
      .maybeSingle()

    if (!attemptRow) {
      throw createError({ statusCode: 404, statusMessage: 'Attempt not found for retest.' })
    }

    if (filter === 'painful') {
      const painful = ((attemptRow.analytics_json as Record<string, unknown>)?.painfulQuestions || []) as Array<{ queId: number }>
      for (const pq of painful) pushRef(attemptRow.test_id, pq.queId)
    }
    else {
      const resultData = ((attemptRow.attempt_json as Record<string, unknown>)?.testResultData || {}) as Record<string, Record<string, Record<string, { queId: number, result?: { status?: string } }>>>
      for (const subData of Object.values(resultData)) {
        for (const secData of Object.values(subData)) {
          for (const q of Object.values(secData)) {
            const st = q.result?.status
            if (filter === 'all' || st === 'incorrect' || st === 'notAnswered' || st === 'partial') {
              pushRef(attemptRow.test_id, q.queId)
            }
          }
        }
      }
    }
  }
  else {
    // Load from user's Mistake Notebook bookmarks (with optional tag filter)
    let qBuilder = supabase
      .from('notebook_bookmarks')
      .select('test_id, que_id, mistake_tag')
      .eq('user_email', user.email)
      .order('created_at', { ascending: false })
      .limit(limit)

    if (tag && tag.trim()) {
      qBuilder = qBuilder.eq('mistake_tag', tag.trim())
    }

    const { data: bookmarks } = await qBuilder
    for (const b of bookmarks || []) {
      pushRef(b.test_id, b.que_id)
    }

    // Fallback: if no bookmarks exist, pull wrong questions from latest attempt
    if (targetRefs.length === 0) {
      const { data: latestAttempts } = await supabase
        .from('attempts')
        .select('test_id, attempt_json')
        .eq('user_email', user.email)
        .order('created_at', { ascending: false })
        .limit(3)

      for (const att of latestAttempts || []) {
        const resultData = ((att.attempt_json as Record<string, unknown>)?.testResultData || {}) as Record<string, Record<string, Record<string, { queId: number, result?: { status?: string } }>>>
        for (const subData of Object.values(resultData)) {
          for (const secData of Object.values(subData)) {
            for (const q of Object.values(secData)) {
              if (q.result?.status === 'incorrect' || q.result?.status === 'notAnswered') {
                pushRef(att.test_id, q.queId)
              }
            }
          }
        }
      }
    }
  }

  if (targetRefs.length === 0) {
    return {
      title: 'Mini Error Retest',
      durationSec: 0,
      questions: [],
    }
  }

  const uniqueTestIds = [...new Set(targetRefs.map(r => r.testId))]
  const { data: testsRows, error: testsErr } = await supabase
    .from('tests')
    .select('id, title, metadata_json, asset_manifest')
    .in('id', uniqueTestIds)

  if (testsErr) {
    throw createError({ statusCode: 500, statusMessage: `Failed loading tests for retest: ${testsErr.message}` })
  }

  const testsById = new Map((testsRows || []).map(t => [t.id, t]))
  const questions: Array<{
    retestQueId: number
    sourceTestId: string
    sourceTestTitle: string
    sourceSubject: string
    sourceSection: string
    sourceQuestionKey: string
    sourceQueId: number
    sourceSecQueId: number
    type: string
    answerOptions?: string
    answerOptionsCounterType?: Record<string, string>
    marks: { cm: number, im: number, pm?: number, max?: number }
    assetUrls: string[]
  }> = []

  // Index each test's flattened queId -> question metadata
  const indexedPerTest = new Map<string, Map<number, {
    subject: string
    section: string
    qKey: string
    secQueId: number
    queId: number
    qObj: Record<string, unknown>
  }>>()

  for (const [tId, tRow] of testsById.entries()) {
    const map = new Map<number, {
      subject: string
      section: string
      qKey: string
      secQueId: number
      queId: number
      qObj: Record<string, unknown>
    }>()
    const cleanMeta = sanitizeTestMetadata(tRow.metadata_json) as { testData?: Record<string, Record<string, Record<string, Record<string, unknown>>>> }
    let runningQueId = 1
    for (const [subject, subjectData] of Object.entries(cleanMeta?.testData || {})) {
      for (const [section, sectionData] of Object.entries(subjectData || {})) {
        let secQueIdx = 1
        for (const [qKey, qObj] of Object.entries(sectionData || {})) {
          const explicitSecQueId = typeof qObj.secQueId === 'number' ? qObj.secQueId : secQueIdx
          const explicitQueId = typeof qObj.queId === 'number' ? qObj.queId : runningQueId
          map.set(explicitQueId, {
            subject,
            section,
            qKey,
            secQueId: explicitSecQueId,
            queId: explicitQueId,
            qObj,
          })
          // Also index by runningQueId if different
          if (!map.has(runningQueId)) {
            map.set(runningQueId, {
              subject,
              section,
              qKey,
              secQueId: explicitSecQueId,
              queId: runningQueId,
              qObj,
            })
          }
          secQueIdx++
          runningQueId++
        }
      }
    }
    indexedPerTest.set(tId, map)
  }

  for (const ref of targetRefs) {
    const tRow = testsById.get(ref.testId)
    const entry = indexedPerTest.get(ref.testId)?.get(ref.queId)
    if (!tRow || !entry) continue

    const manifest = (tRow.asset_manifest || {}) as Record<string, string[]>
    const filenames = manifest[`${entry.section}:${entry.secQueId}`]
      || manifest[`${entry.section}:${entry.qKey}`]
      || []

    questions.push({
      retestQueId: questions.length + 1,
      sourceTestId: ref.testId,
      sourceTestTitle: tRow.title,
      sourceSubject: entry.subject,
      sourceSection: entry.section,
      sourceQuestionKey: entry.qKey,
      sourceQueId: entry.queId,
      sourceSecQueId: entry.secQueId,
      type: String(entry.qObj.type || 'mcq'),
      answerOptions: typeof entry.qObj.answerOptions === 'string' ? entry.qObj.answerOptions : undefined,
      answerOptionsCounterType: entry.qObj.answerOptionsCounterType as Record<string, string> | undefined,
      marks: (entry.qObj.marks as { cm: number, im: number, pm?: number, max?: number }) || { cm: 4, im: -1 },
      assetUrls: filenames.map(f => `/api/asset/${ref.testId}/${encodeURIComponent(f)}`),
    })
  }

  return {
    title: `Mini Error Retest (${questions.length} Qs)`,
    durationSec: Math.max(300, questions.length * 150),
    questions,
  }
})
