import type {
  QuestionAnswer,
  QuestionMsmAnswerType,
  QuestionResult,
  QuestionType,
  TestAnswerKeyData,
  TestInterfaceJsonOutput,
  TestInterfaceQuestionData,
  TestLog,
  TestNotes,
  TestResultData,
  TestResultJsonOutput,
  TestResultOverview,
  TestResultQuestionData,
  TestSummaryDataTableRow,
  ValidQuestionResultStatus,
} from '#layers/shared/shared/types'

const FORBIDDEN_METADATA_KEYS = new Set([
  'answer',
  'status',
  'correctAnswer',
  'testAnswerKey',
  'result',
  'testLogs',
  'timeSpent',
])

export function sanitizeTestMetadata<T>(input: T): T {
  if (Array.isArray(input)) {
    return input.map(item => sanitizeTestMetadata(item)) as unknown as T
  }
  if (input && typeof input === 'object') {
    const out: Record<string, unknown> = {}
    for (const [key, value] of Object.entries(input as Record<string, unknown>)) {
      if (FORBIDDEN_METADATA_KEYS.has(key)) {
        continue
      }
      out[key] = sanitizeTestMetadata(value)
    }
    return out as T
  }
  return input
}

type ValidQuestionResult = Omit<QuestionResult, 'status'> & { status: ValidQuestionResultStatus }

export function evaluateQuestionServer(
  questionData: TestInterfaceQuestionData,
  questionCorrectAnswer: QuestionAnswer,
): ValidQuestionResult {
  const { type, status, answer } = questionData
  const marks = {
    max: Math.abs(questionData.marks?.max || 0),
    cm: Math.abs(questionData.marks?.cm ?? 4),
    pm: Math.abs(questionData.marks?.pm ?? 0),
    im: Math.abs(questionData.marks?.im ?? 1) * -1,
  }

  const result: ValidQuestionResult = {
    marks: 0,
    status: 'notAnswered',
    correctAnswer: questionCorrectAnswer,
    accuracyNumerator: 0,
  }

  if (questionCorrectAnswer === 'DROPPED') {
    result.marks = marks.max || marks.cm
    result.status = 'dropped'
    return result
  }

  if (status === 'answered' || status === 'markedAnswered') {
    if (questionCorrectAnswer === 'BONUS') {
      result.marks = marks.max || marks.cm
      result.status = 'bonus'
      return result
    }

    if (type === 'mcq') {
      if (
        answer === questionCorrectAnswer
        || (Array.isArray(questionCorrectAnswer) && questionCorrectAnswer.includes(answer as number))
      ) {
        result.marks = marks.cm
        result.status = 'correct'
        result.accuracyNumerator = 1
      }
      else {
        result.marks = marks.im
        result.status = 'incorrect'
      }
    }
    else if (type === 'nat') {
      const answerFloat = parseFloat(String(answer))
      const correctAnswerStr = String(questionCorrectAnswer)
      const maybeRangesAnswerStrs = correctAnswerStr.split(',').map(n => n.trim())
      for (const maybeRangeAnswerStr of maybeRangesAnswerStrs) {
        if (maybeRangeAnswerStr.includes('TO')) {
          const [lowerLimit, upperLimit] = maybeRangeAnswerStr.split('TO').map(n => parseFloat(n.trim()))
          if (
            Number.isFinite(answerFloat)
            && Number.isFinite(lowerLimit)
            && Number.isFinite(upperLimit)
            && answerFloat <= upperLimit!
            && answerFloat >= lowerLimit!
          ) {
            result.marks = marks.cm
            result.status = 'correct'
            result.accuracyNumerator = 1
            return result
          }
        }
        else if (Number.isFinite(answerFloat) && parseFloat(maybeRangeAnswerStr) === answerFloat) {
          result.marks = marks.cm
          result.status = 'correct'
          result.accuracyNumerator = 1
          return result
        }
      }
      result.marks = marks.im
      result.status = 'incorrect'
      return result
    }
    else if (type === 'msm') {
      const userAnswerEntries = Object.entries((answer || {}) as QuestionMsmAnswerType)
        .filter(([, cols]) => Array.isArray(cols) && cols.length > 0)
      const correctAnswerEntries = Object.entries((questionCorrectAnswer || {}) as QuestionMsmAnswerType)
        .filter(([, cols]) => Array.isArray(cols) && cols.length > 0)

      const correctAnswerMap = Object.fromEntries(correctAnswerEntries)
      const partialAccuracyDenominator = correctAnswerEntries.length || 1
      let partialAccuracyNumerator = 0
      const questionResultRowsStatus = new Set<'correct' | 'incorrect'>()

      for (const [rowKey, userAnswerRowValues] of userAnswerEntries) {
        const correctAnswerRowValues = correctAnswerMap[rowKey]
        if (
          correctAnswerRowValues
          && new Set(correctAnswerRowValues).size === new Set(userAnswerRowValues).size
          && correctAnswerRowValues.every(n => userAnswerRowValues.includes(n))
        ) {
          result.marks += marks.cm
          questionResultRowsStatus.add('correct')
          partialAccuracyNumerator++
        }
        else {
          result.marks += marks.im
          questionResultRowsStatus.add('incorrect')
        }
      }

      if (questionResultRowsStatus.size === 1) {
        result.status = Array.from(questionResultRowsStatus.values())[0]!
      }
      else if (questionResultRowsStatus.size > 1) {
        result.status = 'partial'
      }

      if (result.status === 'correct') {
        result.accuracyNumerator = 1
      }
      else if (result.status === 'partial') {
        result.accuracyNumerator = Math.round((partialAccuracyNumerator / partialAccuracyDenominator) * 100) / 100
      }
    }
    else {
      const userAnswers = new Set(Array.isArray(answer) ? (answer as number[]) : [])
      const correctAnswers = new Set(Array.isArray(questionCorrectAnswer) ? (questionCorrectAnswer as number[]) : [])
      const isSubset = [...userAnswers].every(a => correctAnswers.has(a))

      if (isSubset && userAnswers.size > 0) {
        if (userAnswers.size === correctAnswers.size) {
          result.marks = marks.cm
          result.status = 'correct'
          result.accuracyNumerator = 1
        }
        else {
          result.marks = marks.pm * userAnswers.size
          result.status = 'partial'
          result.accuracyNumerator = Math.round((userAnswers.size / (correctAnswers.size || 1)) * 100) / 100
        }
      }
      else {
        result.marks = marks.im
        result.status = 'incorrect'
      }
    }
  }

  return result
}

function buildOverview(testResultData: TestResultData): TestResultOverview['overview'] {
  const emptyRecord = (): Record<QuestionType | 'all', number> => ({
    all: 0,
    mcq: 0,
    msq: 0,
    nat: 0,
    msm: 0,
  })

  const overview: Required<TestResultOverview['overview']> = {
    marksObtained: emptyRecord(),
    maxMarks: emptyRecord(),
    marksPercent: emptyRecord(),
    correctQ: emptyRecord(),
    incorrectQ: emptyRecord(),
    qAttempted: emptyRecord(),
    totalQuestions: emptyRecord(),
    qAttemptedPercent: emptyRecord(),
    accuracy: emptyRecord(),
    totalTimeSpent: emptyRecord(),
    avgTimeSpent: emptyRecord(),
  }

  const accuracyAcc: Record<QuestionType, { value: number, total: number }> = {
    mcq: { value: 0, total: 0 },
    msq: { value: 0, total: 0 },
    nat: { value: 0, total: 0 },
    msm: { value: 0, total: 0 },
  }

  for (const subject of Object.values(testResultData)) {
    for (const section of Object.values(subject)) {
      for (const q of Object.values(section)) {
        const qType = q.type
        overview.maxMarks[qType] += q.marks.max ?? q.marks.cm
        if (q.status === 'answered' || q.status === 'markedAnswered') {
          overview.qAttempted[qType] += 1
        }
        overview.totalQuestions[qType] += 1
        overview.totalTimeSpent[qType] += q.timeSpent || 0

        if (!q.result || q.result.status === 'notConsidered') continue

        overview.marksObtained[qType] += q.result.marks
        if (q.result.status === 'correct') overview.correctQ[qType] += 1
        else if (q.result.status === 'incorrect') overview.incorrectQ[qType] += 1

        accuracyAcc[qType].value += q.result.accuracyNumerator
        if (q.result.status === 'correct' || q.result.status === 'incorrect' || q.result.status === 'partial') {
          accuracyAcc[qType].total += 1
        }
      }
    }
  }

  const qTypes: QuestionType[] = ['mcq', 'msq', 'nat', 'msm']
  for (const qt of qTypes) {
    overview.maxMarks.all += overview.maxMarks[qt]
    overview.qAttempted.all += overview.qAttempted[qt]
    overview.totalQuestions.all += overview.totalQuestions[qt]
    overview.totalTimeSpent.all += overview.totalTimeSpent[qt]
    overview.marksObtained.all += overview.marksObtained[qt]
    overview.correctQ.all += overview.correctQ[qt]
    overview.incorrectQ.all += overview.incorrectQ[qt]
  }

  let totalAccVal = 0
  let totalAccDen = 0
  for (const qt of qTypes) {
    totalAccVal += accuracyAcc[qt].value
    totalAccDen += accuracyAcc[qt].total
    overview.accuracy[qt] = accuracyAcc[qt].total
      ? Math.round((accuracyAcc[qt].value / accuracyAcc[qt].total) * 10000) / 100
      : 0
  }
  overview.accuracy.all = totalAccDen ? Math.round((totalAccVal / totalAccDen) * 10000) / 100 : 0

  for (const k of ['all', ...qTypes] as (QuestionType | 'all')[]) {
    overview.qAttemptedPercent[k] = overview.totalQuestions[k]
      ? Math.round((overview.qAttempted[k] / overview.totalQuestions[k]) * 10000) / 100
      : 0
    overview.avgTimeSpent[k] = overview.totalQuestions[k]
      ? Math.round(overview.totalTimeSpent[k] / overview.totalQuestions[k])
      : 0
    overview.marksPercent[k] = overview.maxMarks[k]
      ? Math.round((overview.marksObtained[k] / overview.maxMarks[k]) * 10000) / 100
      : 0
  }

  return overview
}

export interface QuizrrAnalyticsPayload {
  score: number
  maxMarks: number
  accuracy: number
  totalQuestions: number
  attemptedCount: number
  correctCount: number
  incorrectCount: number
  partialCount: number
  unattemptedCount: number
  totalTimeSec: number
  wastedTimeSec: number
  incorrectTimeSec: number
  unattemptedTimeSec: number
  correctTimeSec: number
  answerFlips: {
    totalFlips: number
    rightToWrong: number
    wrongToRight: number
    wrongToWrong: number
    clearedAnswer: number
  }
  subjectBreakdown: Array<{
    subject: string
    score: number
    maxMarks: number
    accuracy: number
    correct: number
    incorrect: number
    partial: number
    unattempted: number
    totalQuestions: number
    timeSpentSec: number
  }>
  revisitStats: {
    visitedOnce: number
    revisited: number
    neverVisited: number
    maxVisitsOnSingleQ: number
  }
}

export function gradeAttemptServerSide(params: {
  testConfig: TestInterfaceJsonOutput['testConfig']
  testData: TestInterfaceJsonOutput['testData']
  testSummary: TestSummaryDataTableRow[]
  testLogs: TestLog[]
  testResultOverview?: TestResultOverview
  testNotes?: TestNotes
  answerKey: TestAnswerKeyData
  appVersion?: string
}) {
  const {
    testConfig,
    testData,
    testSummary,
    testLogs,
    testNotes,
    answerKey,
    appVersion = '2.6.0',
  } = params

  const testResultData: TestResultData = {}
  const flatQuestionsByQueId = new Map<number, TestResultQuestionData>()

  for (const [subject, subjectData] of Object.entries(testData)) {
    testResultData[subject] = {}

    for (const [section, sectionData] of Object.entries(subjectData)) {
      testResultData[subject][section] = {}
      const testResultSectionData = testResultData[subject][section]

      for (const [question, questionData] of Object.entries(sectionData)) {
        const answerEntry = answerKey?.[subject]?.[section]?.[question]
        const correctAnswer = (
          answerEntry && typeof answerEntry === 'object' && 'correctAnswer' in answerEntry
            ? answerEntry.correctAnswer
            : (answerEntry as unknown as QuestionAnswer)
        ) ?? null

        if (correctAnswer === null) {
          throw createError({
            statusCode: 400,
            statusMessage: `Missing answer key entry for (${subject}) ${section}: Q${question}`,
          })
        }

        const cloned = structuredClone(questionData) as TestResultQuestionData
        cloned.result = evaluateQuestionServer(cloned, correctAnswer)
        cloned.oriQueId = parseInt(question, 10)
        cloned.subject = subject
        cloned.section = section
        testResultSectionData[question] = cloned
      }

      const sectionQuestions = Object.values(testResultSectionData)
      const totalOptionalQuestions = testConfig?.additionalData?.[subject]?.sections?.[section]?.optionalQuestions || 0

      if (totalOptionalQuestions > 0) {
        sectionQuestions.sort((a, b) => {
          const isAttemptedA = a.status === 'answered' || a.status === 'markedAnswered'
          const isAttemptedB = b.status === 'answered' || b.status === 'markedAnswered'
          if (isAttemptedA !== isAttemptedB) return isAttemptedA ? -1 : 1
          return a.queId - b.queId
        })
        let i = Math.max(0, sectionQuestions.length - totalOptionalQuestions)
        for (; i < sectionQuestions.length; i++) {
          const q = sectionQuestions[i]!
          q.result.status = 'notConsidered'
          q.result.marks = 0
          q.result.accuracyNumerator = 0
          q.marks.max = 0
        }
      }

      for (const q of Object.values(testResultSectionData)) {
        flatQuestionsByQueId.set(q.queId, q)
      }
    }
  }

  const computedOverview = buildOverview(testResultData)
  const startedLog = testLogs.find(l => l.type === 'testStarted')
  const finishedLog = [...testLogs].reverse().find(l => l.type === 'testFinished')

  const testResultOverview: TestResultOverview = {
    testName: testConfig.testName,
    testStartTime: startedLog?.timestamp ?? Date.now(),
    testEndTime: finishedLog?.timestamp ?? Date.now(),
    testDuration: testConfig.testDurationInSeconds,
    overview: computedOverview,
  }

  const testResultJsonOutput: TestResultJsonOutput = {
    appVersion,
    generatedBy: 'testResultsPage',
    testConfig,
    testSummary,
    testLogs,
    testResultData,
    testResultOverview,
    ...(testNotes ? { testNotes } : {}),
  }

  // Compute Quizrr-grade analytics
  let correctTimeSec = 0
  let incorrectTimeSec = 0
  let unattemptedTimeSec = 0
  let partialCount = 0
  let unattemptedCount = 0

  const subjectBreakdown: QuizrrAnalyticsPayload['subjectBreakdown'] = []

  for (const [subject, subjectData] of Object.entries(testResultData)) {
    let subScore = 0
    let subMax = 0
    let subCorrect = 0
    let subIncorrect = 0
    let subPartial = 0
    let subUnattempted = 0
    let subTotalQ = 0
    let subTime = 0
    let subAccNum = 0
    let subAccDen = 0

    for (const sectionData of Object.values(subjectData)) {
      for (const q of Object.values(sectionData)) {
        if (q.result.status === 'notConsidered') continue
        subTotalQ++
        subMax += q.marks.max ?? q.marks.cm
        subScore += q.result.marks
        subTime += q.timeSpent || 0

        if (q.result.status === 'correct' || q.result.status === 'bonus' || q.result.status === 'dropped') {
          subCorrect++
          correctTimeSec += q.timeSpent || 0
          if (q.result.status === 'correct') {
            subAccNum += q.result.accuracyNumerator
            subAccDen += 1
          }
        }
        else if (q.result.status === 'incorrect') {
          subIncorrect++
          incorrectTimeSec += q.timeSpent || 0
          subAccDen += 1
        }
        else if (q.result.status === 'partial') {
          subPartial++
          partialCount++
          correctTimeSec += q.timeSpent || 0
          subAccNum += q.result.accuracyNumerator
          subAccDen += 1
        }
        else {
          subUnattempted++
          unattemptedCount++
          unattemptedTimeSec += q.timeSpent || 0
        }
      }
    }

    subjectBreakdown.push({
      subject,
      score: Math.round(subScore * 100) / 100,
      maxMarks: Math.round(subMax * 100) / 100,
      accuracy: subAccDen ? Math.round((subAccNum / subAccDen) * 10000) / 100 : 0,
      correct: subCorrect,
      incorrect: subIncorrect,
      partial: subPartial,
      unattempted: subUnattempted,
      totalQuestions: subTotalQ,
      timeSpentSec: subTime,
    })
  }

  // Analyze answer flips and visits from testLogs
  const visitsMap = new Map<number, number>()
  const answerFlips = {
    totalFlips: 0,
    rightToWrong: 0,
    wrongToRight: 0,
    wrongToWrong: 0,
    clearedAnswer: 0,
  }

  for (const log of testLogs) {
    if (log.type === 'currentQuestion' && log.current?.queId) {
      visitsMap.set(log.current.queId, (visitsMap.get(log.current.queId) || 0) + 1)
    }
    if (log.type === 'answerCleared') {
      answerFlips.clearedAnswer++
    }
    if (log.type === 'answerSaved') {
      const prevAnswer = log.actionDetails?.prevAnswer
      const nextAnswer = log.current?.answer
      if (prevAnswer !== null && prevAnswer !== undefined && JSON.stringify(prevAnswer) !== JSON.stringify(nextAnswer)) {
        answerFlips.totalFlips++
        const q = flatQuestionsByQueId.get(log.current.queId)
        if (q) {
          const wasCorrect = evaluateQuestionServer({ ...q, status: 'answered', answer: prevAnswer as QuestionAnswer }, q.result.correctAnswer).status === 'correct'
          const isNowCorrect = q.result.status === 'correct'
          if (wasCorrect && !isNowCorrect) answerFlips.rightToWrong++
          else if (!wasCorrect && isNowCorrect) answerFlips.wrongToRight++
          else if (!wasCorrect && !isNowCorrect) answerFlips.wrongToWrong++
        }
      }
    }
  }

  let visitedOnce = 0
  let revisited = 0
  let neverVisited = 0
  let maxVisitsOnSingleQ = 0

  for (const q of flatQuestionsByQueId.values()) {
    const visits = visitsMap.get(q.queId) || (q.status !== 'notVisited' ? 1 : 0)
    if (visits === 0) neverVisited++
    else if (visits === 1) visitedOnce++
    else revisited++
    if (visits > maxVisitsOnSingleQ) maxVisitsOnSingleQ = visits
  }

  const score = Math.round((computedOverview.marksObtained?.all ?? 0) * 100) / 100
  const maxMarks = Math.round((computedOverview.maxMarks?.all ?? 0) * 100) / 100
  const accuracy = computedOverview.accuracy?.all ?? 0

  const analyticsJson: QuizrrAnalyticsPayload = {
    score,
    maxMarks,
    accuracy,
    totalQuestions: computedOverview.totalQuestions?.all ?? 0,
    attemptedCount: computedOverview.qAttempted?.all ?? 0,
    correctCount: computedOverview.correctQ?.all ?? 0,
    incorrectCount: computedOverview.incorrectQ?.all ?? 0,
    partialCount,
    unattemptedCount,
    totalTimeSec: computedOverview.totalTimeSpent?.all ?? 0,
    wastedTimeSec: incorrectTimeSec + unattemptedTimeSec,
    incorrectTimeSec,
    unattemptedTimeSec,
    correctTimeSec,
    answerFlips,
    subjectBreakdown,
    revisitStats: {
      visitedOnce,
      revisited,
      neverVisited,
      maxVisitsOnSingleQ,
    },
  }

  return {
    score,
    maxMarks,
    accuracy,
    testResultJsonOutput,
    analyticsJson,
  }
}
