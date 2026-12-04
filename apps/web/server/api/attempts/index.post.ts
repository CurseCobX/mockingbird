import { z } from 'zod'
import type {
  TestAnswerKeyData,
  TestInterfaceJsonOutput,
  TestLog,
  TestNotes,
  TestSummaryDataTableRow,
} from '#layers/shared/shared/types'
import { requirePaidUser } from '../../utils/auth'
import { getSupabaseAdmin } from '../../utils/supabase'
import { gradeAttemptServerSide } from '../../utils/grading'

const submitAttemptSchema = z.object({
  testId: z.string().uuid(),
  testConfig: z.record(z.string(), z.unknown()),
  testData: z.record(z.string(), z.unknown()),
  testSummary: z.array(z.record(z.string(), z.unknown())),
  testLogs: z.array(z.record(z.string(), z.unknown())),
  testNotes: z.record(z.string(), z.string()).optional(),
})

export default defineEventHandler(async (event) => {
  const { user } = await requirePaidUser(event)
  const body = await readBody(event)

  const parsed = submitAttemptSchema.safeParse(body)
  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: parsed.error.issues[0]?.message || 'Invalid attempt payload.',
    })
  }

  const { testId, testConfig, testData, testSummary, testLogs, testNotes } = parsed.data
  const supabase = getSupabaseAdmin()

  const { data: testRow, error: fetchError } = await supabase
    .from('tests')
    .select('id, title, duration_sec, answer_key_json')
    .eq('id', testId)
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

  const normalizedConfig = {
    ...(testConfig as unknown as TestInterfaceJsonOutput['testConfig']),
    testName: (testConfig.testName as string) || testRow.title,
    testDurationInSeconds: Number(testConfig.testDurationInSeconds || testRow.duration_sec),
  }

  const graded = gradeAttemptServerSide({
    testConfig: normalizedConfig,
    testData: testData as unknown as TestInterfaceJsonOutput['testData'],
    testSummary: testSummary as unknown as TestSummaryDataTableRow[],
    testLogs: testLogs as unknown as TestLog[],
    testNotes: testNotes as unknown as TestNotes | undefined,
    answerKey: testRow.answer_key_json as TestAnswerKeyData,
  })

  const { data: inserted, error: insertError } = await supabase
    .from('attempts')
    .insert({
      test_id: testId,
      user_email: user.email,
      score: graded.score,
      max_marks: graded.maxMarks,
      accuracy: graded.accuracy,
      attempt_json: graded.testResultJsonOutput,
      analytics_json: graded.analyticsJson,
    })
    .select('id, score, max_marks, accuracy, analytics_json, created_at')
    .single()

  if (insertError) {
    throw createError({
      statusCode: 500,
      statusMessage: `Failed to save graded attempt: ${insertError.message}`,
    })
  }

  return {
    id: inserted.id,
    testId,
    score: Number(inserted.score),
    maxMarks: Number(inserted.max_marks),
    accuracy: Number(inserted.accuracy),
    analyticsJson: inserted.analytics_json,
    createdAt: inserted.created_at,
  }
})
