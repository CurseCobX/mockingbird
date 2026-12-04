<template>
  <div class="flex flex-col grow min-h-0 overflow-y-auto bg-background text-foreground px-4 py-6 sm:px-8">
    <div v-if="loading" class="m-auto flex flex-col items-center gap-3 py-12">
      <Icon name="mdi:loading" size="2.2rem" class="animate-spin text-emerald-400" />
      <span class="text-slate-400">Loading Quizrr-grade analytics...</span>
    </div>

    <div v-else-if="loadError" class="m-auto text-center space-y-4 py-12">
      <p class="text-rose-400 font-semibold">{{ loadError }}</p>
      <NuxtLink to="/dashboard">
        <BaseButton label="Back to Dashboard" icon-name="mdi:arrow-left" />
      </NuxtLink>
    </div>

    <div v-else-if="attempt && testResultJsonData" class="max-w-7xl mx-auto w-full space-y-6">
      <!-- Header -->
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 class="text-2xl font-bold text-white">{{ attempt.testTitle }} — Analysis</h1>
          <p class="text-xs text-slate-400 mt-0.5">
            Attempted {{ new Date(attempt.createdAt).toLocaleString() }}
          </p>
        </div>
        <div class="flex gap-2">
          <NuxtLink :to="`/test/${attempt.testId}`">
            <BaseButton variant="outline" label="Retake Test" icon-name="mdi:replay" />
          </NuxtLink>
          <NuxtLink to="/dashboard">
            <BaseButton variant="outline" label="Dashboard" icon-name="material-symbols:dashboard-rounded" />
          </NuxtLink>
        </div>
      </div>

      <!-- Quizrr-Grade Telemetry Cards -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div class="rounded-2xl border border-white/10 bg-white/5 p-4">
          <div class="text-xs uppercase tracking-wider text-slate-400">Score vs Target</div>
          <div class="mt-1 flex items-baseline gap-2">
            <span class="text-2xl font-extrabold text-emerald-400">{{ analytics.score }}</span>
            <span class="text-sm text-slate-400">/ {{ analytics.maxMarks }}</span>
          </div>
          <div class="mt-1 text-xs" :class="analytics.score >= targetScore ? 'text-emerald-300' : 'text-amber-300'">
            Target: {{ targetScore }} ({{ analytics.score >= targetScore ? `+${Math.round(analytics.score - targetScore)}` : `${Math.round(analytics.score - targetScore)}` }})
          </div>
        </div>

        <div class="rounded-2xl border border-white/10 bg-white/5 p-4">
          <div class="text-xs uppercase tracking-wider text-slate-400">Accuracy & Attempts</div>
          <div class="mt-1 text-2xl font-extrabold text-cyan-300">{{ analytics.accuracy }}%</div>
          <div class="mt-1 text-xs text-slate-300">
            {{ analytics.correctCount }} Correct · {{ analytics.incorrectCount }} Wrong · {{ analytics.unattemptedCount }} Left
          </div>
        </div>

        <div class="rounded-2xl border border-white/10 bg-white/5 p-4">
          <div class="text-xs uppercase tracking-wider text-slate-400">Time Discipline</div>
          <div class="mt-1 text-2xl font-extrabold text-amber-300">
            {{ formatDuration(analytics.wastedTimeSec) }} wasted
          </div>
          <div class="mt-1 text-xs text-slate-400">
            Wrong: {{ formatDuration(analytics.incorrectTimeSec) }} · Unattempted: {{ formatDuration(analytics.unattemptedTimeSec) }}
          </div>
        </div>

        <div class="rounded-2xl border border-white/10 bg-white/5 p-4">
          <div class="text-xs uppercase tracking-wider text-slate-400">Answer Flip Tracker</div>
          <div class="mt-1 text-2xl font-extrabold text-fuchsia-300">
            {{ analytics.answerFlips.totalFlips }} Flips
          </div>
          <div class="mt-1 text-xs text-slate-300">
            <span class="text-rose-400">{{ analytics.answerFlips.rightToWrong }} R→W</span> ·
            <span class="text-emerald-400">{{ analytics.answerFlips.wrongToRight }} W→R</span> ·
            <span>{{ analytics.revisitStats.revisited }} Revisited</span>
          </div>
        </div>
      </div>

      <!-- Subject Breakdown -->
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div
          v-for="sub in analytics.subjectBreakdown"
          :key="sub.subject"
          class="rounded-2xl border border-white/10 bg-white/5 p-4 space-y-2"
        >
          <div class="flex items-center justify-between">
            <span class="font-bold text-white">{{ sub.subject }}</span>
            <span class="text-sm font-bold text-emerald-400">{{ sub.score }} / {{ sub.maxMarks }}</span>
          </div>
          <div class="text-xs text-slate-300 flex justify-between">
            <span>Accuracy: {{ sub.accuracy }}%</span>
            <span>Time: {{ formatDuration(sub.timeSpentSec) }}</span>
          </div>
          <div class="text-xs text-slate-400">
            ✓ {{ sub.correct }} · ✗ {{ sub.incorrect }} · ○ {{ sub.unattempted }}
          </div>
        </div>
      </div>

      <!-- Tabs: Overview (pdf2cbt ScoreCard + ECharts), Detailed Breakdown, Bookmark Mistakes -->
      <div class="flex flex-wrap gap-2 border-b border-white/10 pb-3">
        <BaseButton
          :variant="activeTab === 'overview' ? 'default' : 'outline'"
          label="Summary & ECharts"
          icon-name="material-symbols:bar-chart-4-bars-rounded"
          @click="activeTab = 'overview'"
        />
        <BaseButton
          :variant="activeTab === 'detailed' ? 'default' : 'outline'"
          label="Question-by-Question Table"
          icon-name="mdi:table-large"
          @click="activeTab = 'detailed'"
        />
        <BaseButton
          :variant="activeTab === 'notebook' ? 'default' : 'outline'"
          label="Bookmark to Mistake Notebook"
          icon-name="material-symbols:book-2-rounded"
          @click="activeTab = 'notebook'"
        />
      </div>

      <!-- Tab 1: Reused pdf2cbt ScoreCard + ECharts Panels -->
      <div v-show="activeTab === 'overview'" class="space-y-6">
        <div class="flex flex-row justify-center flex-wrap gap-5 py-2">
          <CbtResultsScoreCard
            v-for="(card, idx) in scoreCardsData"
            :key="idx"
            :score-card-data="card"
          />
        </div>
        <CbtResultsChartsPanel
          v-if="showChart"
          :chart-data-state="chartDataState"
          :test-result-questions-data="testResultQuestionsData"
          :chart-colors="chartColors"
        />
      </div>

      <!-- Tab 2: Reused pdf2cbt DetailedPanel -->
      <div v-if="activeTab === 'detailed'">
        <CbtResultsDetailedPanel
          :wait-until="activeTab === 'detailed'"
          :test-result-data="testResultJsonData.testResultData"
          :test-questions="Object.values(testResultQuestionsData)"
          :test-config="testResultJsonData.testConfig"
        />
      </div>

      <!-- Tab 3: Quick Mistake Notebook Bookmarking -->
      <div v-if="activeTab === 'notebook'" class="space-y-4">
        <div class="flex flex-wrap items-center gap-3">
          <select
            v-model="bookmarkFilter"
            class="rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-sm text-white"
          >
            <option value="mistakes">Incorrect & Unattempted</option>
            <option value="incorrect">Incorrect Only</option>
            <option value="all">All Questions</option>
          </select>
          <span class="text-xs text-slate-400">
            Showing {{ bookmarkableQuestions.length }} questions
          </span>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div
            v-for="q in bookmarkableQuestions"
            :key="q.queId"
            class="rounded-2xl border border-white/10 bg-white/5 p-4 space-y-3"
          >
            <div class="flex items-center justify-between">
              <div>
                <span class="font-bold text-white">{{ q.section }} · Q{{ q.secQueId }}</span>
                <span
                  class="ml-2 text-xs font-semibold px-2 py-0.5 rounded-full"
                  :class="q.result.status === 'incorrect' ? 'bg-rose-500/20 text-rose-300' : 'bg-slate-500/20 text-slate-300'"
                >
                  {{ q.result.status }}
                </span>
              </div>
              <span class="text-xs text-slate-400">{{ formatDuration(q.timeSpent) }}</span>
            </div>

            <div class="rounded-lg bg-white p-2 max-h-48 overflow-y-auto">
              <img
                v-for="fname in getAssetFilenames(q)"
                :key="fname"
                :src="`/api/asset/${attempt.testId}/${encodeURIComponent(fname)}`"
                alt="Question"
                class="max-w-full h-auto"
              >
            </div>

            <div class="flex gap-2">
              <select
                v-model="draftTags[q.queId]"
                class="rounded-lg border border-white/15 bg-slate-900 px-2 py-1.5 text-xs text-amber-300"
              >
                <option value="Conceptual Gap">Conceptual Gap</option>
                <option value="Silly Mistake">Silly Mistake</option>
                <option value="Formula Forgotten">Formula Forgotten</option>
                <option value="Time Trap">Time Trap</option>
                <option value="Calculation Error">Calculation Error</option>
              </select>
              <input
                v-model="draftNotes[q.queId]"
                type="text"
                placeholder="Quick note..."
                class="flex-1 rounded-lg border border-white/15 bg-slate-900 px-2.5 py-1.5 text-xs text-white"
              >
              <BaseButton
                size="sm"
                :label="savedBookmarkIds.has(q.queId) ? 'Saved ✓' : 'Bookmark'"
                @click="saveToNotebook(q)"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { LineSeriesOption, PieSeriesOption } from 'echarts/types/dist/shared'
import type { QuizrrAnalyticsPayload } from '../../../server/utils/grading'

interface AttemptDetailResponse {
  id: string
  testId: string
  testTitle: string
  score: number
  maxMarks: number
  accuracy: number
  attemptJson: TestResultJsonOutput
  analyticsJson: QuizrrAnalyticsPayload
  assetManifest: Record<string, string[]>
  createdAt: string
}

const route = useRoute()
const attemptId = computed(() => String(route.params.attemptId))
const { session } = useMockingbirdSession()

const loading = ref(true)
const loadError = ref('')
const attempt = ref<AttemptDetailResponse | null>(null)
const activeTab = ref<'overview' | 'detailed' | 'notebook'>('overview')
const showChart = ref(false)

const bookmarkFilter = ref<'mistakes' | 'incorrect' | 'all'>('mistakes')
const draftTags = reactive<Record<number, string>>({})
const draftNotes = reactive<Record<number, string>>({})
const savedBookmarkIds = reactive(new Set<number>())

const targetScore = computed(() => session.value?.user?.targetScore ?? 200)
const analytics = computed(() => attempt.value!.analyticsJson)
const testResultJsonData = computed(() => attempt.value?.attemptJson || null)
const testResultQuestionsData = shallowRef<Record<number | string, TestResultQuestionData>>({})
const scoreCardsData = shallowRef<ScoreCardData[]>([])

const chartColors: {
  qStatus: Record<QuestionStatus, string>
  resultStatus: Record<QuestionResult['status'], string>
} = {
  qStatus: {
    answered: '#BFFF00',
    notAnswered: '#FF5252',
    marked: '#e879f9',
    markedAnswered: '#00ffff',
    notVisited: '#eee',
  },
  resultStatus: {
    correct: '#BFFF00',
    incorrect: '#FF5252',
    partial: '#ffff00',
    dropped: '#e879f9',
    bonus: '#00ffff',
    notAnswered: '#eee',
    notConsidered: '#eee',
  },
}

const chartDataState = reactive<{
  testQuestionsSummary: PieSeriesOption['data']
  timeSpentPerSection: PieSeriesOption['data']
  testJourney: {
    legendData: string[]
    yAxisData: string[]
    series: LineSeriesOption[]
  }
  testResultSummary: PieSeriesOption['data']
}>({
  testQuestionsSummary: [],
  timeSpentPerSection: [],
  testJourney: {
    legendData: [],
    yAxisData: [],
    series: [],
  },
  testResultSummary: [],
})

function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds || 0))
  const m = Math.floor(s / 60)
  const rem = s % 60
  return m > 0 ? `${m}m ${rem}s` : `${rem}s`
}

function getAssetFilenames(q: TestResultQuestionData): string[] {
  const manifest = attempt.value?.assetManifest || {}
  return manifest[`${q.section}:${q.secQueId}`] || manifest[`${q.section}:${q.oriQueId}`] || []
}

const bookmarkableQuestions = computed(() => {
  const all = Object.values(testResultQuestionsData.value)
  if (bookmarkFilter.value === 'incorrect') {
    return all.filter(q => q.result.status === 'incorrect')
  }
  if (bookmarkFilter.value === 'mistakes') {
    return all.filter(q => q.result.status === 'incorrect' || q.result.status === 'notAnswered' || q.result.status === 'partial')
  }
  return all
})

async function saveToNotebook(q: TestResultQuestionData) {
  if (!attempt.value) return
  await $fetch('/api/notebook', {
    method: 'POST',
    body: {
      testId: attempt.value.testId,
      queId: q.queId,
      section: q.section,
      secQueId: q.secQueId,
      assetKeys: getAssetFilenames(q),
      mistakeTag: draftTags[q.queId] || 'Conceptual Gap',
      note: draftNotes[q.queId] || '',
    },
  })
  savedBookmarkIds.add(q.queId)
}

function buildChartsAndScoreCards(data: TestResultJsonOutput, testId: string, manifest: Record<string, string[]>) {
  const questionsMap: Record<number | string, TestResultQuestionData> = {}
  const imgUrlsMap: QuestionsImageUrls = {}

  for (const subjectData of Object.values(data.testResultData)) {
    for (const sectionData of Object.values(subjectData)) {
      for (const q of Object.values(sectionData)) {
        questionsMap[q.queId] = q
        draftTags[q.queId] ??= 'Conceptual Gap'
        const files = manifest[`${q.section}:${q.secQueId}`] || manifest[`${q.section}:${q.oriQueId}`] || []
        imgUrlsMap[q.queId] = files.map(f => `/api/asset/${testId}/${encodeURIComponent(f)}`)
      }
    }
  }
  testResultQuestionsData.value = questionsMap

  const currentResultsID = useCbtResultsCurrentID()
  currentResultsID.value = 1
  const resultsImgUrls = useCbtResultsTestQuestionsImgUrls()
  resultsImgUrls.value[1] = imgUrlsMap

  // Summary pie
  const summary: TestSectionSummary = {
    answered: 0,
    notAnswered: 0,
    notVisited: 0,
    marked: 0,
    markedAnswered: 0,
  }
  for (const row of data.testSummary || []) {
    summary.answered += row.answered || 0
    summary.notAnswered += row.notAnswered || 0
    summary.notVisited += row.notVisited || 0
    summary.marked += row.marked || 0
    summary.markedAnswered += row.markedAnswered || 0
  }
  chartDataState.testQuestionsSummary = [
    { name: 'Answered', value: summary.answered, itemStyle: { color: '#00cc00' } },
    { name: 'Not Answered', value: summary.notAnswered, itemStyle: { color: '#FF0000' } },
    { name: 'Not Visited', value: summary.notVisited, itemStyle: { color: '#BDBDBD' } },
    { name: 'Marked for Review', value: summary.marked, itemStyle: { color: '#8F00FF' } },
    { name: 'Marked for Review & Answered', value: summary.markedAnswered, itemStyle: { color: '#00BABA' } },
  ]

  // Time per section
  const timeBySection: Array<{ value: number, name: string }> = []
  for (const subjectData of Object.values(data.testResultData)) {
    for (const [section, sectionData] of Object.entries(subjectData)) {
      const secTime = Object.values(sectionData).reduce((acc, q) => acc + (q.timeSpent || 0), 0)
      timeBySection.push({ value: secTime, name: section })
    }
  }
  chartDataState.timeSpentPerSection = timeBySection

  // Result status pie
  const colors: Record<QuestionResult['status'], string> = {
    correct: '#00CC00',
    incorrect: '#FF0000',
    partial: '#FDDD60',
    dropped: '#FF8A45',
    bonus: '#58D9F9',
    notAnswered: '#BDBDBD',
    notConsidered: '#BDBDBD',
  }
  const byStatus: Record<string, { count: number, marks: number, sections: Record<string, { count: number, marks: number }> }> = {}
  for (const subjectData of Object.values(data.testResultData)) {
    for (const [section, sectionData] of Object.entries(subjectData)) {
      for (const q of Object.values(sectionData)) {
        if (!q.result || q.result.status === 'notConsidered') continue
        byStatus[q.result.status] ??= { count: 0, marks: 0, sections: {} }
        const bucket = byStatus[q.result.status]!
        bucket.count++
        bucket.marks += q.result.marks
        bucket.sections[section] ??= { count: 0, marks: 0 }
        bucket.sections[section]!.count++
        bucket.sections[section]!.marks += q.result.marks
      }
    }
  }
  chartDataState.testResultSummary = Object.entries(byStatus).map(([status, val]) => ({
    name: utilKeyToLabel(status),
    value: val.count,
    marks: val.marks,
    sections: val.sections,
    itemStyle: { color: colors[status as QuestionResult['status']] },
  }))

  // Test Journey line chart
  const testLogs = data.testLogs || []
  const startTime = testLogs.find(l => l.type === 'testStarted')?.testTime ?? data.testConfig.testDurationInSeconds
  const finishTime = [...testLogs].reverse().find(l => l.type === 'testFinished')?.testTime ?? 0
  const currentLogs = testLogs
    .filter(l => l.type === 'currentQuestion')
    .map(l => ({
      queId: l.current.queId,
      startTime: Math.round((Math.abs(startTime - l.testTime) / 60) * 100) / 100,
    }))

  const seriesByStatus: Record<QuestionResult['status'], Array<{ value: [Numberish, string], symbol?: 'roundRect', itemStyle?: { color: string } }>> = {
    correct: [],
    incorrect: [],
    partial: [],
    dropped: [],
    bonus: [],
    notAnswered: [],
    notConsidered: [],
  }

  let lastQueId = 0
  let lastStartTime = 0
  let lastStatus: QuestionResult['status'] | null = null
  let lastArr: typeof seriesByStatus.correct = []
  const symbolItemStyle = { color: '#0ff' }
  const visitedIds = new Set<string>()

  currentLogs.forEach((entry, idx) => {
    const q = questionsMap[entry.queId]
    if (!q) return
    const status = q.result.status
    const arr = seriesByStatus[status]
    visitedIds.add(String(entry.queId))

    if (idx === 0) {
      arr.push({ value: [lastStartTime, String(lastQueId)] })
      arr.push({ value: [entry.startTime, String(entry.queId)], symbol: 'roundRect', itemStyle: symbolItemStyle })
    }
    else if (lastStatus === status) {
      arr.push({ value: [entry.startTime, String(lastQueId)], symbol: 'roundRect', itemStyle: symbolItemStyle })
      arr.push({ value: [entry.startTime, String(entry.queId)], symbol: 'roundRect', itemStyle: symbolItemStyle })
    }
    else {
      lastArr.push({ value: [entry.startTime, String(lastQueId)], symbol: 'roundRect', itemStyle: symbolItemStyle })
      lastArr.push({ value: ['-', String(lastQueId)] })
      if (arr.length > 0) arr.push({ value: ['-', String(entry.queId)] })
      arr.push({ value: [entry.startTime, String(lastQueId)] })
      arr.push({ value: [entry.startTime, String(entry.queId)], symbol: 'roundRect', itemStyle: symbolItemStyle })
    }

    lastStatus = status
    lastQueId = entry.queId
    lastStartTime = entry.startTime
    lastArr = arr
  })

  if (lastArr.length > 0) {
    lastArr.push({
      value: [Math.round((Math.abs(startTime - finishTime) / 60) * 100) / 100, String(lastQueId)],
      symbol: 'roundRect',
      itemStyle: symbolItemStyle,
    })
    lastArr.push({ value: ['-', String(lastQueId)] })
  }

  const legendData: string[] = []
  const series: LineSeriesOption[] = []
  for (const [status, sData] of Object.entries(seriesByStatus)) {
    if (sData.length === 0) continue
    const name = utilKeyToLabel(status)
    const color = chartColors.resultStatus[status as QuestionResult['status']]
    series.push({
      name,
      type: 'line',
      step: 'start',
      symbol: 'none',
      symbolSize: 5,
      itemStyle: { color },
      lineStyle: { color, width: 3 },
      data: sData,
    })
    legendData.push(name)
  }

  const allQIds = Object.keys(questionsMap)
  chartDataState.testJourney = {
    legendData,
    yAxisData: ['0'].concat(allQIds),
    series,
  }

  // Score cards
  const cards: ScoreCardData[] = []
  for (const [subject, subjectData] of Object.entries(data.testResultData)) {
    const card: ScoreCardData = {
      title: subject,
      marks: { correct: 0, partial: 0, incorrect: 0, bonus: 0, dropped: 0 },
      marksObtained: 0,
      maxMarks: 0,
      accuracy: { count: 0, denominator: 0 },
      timeSpent: 0,
      testDuration: data.testConfig.testDurationInSeconds,
      questionsAttempted: 0,
      totalQuestions: 0,
    }
    for (const sectionData of Object.values(subjectData)) {
      for (const q of Object.values(sectionData)) {
        if (q.result.status === 'notConsidered') continue
        card.timeSpent += q.timeSpent || 0
        card.maxMarks += q.marks.max ?? q.marks.cm
        card.totalQuestions++
        if (q.status === 'answered' || q.status === 'markedAnswered') card.questionsAttempted++
        if (q.result.status !== 'notAnswered') {
          card.marks[q.result.status] += q.result.marks
          if (q.result.status === 'correct' || q.result.status === 'partial') {
            card.accuracy.count += q.result.accuracyNumerator
            card.accuracy.denominator++
          }
          else if (q.result.status === 'incorrect') {
            card.accuracy.denominator++
          }
        }
      }
    }
    card.marksObtained = Object.values(card.marks).reduce((a, b) => a + b, 0)
    cards.push(card)
  }

  const overall: ScoreCardData = {
    title: 'Test Overall',
    marks: { correct: 0, partial: 0, incorrect: 0, bonus: 0, dropped: 0 },
    marksObtained: 0,
    maxMarks: 0,
    accuracy: { count: 0, denominator: 0 },
    timeSpent: 0,
    testDuration: data.testConfig.testDurationInSeconds,
    questionsAttempted: 0,
    totalQuestions: 0,
  }
  for (const c of cards) {
    overall.maxMarks += c.maxMarks
    overall.marksObtained += c.marksObtained
    overall.questionsAttempted += c.questionsAttempted
    overall.totalQuestions += c.totalQuestions
    overall.timeSpent += c.timeSpent
    overall.accuracy.count += c.accuracy.count
    overall.accuracy.denominator += c.accuracy.denominator
    overall.marks.correct += c.marks.correct
    overall.marks.partial += c.marks.partial
    overall.marks.incorrect += c.marks.incorrect
    overall.marks.bonus += c.marks.bonus
    overall.marks.dropped += c.marks.dropped
  }

  scoreCardsData.value = [overall, ...cards]
  showChart.value = true
}

onMounted(async () => {
  loading.value = true
  try {
    const res = await $fetch<AttemptDetailResponse>(`/api/attempts/${attemptId.value}`)
    attempt.value = res
    buildChartsAndScoreCards(res.attemptJson, res.testId, res.assetManifest)
  }
  catch (err: unknown) {
    const fetchErr = err as { data?: { statusMessage?: string, message?: string }, statusMessage?: string }
    loadError.value = fetchErr?.data?.statusMessage || fetchErr?.data?.message || fetchErr?.statusMessage || 'Failed to load analysis.'
  }
  finally {
    loading.value = false
  }
})
</script>
