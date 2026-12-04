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

export function getSubjectIdealTimeSec(subject: string): number {
  const s = subject.trim().toLowerCase()
  if (s.includes('chem')) return 90
  if (s.includes('phy')) return 150
  if (s.includes('math')) return 180
  return 120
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
      const userNum = Number(answer)
      const isMatch = (
        answer === questionCorrectAnswer
        || (Number.isFinite(userNum) && !Array.isArray(questionCorrectAnswer) && Number(questionCorrectAnswer) === userNum)
        || (Array.isArray(questionCorrectAnswer) && questionCorrectAnswer.map(Number).includes(userNum))
      )
      if (isMatch && answer !== null && answer !== undefined && answer !== '') {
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
        else {
          const targetFloat = parseFloat(maybeRangeAnswerStr)
          if (Number.isFinite(answerFloat) && Number.isFinite(targetFloat) && Math.abs(targetFloat - answerFloat) < 1e-6) {
            result.marks = marks.cm
            result.status = 'correct'
            result.accuracyNumerator = 1
            return result
          }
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
      const userAnswers = new Set(Array.isArray(answer) ? (answer as number[]).map(Number) : [])
      const correctAnswers = new Set(Array.isArray(questionCorrectAnswer) ? (questionCorrectAnswer as number[]).map(Number) : [])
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

export interface AnalyticsBucketSummary {
  count: number
  timeSpentSec: number
  queIds: number[]
}

export interface AnalyticsPhaseMetric {
  label: string
  startMin: number
  endMin: number
  timeSpentSec: number
  attempts: number
  correct: number
  incorrect: number
  accuracy: number
  marksDelta: number
}

export interface AnalyticsPainfulQuestion {
  queId: number
  secQueId: number
  section: string
  subject: string
  reasonTags: Array<'overtime_wrong' | 'confused_unattempted' | 'flipped_right_to_wrong'>
  timeSpentSec: number
  idealTimeSec: number
  visitCount: number
  resultStatus: QuestionResult['status']
  marksLost: number
}

export interface AnalyticsQuestionJourneyItem {
  queId: number
  secQueId: number
  section: string
  subject: string
  visitCount: number
  firstVisitElapsedSec: number | null
  totalTimeSec: number
  finalStatus: TestResultQuestionData['status']
  resultStatus: QuestionResult['status']
  wrongAttemptPreviouslyCorrect: boolean
  previouslyCorrectAnswer: QuestionAnswer | null
  answerHistory: Array<{
    elapsedSec: number
    eventType: TestLog['type']
    answer: QuestionAnswer
  }>
}

export interface DeepAnalyticsPayload {
  score: number
  maxMarks: number
  accuracy: number
  attemptRate: number
  totalQuestions: number
  attemptedCount: number
  correctCount: number
  incorrectCount: number
  partialCount: number
  unattemptedCount: number
  notVisitedCount: number
  totalTimeSec: number
  wastedTimeSec: number
  incorrectTimeSec: number
  unattemptedTimeSec: number
  correctTimeSec: number
  scorePotential: Array<{
    reductionPercent: 25 | 50 | 75 | 100
    questionsFixed: number
    potentialScore: number
    noNegativeScore: number
    potentialAccuracy: number
    scoreGain: number
  }>
  attemptBuckets: {
    idealTimesBySubject: Record<string, number>
    perfect: AnalyticsBucketSummary
    wasted: AnalyticsBucketSummary
    overtime: AnalyticsBucketSummary
    confused: AnalyticsBucketSummary
  }
  timeQuality: {
    correctTimeSec: number
    incorrectTimeSec: number
    unattemptedTimeSec: number
    totalTimeSec: number
    productiveRatioPercent: number
  }
  phaseBreakdown: AnalyticsPhaseMetric[]
  fatigueAlert: {
    triggered: boolean
    earlyAccuracy: number
    lateAccuracy: number
    lateIncorrectCount: number
    message: string
  }
  subjectOrderStrategy: {
    attemptOrder: string[]
    subjectSwitches: number
    segments: Array<{
      subject: string
      startMin: number
      endMin: number
      durationSec: number
      questionsVisited: number
      answersSaved: number
    }>
  }
  questionJourney: {
    visitOrder: Array<{
      step: number
      queId: number
      secQueId: number
      section: string
      subject: string
      elapsedSec: number
      durationSec: number
      eventType: TestLog['type']
    }>
    perQuestion: AnalyticsQuestionJourneyItem[]
    previouslyCorrectWrongQueIds: number[]
  }
  painfulQuestions: AnalyticsPainfulQuestion[]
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
    attemptRate: number
    correct: number
    incorrect: number
    partial: number
    unattempted: number
    notVisited: number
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
  startedAt?: number
  finishedAt?: number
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
    startedAt,
    finishedAt,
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
    testStartTime: startedAt ?? startedLog?.timestamp ?? Date.now(),
    testEndTime: finishedAt ?? finishedLog?.timestamp ?? Date.now(),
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

  // ---- Deep Telemetry & Exam Analytics ----
  let correctTimeSec = 0
  let incorrectTimeSec = 0
  let unattemptedTimeSec = 0
  let partialCount = 0
  let unattemptedCount = 0
  let notVisitedCount = 0

  const idealTimesBySubject: Record<string, number> = {}
  const attemptBuckets = {
    idealTimesBySubject,
    perfect: { count: 0, timeSpentSec: 0, queIds: [] as number[] },
    wasted: { count: 0, timeSpentSec: 0, queIds: [] as number[] },
    overtime: { count: 0, timeSpentSec: 0, queIds: [] as number[] },
    confused: { count: 0, timeSpentSec: 0, queIds: [] as number[] },
  }

  const incorrectQuestions: TestResultQuestionData[] = []
  const subjectBreakdown: DeepAnalyticsPayload['subjectBreakdown'] = []

  for (const [subject, subjectData] of Object.entries(testResultData)) {
    const idealTime = getSubjectIdealTimeSec(subject)
    idealTimesBySubject[subject] = idealTime

    let subScore = 0
    let subMax = 0
    let subCorrect = 0
    let subIncorrect = 0
    let subPartial = 0
    let subUnattempted = 0
    let subNotVisited = 0
    let subTotalQ = 0
    let subAttempted = 0
    let subTime = 0
    let subAccNum = 0
    let subAccDen = 0

    for (const sectionData of Object.values(subjectData)) {
      for (const q of Object.values(sectionData)) {
        if (q.result.status === 'notConsidered') continue
        subTotalQ++
        subMax += q.marks.max ?? q.marks.cm
        subScore += q.result.marks
        const qTime = Math.max(0, Math.round(q.timeSpent || 0))
        subTime += qTime

        if (q.status === 'notVisited') {
          subNotVisited++
          notVisitedCount++
        }
        if (q.status === 'answered' || q.status === 'markedAnswered') {
          subAttempted++
        }

        if (q.result.status === 'correct' || q.result.status === 'bonus' || q.result.status === 'dropped') {
          subCorrect++
          correctTimeSec += qTime
          if (q.result.status === 'correct') {
            subAccNum += q.result.accuracyNumerator
            subAccDen += 1
          }

          if (qTime <= idealTime) {
            attemptBuckets.perfect.count++
            attemptBuckets.perfect.timeSpentSec += qTime
            attemptBuckets.perfect.queIds.push(q.queId)
          }
          else {
            attemptBuckets.overtime.count++
            attemptBuckets.overtime.timeSpentSec += qTime
            attemptBuckets.overtime.queIds.push(q.queId)
          }
        }
        else if (q.result.status === 'incorrect') {
          subIncorrect++
          incorrectTimeSec += qTime
          subAccDen += 1
          incorrectQuestions.push(q)

          attemptBuckets.wasted.count++
          attemptBuckets.wasted.timeSpentSec += qTime
          attemptBuckets.wasted.queIds.push(q.queId)
        }
        else if (q.result.status === 'partial') {
          subPartial++
          partialCount++
          correctTimeSec += qTime
          subAccNum += q.result.accuracyNumerator
          subAccDen += 1

          if (qTime <= idealTime) {
            attemptBuckets.perfect.count++
            attemptBuckets.perfect.timeSpentSec += qTime
            attemptBuckets.perfect.queIds.push(q.queId)
          }
          else {
            attemptBuckets.overtime.count++
            attemptBuckets.overtime.timeSpentSec += qTime
            attemptBuckets.overtime.queIds.push(q.queId)
          }
        }
        else {
          subUnattempted++
          unattemptedCount++
          unattemptedTimeSec += qTime

          if (qTime > 0) {
            attemptBuckets.confused.count++
            attemptBuckets.confused.timeSpentSec += qTime
            attemptBuckets.confused.queIds.push(q.queId)
          }
        }
      }
    }

    subjectBreakdown.push({
      subject,
      score: Math.round(subScore * 100) / 100,
      maxMarks: Math.round(subMax * 100) / 100,
      accuracy: subAccDen ? Math.round((subAccNum / subAccDen) * 10000) / 100 : 0,
      attemptRate: subTotalQ ? Math.round((subAttempted / subTotalQ) * 10000) / 100 : 0,
      correct: subCorrect,
      incorrect: subIncorrect,
      partial: subPartial,
      unattempted: subUnattempted,
      notVisited: subNotVisited,
      totalQuestions: subTotalQ,
      timeSpentSec: subTime,
    })
  }

  const score = Math.round((computedOverview.marksObtained?.all ?? 0) * 100) / 100
  const maxMarks = Math.round((computedOverview.maxMarks?.all ?? 0) * 100) / 100
  const accuracy = computedOverview.accuracy?.all ?? 0
  const totalQuestions = computedOverview.totalQuestions?.all ?? 0
  const attemptedCount = computedOverview.qAttempted?.all ?? 0
  const attemptRate = totalQuestions ? Math.round((attemptedCount / totalQuestions) * 10000) / 100 : 0
  const totalTimeSec = computedOverview.totalTimeSpent?.all ?? 0

  // Score Potential (25%, 50%, 75%, 100% fewer errors)
  const sortedIncorrect = [...incorrectQuestions].sort((a, b) => {
    const lossA = Math.abs(a.marks?.cm ?? 4) + Math.abs(a.marks?.im ?? 1)
    const lossB = Math.abs(b.marks?.cm ?? 4) + Math.abs(b.marks?.im ?? 1)
    return lossB - lossA
  })
  const baseDen = (computedOverview.correctQ?.all ?? 0) + partialCount + incorrectQuestions.length
  const baseAccNum = (computedOverview.correctQ?.all ?? 0) + partialCount * 0.5

  const scorePotential: DeepAnalyticsPayload['scorePotential'] = ([25, 50, 75, 100] as const).map((pct) => {
    const fixedCount = Math.round((sortedIncorrect.length * pct) / 100)
    const fixedItems = sortedIncorrect.slice(0, fixedCount)
    const penaltySaved = fixedItems.reduce((acc, q) => acc + Math.abs(q.marks?.im ?? 1), 0)
    const marksGainedIfCorrect = fixedItems.reduce((acc, q) => acc + Math.abs(q.marks?.cm ?? 4) + Math.abs(q.marks?.im ?? 1), 0)
    const potentialScore = Math.round((score + marksGainedIfCorrect) * 100) / 100
    const noNegativeScore = Math.round((score + penaltySaved) * 100) / 100
    const potentialAccuracy = baseDen > 0
      ? Math.round((Math.min(baseDen, baseAccNum + fixedCount) / baseDen) * 10000) / 100
      : 0

    return {
      reductionPercent: pct,
      questionsFixed: fixedCount,
      potentialScore,
      noNegativeScore,
      potentialAccuracy,
      scoreGain: Math.round(marksGainedIfCorrect * 100) / 100,
    }
  })

  // Walk testLogs for Phase Breakdown, Subject-Order Strategy, Question Journey & Right->Wrong detection
  const sortedLogs = [...testLogs].sort((a, b) => a.timestamp - b.timestamp)
  const initialRemainingSec = startedLog?.testTime ?? testConfig.testDurationInSeconds ?? 10800
  const getElapsedSec = (log: TestLog) => Math.max(0, initialRemainingSec - (log.testTime ?? initialRemainingSec))

  // 6 30-min phases (0-30m .. 150-180m)
  const phaseBreakdown: AnalyticsPhaseMetric[] = Array.from({ length: 6 }, (_, idx) => ({
    label: `${idx * 30}-${(idx + 1) * 30}m`,
    startMin: idx * 30,
    endMin: (idx + 1) * 30,
    timeSpentSec: 0,
    attempts: 0,
    correct: 0,
    incorrect: 0,
    accuracy: 0,
    marksDelta: 0,
  }))

  const visitsMap = new Map<number, number>()
  const firstVisitMap = new Map<number, number>()
  const answerHistoryMap = new Map<number, AnalyticsQuestionJourneyItem['answerHistory']>()
  const wasEverCorrectMap = new Map<number, { isCorrect: boolean, answer: QuestionAnswer | null }>()
  const visitOrder: DeepAnalyticsPayload['questionJourney']['visitOrder'] = []

  const answerFlips = {
    totalFlips: 0,
    rightToWrong: 0,
    wrongToRight: 0,
    wrongToWrong: 0,
    clearedAnswer: 0,
  }

  // Track subject strategy segments
  const strategySegments: DeepAnalyticsPayload['subjectOrderStrategy']['segments'] = []
  const attemptOrder: string[] = []
  let activeSubjectSegment: (typeof strategySegments)[number] | null = null
  let activeSegVisitedQueIds = new Set<number>()

  const getLogSubject = (queId: number, section?: string) => {
    const q = flatQuestionsByQueId.get(queId)
    if (q?.subject) return q.subject
    if (section) {
      for (const [sub, subData] of Object.entries(testResultData)) {
        if (section in subData) return sub
      }
    }
    return 'General'
  }

  let prevElapsed = 0
  let prevQueId: number | null = null
  const finalSavedPhasePerQue = new Map<number, number>()

  for (const log of sortedLogs) {
    const elapsedSec = getElapsedSec(log)
    const phaseIdx = Math.min(5, Math.floor(elapsedSec / 1800))
    const qId = log.current?.queId
    const deltaSec = Math.max(0, elapsedSec - prevElapsed)

    if (prevQueId !== null && deltaSec > 0 && deltaSec <= testConfig.testDurationInSeconds) {
      const prevPhaseIdx = Math.min(5, Math.floor(prevElapsed / 1800))
      phaseBreakdown[prevPhaseIdx]!.timeSpentSec += deltaSec
    }

    if (qId && flatQuestionsByQueId.has(qId)) {
      const q = flatQuestionsByQueId.get(qId)!
      const subj = getLogSubject(qId, log.current?.section)

      if (log.type === 'currentQuestion' || log.type === 'testStarted' || log.type === 'testResumed') {
        visitsMap.set(qId, (visitsMap.get(qId) || 0) + 1)
        if (!firstVisitMap.has(qId)) {
          firstVisitMap.set(qId, elapsedSec)
        }

        visitOrder.push({
          step: visitOrder.length + 1,
          queId: qId,
          secQueId: q.secQueId,
          section: q.section,
          subject: subj,
          elapsedSec,
          durationSec: Math.max(0, Math.round(log.current?.timeSpent || 0)),
          eventType: log.type,
        })

        // Subject strategy tracking
        if (!activeSubjectSegment || activeSubjectSegment.subject !== subj) {
          if (activeSubjectSegment) {
            activeSubjectSegment.endMin = Math.round((elapsedSec / 60) * 100) / 100
            activeSubjectSegment.durationSec = Math.max(0, elapsedSec - Math.round(activeSubjectSegment.startMin * 60))
            activeSubjectSegment.questionsVisited = activeSegVisitedQueIds.size
            strategySegments.push(activeSubjectSegment)
          }
          activeSegVisitedQueIds = new Set([qId])
          activeSubjectSegment = {
            subject: subj,
            startMin: Math.round((elapsedSec / 60) * 100) / 100,
            endMin: Math.round((elapsedSec / 60) * 100) / 100,
            durationSec: 0,
            questionsVisited: 1,
            answersSaved: 0,
          }
        }
        else {
          activeSegVisitedQueIds.add(qId)
        }
      }

      // Inspect intermediate & saved answers for "Wrong Attempt, Previously Correct" + flips
      const candidateAnswers: QuestionAnswer[] = []
      if (log.type === 'currentAnswer' && log.actionDetails && 'currentAnswer' in log.actionDetails) {
        candidateAnswers.push(log.actionDetails.currentAnswer as QuestionAnswer)
      }
      if (log.type === 'answerSaved') {
        if (log.actionDetails && 'prevAnswer' in log.actionDetails) {
          candidateAnswers.push(log.actionDetails.prevAnswer as QuestionAnswer)
        }
        candidateAnswers.push(log.current.answer)
        finalSavedPhasePerQue.set(qId, phaseIdx)

        if (!attemptOrder.includes(subj)) {
          attemptOrder.push(subj)
        }
        if (activeSubjectSegment && activeSubjectSegment.subject === subj) {
          activeSubjectSegment.answersSaved++
        }
      }
      if (log.type === 'answerCleared') {
        answerFlips.clearedAnswer++
        if (log.actionDetails && 'prevAnswer' in log.actionDetails) {
          candidateAnswers.push(log.actionDetails.prevAnswer as QuestionAnswer)
        }
      }

      for (const cand of candidateAnswers) {
        if (cand === null || cand === undefined || cand === '') continue
        const history = answerHistoryMap.get(qId) ?? []
        history.push({ elapsedSec, eventType: log.type, answer: cand })
        answerHistoryMap.set(qId, history)

        const evalRes = evaluateQuestionServer({ ...q, status: 'answered', answer: cand }, q.result.correctAnswer)
        if (evalRes.status === 'correct') {
          wasEverCorrectMap.set(qId, { isCorrect: true, answer: cand })
        }
      }

      if (log.type === 'answerSaved') {
        const prevAnswer = log.actionDetails?.prevAnswer as QuestionAnswer | undefined
        const nextAnswer = log.current?.answer
        if (prevAnswer !== null && prevAnswer !== undefined && JSON.stringify(prevAnswer) !== JSON.stringify(nextAnswer)) {
          answerFlips.totalFlips++
          const wasCorrect = evaluateQuestionServer({ ...q, status: 'answered', answer: prevAnswer }, q.result.correctAnswer).status === 'correct'
          const isNowCorrect = q.result.status === 'correct'
          if (wasCorrect && !isNowCorrect) answerFlips.rightToWrong++
          else if (!wasCorrect && isNowCorrect) answerFlips.wrongToRight++
          else if (!wasCorrect && !isNowCorrect) answerFlips.wrongToWrong++
        }
      }
    }

    prevElapsed = elapsedSec
    if (qId) prevQueId = qId
  }

  if (activeSubjectSegment) {
    activeSubjectSegment.endMin = Math.round((prevElapsed / 60) * 100) / 100
    activeSubjectSegment.durationSec = Math.max(0, prevElapsed - Math.round(activeSubjectSegment.startMin * 60))
    activeSubjectSegment.questionsVisited = activeSegVisitedQueIds.size
    strategySegments.push(activeSubjectSegment)
  }

  // Ensure all subjects with answered questions appear in attemptOrder even if testLogs was minimal
  for (const [sub, subData] of Object.entries(testResultData)) {
    const hasAttempt = Object.values(subData).some(sec =>
      Object.values(sec).some(q => q.status === 'answered' || q.status === 'markedAnswered'),
    )
    if (hasAttempt && !attemptOrder.includes(sub)) {
      attemptOrder.push(sub)
    }
  }

  // Attribute question final outcomes into their saved phase
  for (const q of flatQuestionsByQueId.values()) {
    if (q.result.status === 'notConsidered') continue
    if (q.status === 'answered' || q.status === 'markedAnswered') {
      const pIdx = finalSavedPhasePerQue.get(q.queId) ?? 0
      const phase = phaseBreakdown[pIdx]!
      phase.attempts++
      phase.marksDelta += q.result.marks
      if (q.result.status === 'correct' || q.result.status === 'bonus' || q.result.status === 'dropped') {
        phase.correct++
      }
      else if (q.result.status === 'incorrect') {
        phase.incorrect++
      }
    }
  }

  for (const phase of phaseBreakdown) {
    const den = phase.correct + phase.incorrect
    phase.accuracy = den > 0 ? Math.round((phase.correct / den) * 10000) / 100 : 0
    phase.marksDelta = Math.round(phase.marksDelta * 100) / 100
    phase.timeSpentSec = Math.round(phase.timeSpentSec)
  }

  // Late-stage fatigue alert (compare phases 0-3 vs phases 4-5)
  const earlyPhases = phaseBreakdown.slice(0, 4)
  const latePhases = phaseBreakdown.slice(4, 6)
  const earlyCorrect = earlyPhases.reduce((s, p) => s + p.correct, 0)
  const earlyWrong = earlyPhases.reduce((s, p) => s + p.incorrect, 0)
  const lateCorrect = latePhases.reduce((s, p) => s + p.correct, 0)
  const lateWrong = latePhases.reduce((s, p) => s + p.incorrect, 0)
  const earlyAcc = (earlyCorrect + earlyWrong) > 0 ? Math.round((earlyCorrect / (earlyCorrect + earlyWrong)) * 10000) / 100 : 0
  const lateAcc = (lateCorrect + lateWrong) > 0 ? Math.round((lateCorrect / (lateCorrect + lateWrong)) * 10000) / 100 : 0
  const lateTotal = lateCorrect + lateWrong
  const fatigueTriggered = lateTotal >= 3 && (
    (earlyAcc - lateAcc >= 12)
    || ((lateWrong / lateTotal) > 0.45)
  )

  const fatigueAlert = {
    triggered: fatigueTriggered,
    earlyAccuracy: earlyAcc,
    lateAccuracy: lateAcc,
    lateIncorrectCount: lateWrong,
    message: fatigueTriggered
      ? `Late-stage accuracy dropped from ${earlyAcc}% (0-120m) to ${lateAcc}% (120-180m) with ${lateWrong} errors.`
      : 'No significant late-stage accuracy drop detected.',
  }

  // Per-question journey + painful questions
  const perQuestion: AnalyticsQuestionJourneyItem[] = []
  const previouslyCorrectWrongQueIds: number[] = []
  const painfulQuestions: AnalyticsPainfulQuestion[] = []

  let visitedOnce = 0
  let revisited = 0
  let neverVisited = 0
  let maxVisitsOnSingleQ = 0

  for (const q of flatQuestionsByQueId.values()) {
    if (q.result.status === 'notConsidered') continue

    const visitCount = visitsMap.get(q.queId) || (q.status !== 'notVisited' ? 1 : 0)
    if (visitCount === 0) neverVisited++
    else if (visitCount === 1) visitedOnce++
    else revisited++
    if (visitCount > maxVisitsOnSingleQ) maxVisitsOnSingleQ = visitCount

    const prevCorrectRecord = wasEverCorrectMap.get(q.queId)
    const wrongAttemptPreviouslyCorrect = Boolean(
      prevCorrectRecord?.isCorrect && q.result.status === 'incorrect',
    )

    if (wrongAttemptPreviouslyCorrect) {
      previouslyCorrectWrongQueIds.push(q.queId)
    }

    perQuestion.push({
      queId: q.queId,
      secQueId: q.secQueId,
      section: q.section,
      subject: q.subject,
      visitCount,
      firstVisitElapsedSec: firstVisitMap.get(q.queId) ?? null,
      totalTimeSec: Math.max(0, Math.round(q.timeSpent || 0)),
      finalStatus: q.status,
      resultStatus: q.result.status,
      wrongAttemptPreviouslyCorrect,
      previouslyCorrectAnswer: wrongAttemptPreviouslyCorrect ? (prevCorrectRecord?.answer ?? null) : null,
      answerHistory: answerHistoryMap.get(q.queId) ?? [],
    })

    const idealTime = idealTimesBySubject[q.subject] ?? 120
    const qTime = Math.max(0, Math.round(q.timeSpent || 0))
    const reasonTags: AnalyticsPainfulQuestion['reasonTags'] = []

    if (q.result.status === 'incorrect' && qTime > idealTime) {
      reasonTags.push('overtime_wrong')
    }
    if (q.result.status === 'notAnswered' && (qTime >= 30 || visitCount >= 2)) {
      reasonTags.push('confused_unattempted')
    }
    if (wrongAttemptPreviouslyCorrect) {
      reasonTags.push('flipped_right_to_wrong')
    }

    if (reasonTags.length > 0) {
      painfulQuestions.push({
        queId: q.queId,
        secQueId: q.secQueId,
        section: q.section,
        subject: q.subject,
        reasonTags,
        timeSpentSec: qTime,
        idealTimeSec: idealTime,
        visitCount,
        resultStatus: q.result.status,
        marksLost: q.result.status === 'incorrect'
          ? Math.abs(q.marks?.cm ?? 4) + Math.abs(q.marks?.im ?? 1)
          : (q.marks?.cm ?? 4),
      })
    }
  }

  painfulQuestions.sort((a, b) => {
    const scoreA = (a.reasonTags.includes('flipped_right_to_wrong') ? 1000 : 0) + a.timeSpentSec
    const scoreB = (b.reasonTags.includes('flipped_right_to_wrong') ? 1000 : 0) + b.timeSpentSec
    return scoreB - scoreA
  })

  const productiveRatioPercent = totalTimeSec > 0
    ? Math.round((correctTimeSec / totalTimeSec) * 10000) / 100
    : 0

  const analyticsJson: DeepAnalyticsPayload = {
    score,
    maxMarks,
    accuracy,
    attemptRate,
    totalQuestions,
    attemptedCount,
    correctCount: computedOverview.correctQ?.all ?? 0,
    incorrectCount: computedOverview.incorrectQ?.all ?? 0,
    partialCount,
    unattemptedCount,
    notVisitedCount,
    totalTimeSec,
    wastedTimeSec: incorrectTimeSec + unattemptedTimeSec,
    incorrectTimeSec,
    unattemptedTimeSec,
    correctTimeSec,
    scorePotential,
    attemptBuckets,
    timeQuality: {
      correctTimeSec,
      incorrectTimeSec,
      unattemptedTimeSec,
      totalTimeSec,
      productiveRatioPercent,
    },
    phaseBreakdown,
    fatigueAlert,
    subjectOrderStrategy: {
      attemptOrder,
      subjectSwitches: Math.max(0, strategySegments.length - 1),
      segments: strategySegments,
    },
    questionJourney: {
      visitOrder,
      perQuestion,
      previouslyCorrectWrongQueIds,
    },
    painfulQuestions,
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
