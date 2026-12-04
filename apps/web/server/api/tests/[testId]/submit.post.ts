import { z } from 'zod'
import type {
  TestAnswerKeyData,
  TestInterfaceJsonOutput,
  TestLog,
  TestNotes,
  TestSummaryDataTableRow,
} from '#layers/shared/shared/types'
import { requirePaidUser } from '../../../utils/auth'
import { getSupabaseAdmin } from '../../../utils/supabase'
import { gradeAttemptServerSide } from '../../../utils/grading'

const uuidSchema = z.string().uuid()

const submitSchema = z.object({
  testData: z.record(z.string(), z.unknown()),
  testLogs: z.array(z.record(z.string(), z.unknown())),
  testSummary: z.array(z.record(z.string(), z.unknown())),
  startedAt: z.number().finite().optional(),
  finishedAt: z.number().finite().optional(),
  testConfig: z.record(z.string(), z.unknown()).optional(),
  testNotes: z.record(z.string(), z.string()).optional(),
})

export default defineEventHandler(async (event) => {
  const { user } = await requirePaidUser(event)

  const testId = getRouterParam(event, 'testId')
  const parsedId = uuidSchema.safeParse(testId)
  if (!parsedId.success) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid test ID.' })
  }

  const body = await readBody(event)
  const parsedBody = submitSchema.safeParse(body)
  if (!parsedBody.success) {
    throw createError({
      statusCode: 400,
      statusMessage: parsedBody.error.issues[0]?.message || 'Invalid submission payload.',
    })
  }

  const { testData, testLogs, testSummary, startedAt, finishedAt, testConfig, testNotes } = parsedBody.data
  const supabase = getSupabaseAdmin()

  const { data: testRow, error: fetchError } = await supabase
    .from('tests')
    .select('id, title, duration_sec, metadata_json, answer_key_json')
    .eq('id', parsedId.data)
    .maybeSingle()

  if (fetchError) {
    throw createError({
      statusCode: 500,
      statusMessage: `Failed to load test for grading: ${fetchError.message}`,
    })
  }

  if (!testRow) {
    throw createError({ statusCode: 404, statusMessage: 'Test not found.' })
  }

  const metaConfig = ((testRow.metadata_json as Record<string, unknown> | null)?.testConfig || {}) as Record<string, unknown>
  const normalizedConfig = {
    ...metaConfig,
    ...(testConfig || {}),
    testName: (testConfig?.testName as string) || testRow.title,
    testDurationInSeconds: Number(testConfig?.testDurationInSeconds || testRow.duration_sec),
  } as unknown as TestInterfaceJsonOutput['testConfig']

  const graded = gradeAttemptServerSide({
    testConfig: normalizedConfig,
    testData: testData as unknown as TestInterfaceJsonOutput['testData'],
    testSummary: testSummary as unknown as TestSummaryDataTableRow[],
    testLogs: testLogs as unknown as TestLog[],
    startedAt,
    finishedAt,
    testNotes: testNotes as unknown as TestNotes | undefined,
    answerKey: testRow.answer_key_json as TestAnswerKeyData,
  })

  const { data: inserted, error: insertError } = await supabase
    .from('attempts')
    .insert({
      test_id: parsedId.data,
      user_email: user.email,
      score: graded.score,
      max_marks: graded.maxMarks,
      accuracy: graded.accuracy,
      attempt_json: graded.testResultJsonOutput,
      analytics_json: graded.analyticsJson,
    })
    .select('id, score, max_marks, accuracy, created_at')
    .single()

  if (insertError) {
    throw createError({
      statusCode: 500,
      statusMessage: `Failed to save graded attempt: ${insertError.message}`,
    })
  }

  return {
    ok: true,
    attemptId: inserted.id,
    testId: parsedId.data,
    score: Number(inserted.score),
    maxMarks: Number(inserted.max_marks),
    accuracy: Number(inserted.accuracy),
    createdAt: inserted.created_at,
  }
})
