<template>
  <div class="min-h-dvh">
    <div
      v-if="loadError"
      class="flex flex-col items-center justify-center min-h-dvh bg-slate-950 text-white p-6 gap-4"
    >
      <p class="text-lg font-semibold text-rose-400">{{ loadError }}</p>
      <div class="flex gap-3">
        <NuxtLink to="/notebook">
          <BaseButton variant="outline" label="Open Mistake Notebook" />
        </NuxtLink>
        <NuxtLink to="/dashboard">
          <BaseButton label="Back to Dashboard" icon-name="mdi:arrow-left" />
        </NuxtLink>
      </div>
    </div>

    <div
      v-else-if="isLoading"
      class="flex flex-col items-center justify-center min-h-dvh bg-slate-950 text-white p-6 gap-3"
    >
      <Icon name="mdi:loading" size="2.5rem" class="animate-spin text-emerald-400" />
      <p class="text-base font-medium text-slate-300">Building your Mini Error Retest...</p>
    </div>

    <!-- Retest Result Screen -->
    <div
      v-else-if="retestResult"
      class="flex flex-col items-center justify-center min-h-dvh bg-slate-950 text-white px-4 py-10"
    >
      <div class="max-w-3xl w-full rounded-3xl border border-white/15 bg-white/5 backdrop-blur-2xl p-6 sm:p-8 space-y-6">
        <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-white/10 pb-4">
          <div>
            <h1 class="text-2xl font-bold text-emerald-400">Mini Error Retest Complete</h1>
            <p class="text-sm text-slate-300 mt-0.5">
              Score: <span class="font-bold text-white">{{ retestResult.score }} / {{ retestResult.maxMarks }}</span>
              · Accuracy: <span class="font-bold text-cyan-300">{{ retestResult.accuracy }}%</span>
            </p>
          </div>
          <div class="flex gap-2">
            <NuxtLink to="/notebook">
              <BaseButton variant="outline" label="Mistake Notebook" />
            </NuxtLink>
            <NuxtLink to="/dashboard">
              <BaseButton label="Dashboard" />
            </NuxtLink>
          </div>
        </div>

        <div class="grid grid-cols-3 gap-3 text-center">
          <div class="rounded-xl bg-emerald-500/15 border border-emerald-500/30 p-3">
            <div class="text-xs text-emerald-200">Correct</div>
            <div class="text-xl font-bold text-emerald-300">{{ retestResult.correct }}</div>
          </div>
          <div class="rounded-xl bg-rose-500/15 border border-rose-500/30 p-3">
            <div class="text-xs text-rose-200">Incorrect</div>
            <div class="text-xl font-bold text-rose-300">{{ retestResult.incorrect }}</div>
          </div>
          <div class="rounded-xl bg-slate-500/15 border border-slate-500/30 p-3">
            <div class="text-xs text-slate-300">Unattempted</div>
            <div class="text-xl font-bold text-slate-200">{{ retestResult.unattempted }}</div>
          </div>
        </div>

        <div class="divide-y divide-white/10 max-h-96 overflow-y-auto">
          <div
            v-for="item in retestResult.results"
            :key="item.retestQueId"
            class="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-sm"
          >
            <div>
              <span class="font-bold text-white">Q{{ item.retestQueId }}</span>
              <span class="text-slate-400 ml-2">({{ item.sourceSection }})</span>
            </div>
            <div class="flex items-center gap-4 text-xs">
              <span>Your Answer: <strong class="text-white">{{ formatAns(item.userAnswer) }}</strong></span>
              <span>Key: <strong class="text-emerald-300">{{ formatAns(item.correctAnswer) }}</strong></span>
              <span
                class="px-2 py-0.5 rounded-full font-semibold"
                :class="item.status === 'correct'
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : item.status === 'incorrect'
                    ? 'bg-rose-500/20 text-rose-300'
                    : 'bg-slate-500/20 text-slate-300'"
              >
                {{ item.status }} ({{ item.marks >= 0 ? `+${item.marks}` : item.marks }})
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div
      v-else-if="retestQuestions.length === 0"
      class="flex flex-col items-center justify-center min-h-dvh bg-slate-950 text-white p-6 gap-4 text-center"
    >
      <Icon name="mdi:check-decagram-outline" size="3rem" class="text-emerald-400" />
      <h1 class="text-xl font-bold">No Saved or Wrong Questions Found for Retest</h1>
      <p class="text-sm text-slate-400 max-w-md">
        Bookmark mistakes in your Mistake Notebook or complete a mock test first, then launch a Mini Error Retest from Dashboard or Notebook.
      </p>
      <div class="flex gap-3">
        <NuxtLink to="/notebook">
          <BaseButton variant="outline" label="Open Notebook" />
        </NuxtLink>
        <NuxtLink to="/dashboard">
          <BaseButton label="Back to Dashboard" />
        </NuxtLink>
      </div>
    </div>

    <MockingbirdCbtRunner
      v-else-if="runnerTestData"
      :draft-storage-key="draftStorageKey"
      :test-title="retestTitle"
      :duration-sec="retestDurationSec"
      :raw-test-data="runnerTestData"
      :asset-manifest="{}"
      :direct-asset-urls-by-que-id="directAssetUrlsByQueId"
      :is-retest="true"
      :on-submit-attempt="handleRetestSubmit"
    />
  </div>
</template>

<script lang="ts" setup>
import type { RunnerSubmissionData } from '~/components/MockingbirdCbtRunner.vue'

definePageMeta({
  layout: false,
})

interface RetestQuestionItem {
  retestQueId: number
  sourceTestId: string
  sourceTestTitle: string
  sourceSubject: string
  sourceSection: string
  sourceQuestionKey: string
  sourceQueId: number
  sourceSecQueId: number
  type: QuestionType
  answerOptions?: string
  answerOptionsCounterType?: { primary?: string, secondary?: string }
  marks: QuestionMarks
  assetUrls: string[]
}

interface RetestSessionResponse {
  title: string
  durationSec: number
  questions: RetestQuestionItem[]
}

interface RetestResultResponse {
  ok: boolean
  score: number
  maxMarks: number
  accuracy: number
  correct: number
  incorrect: number
  unattempted: number
  totalTimeSec: number
  results: Array<{
    retestQueId: number
    sourceTestId: string
    sourceSection: string
    status: string
    marks: number
    correctAnswer: QuestionAnswer
    userAnswer: QuestionAnswer
    timeSpent: number
  }>
}

const route = useRoute()
const { session } = useMockingbirdSession()

const isLoading = ref(true)
const loadError = ref('')
const retestTitle = ref('Mini Error Retest')
const retestDurationSec = ref(1800)
const retestQuestions = ref<RetestQuestionItem[]>([])
const retestResult = ref<RetestResultResponse | null>(null)

const draftStorageKey = computed(() => {
  const email = session.value?.user?.email || 'anon'
  const sig = route.fullPath.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64)
  return `mockingbird:cbt-draft:${email}:retest:${sig}`
})

const runnerTestData = computed<CropperOutputData | null>(() => {
  if (retestQuestions.value.length === 0) return null
  const out: CropperOutputData = {}
  for (const q of retestQuestions.value) {
    out[q.sourceSubject] ??= {}
    out[q.sourceSubject]![q.sourceSection] ??= {}
    out[q.sourceSubject]![q.sourceSection]![String(q.retestQueId)] = {
      que: q.retestQueId,
      type: q.type,
      ...(q.answerOptions ? { answerOptions: q.answerOptions } : {}),
      ...(q.answerOptionsCounterType ? { answerOptionsCounterType: q.answerOptionsCounterType } : {}),
      marks: q.marks,
      pdfData: [],
    }
  }
  return out
})

const directAssetUrlsByQueId = computed<QuestionsImageUrls>(() => {
  const map: QuestionsImageUrls = {}
  let idx = 1
  for (const q of retestQuestions.value) {
    map[idx] = q.assetUrls
    idx++
  }
  return map
})

function formatAns(val: QuestionAnswer): string {
  if (val === null || val === undefined || val === '') return '—'
  if (Array.isArray(val)) return val.join(', ')
  if (typeof val === 'object') return JSON.stringify(val)
  return String(val)
}

async function handleRetestSubmit(payload: RunnerSubmissionData) {
  const questionByIdx = new Map<number, RetestQuestionItem>()
  retestQuestions.value.forEach((q, idx) => questionByIdx.set(idx + 1, q))

  const items: Array<{
    retestQueId: number
    sourceTestId: string
    sourceSubject: string
    sourceSection: string
    sourceQuestionKey: string
    type: QuestionType
    status: QuestionStatus
    answer: QuestionAnswer
    timeSpent: number
    marks: QuestionMarks
  }> = []

  for (const subData of Object.values(payload.testData)) {
    for (const secData of Object.values(subData)) {
      for (const qData of Object.values(secData)) {
        const meta = questionByIdx.get(qData.queId)
        if (!meta) continue
        items.push({
          retestQueId: meta.retestQueId,
          sourceTestId: meta.sourceTestId,
          sourceSubject: meta.sourceSubject,
          sourceSection: meta.sourceSection,
          sourceQuestionKey: meta.sourceQuestionKey,
          type: meta.type,
          status: qData.status,
          answer: qData.answer,
          timeSpent: qData.timeSpent || 0,
          marks: meta.marks,
        })
      }
    }
  }

  retestResult.value = await $fetch<RetestResultResponse>('/api/tests/retest/submit', {
    method: 'POST',
    body: { items },
  })
}

function parseRefsFromQuery(): Array<{ testId: string, queId: number }> {
  const refsRaw = typeof route.query.refs === 'string' ? route.query.refs : ''
  const parsed: Array<{ testId: string, queId: number }> = []

  if (refsRaw) {
    for (const token of refsRaw.split(',')) {
      const [testId, queStr] = token.trim().split(':')
      const queId = Number(queStr)
      if (testId && Number.isInteger(queId) && queId > 0) {
        parsed.push({ testId, queId })
      }
    }
  }

  if (parsed.length === 0 && import.meta.client) {
    try {
      const stored = sessionStorage.getItem('mockingbird:retest-refs')
      if (stored) {
        const list = JSON.parse(stored) as Array<{ testId: string, queId: number }>
        if (Array.isArray(list)) {
          for (const item of list) {
            if (item?.testId && Number.isInteger(item?.queId)) parsed.push(item)
          }
        }
      }
    }
    catch {}
  }

  return parsed
}

onMounted(async () => {
  isLoading.value = true
  loadError.value = ''
  try {
    const refs = parseRefsFromQuery()
    const attemptId = typeof route.query.attemptId === 'string' ? route.query.attemptId : undefined
    const filter = typeof route.query.filter === 'string'
      && (route.query.filter === 'wrong' || route.query.filter === 'painful' || route.query.filter === 'all')
      ? route.query.filter
      : undefined
    const tag = typeof route.query.tag === 'string' ? route.query.tag : undefined

    const res = await $fetch<RetestSessionResponse>('/api/tests/retest/session', {
      method: 'POST',
      body: {
        ...(refs.length > 0 ? { refs } : {}),
        ...(attemptId ? { attemptId } : {}),
        ...(filter ? { filter } : {}),
        ...(tag ? { tag } : {}),
      },
    })

    retestTitle.value = res.title
    retestDurationSec.value = res.durationSec
    retestQuestions.value = res.questions
  }
  catch (err: unknown) {
    const fetchErr = err as { data?: { statusMessage?: string, message?: string }, statusMessage?: string }
    loadError.value = fetchErr?.data?.statusMessage || fetchErr?.data?.message || fetchErr?.statusMessage || 'Failed to prepare error retest.'
  }
  finally {
    isLoading.value = false
  }
})
</script>
