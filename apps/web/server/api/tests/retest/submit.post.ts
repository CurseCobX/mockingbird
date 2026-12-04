import { z } from 'zod'
import type {
  QuestionAnswer,
  QuestionMarks,
  QuestionType,
  TestAnswerKeyData,
} from '#layers/shared/shared/types'
import { requirePaidUser } from '../../../utils/auth'
import { getSupabaseAdmin } from '../../../utils/supabase'
import { evaluateQuestionServer } from '../../../utils/grading'

const retestSubmitSchema = z.object({
  items: z.array(z.object({
    retestQueId: z.number().int().positive(),
    sourceTestId: z.string().uuid(),
    sourceSubject: z.string(),
    sourceSection: z.string(),
    sourceQuestionKey: z.string(),
    type: z.enum(['mcq', 'msq', 'nat', 'msm']),
    status: z.enum(['answered', 'notAnswered', 'notVisited', 'marked', 'markedAnswered']),
    answer: z.unknown(),
    timeSpent: z.number().finite().nonnegative(),
    marks: z.object({
      cm: z.number(),
      im: z.number(),
      pm: z.number().optional(),
      max: z.number().optional(),
    }),
  })),
})

export default defineEventHandler(async (event) => {
  await requirePaidUser(event)

  const body = await readBody(event)
  const parsed = retestSubmitSchema.safeParse(body)
  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: parsed.error.issues[0]?.message || 'Invalid retest submission.',
    })
  }

  const { items } = parsed.data
  const uniqueTestIds = [...new Set(items.map(i => i.sourceTestId))]
  const supabase = getSupabaseAdmin()

  const { data: testsRows, error } = await supabase
    .from('tests')
    .select('id, answer_key_json')
    .in('id', uniqueTestIds)

  if (error) {
    throw createError({ statusCode: 500, statusMessage: `Failed loading answer keys: ${error.message}` })
  }

  const keysByTest = new Map<string, TestAnswerKeyData>(
    (testsRows || []).map(t => [t.id, t.answer_key_json as TestAnswerKeyData]),
  )

  let score = 0
  let maxMarks = 0
  let correct = 0
  let incorrect = 0
  let unattempted = 0
  let totalTimeSec = 0

  const results = items.map((item) => {
    const keyTree = keysByTest.get(item.sourceTestId)
    const keyEntry = keyTree?.[item.sourceSubject]?.[item.sourceSection]?.[item.sourceQuestionKey]
    const correctAnswer = (
      keyEntry && typeof keyEntry === 'object' && 'correctAnswer' in keyEntry
        ? keyEntry.correctAnswer
        : (keyEntry as unknown as QuestionAnswer)
    ) ?? null

    const marks = item.marks as QuestionMarks
    maxMarks += marks.max ?? marks.cm
    totalTimeSec += Math.round(item.timeSpent)

    if (correctAnswer === null) {
      unattempted++
      return {
        retestQueId: item.retestQueId,
        sourceTestId: item.sourceTestId,
        sourceSection: item.sourceSection,
        status: 'notAnswered' as const,
        marks: 0,
        correctAnswer: null,
        userAnswer: item.answer as QuestionAnswer,
        timeSpent: Math.round(item.timeSpent),
      }
    }

    const evalRes = evaluateQuestionServer(
      {
        queId: item.retestQueId,
        secQueId: item.retestQueId,
        type: item.type as QuestionType,
        status: item.status,
        answer: (item.answer ?? null) as QuestionAnswer,
        timeSpent: item.timeSpent,
        marks,
        pdfData: [],
      },
      correctAnswer,
    )

    score += evalRes.marks
    if (evalRes.status === 'correct' || evalRes.status === 'bonus' || evalRes.status === 'dropped') correct++
    else if (evalRes.status === 'incorrect') incorrect++
    else unattempted++

    return {
      retestQueId: item.retestQueId,
      sourceTestId: item.sourceTestId,
      sourceSection: item.sourceSection,
      status: evalRes.status,
      marks: evalRes.marks,
      correctAnswer: evalRes.correctAnswer,
      userAnswer: item.answer as QuestionAnswer,
      timeSpent: Math.round(item.timeSpent),
    }
  })

  const den = correct + incorrect
  const accuracy = den > 0 ? Math.round((correct / den) * 10000) / 100 : 0

  return {
    ok: true,
    score: Math.round(score * 100) / 100,
    maxMarks: Math.round(maxMarks * 100) / 100,
    accuracy,
    correct,
    incorrect,
    unattempted,
    totalTimeSec,
    results,
  }
})
