<template>
  <div class="flex flex-col grow min-h-0 overflow-y-auto px-3 sm:px-6 pb-10 pt-2">
    <div class="mx-auto w-full max-w-7xl space-y-6">
      <!-- Liquid Glass Header & Target Score Goal Tracker -->
      <section class="lg-card p-5 sm:p-7 space-y-5">
        <div class="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div class="inline-flex items-center gap-2 lg-pill px-3 py-1 text-xs font-semibold lg-text-secondary">
              <Icon name="mdi:sparkles" size="0.95rem" class="text-cyan-400" />
              <span>Mockingbird Workspace</span>
            </div>
            <h1 class="mt-2 text-2xl sm:text-3xl font-bold tracking-tight lg-text-primary">
              Welcome back, {{ session?.user?.name || session?.user?.email }}
            </h1>
            <p class="mt-0.5 text-sm lg-text-muted">
              Synced across devices via
              <span
                class="font-medium select-none"
                @pointerdown="startHold"
                @pointerup="cancelHold"
                @pointerleave="cancelHold"
                @pointercancel="cancelHold"
                @contextmenu.prevent
              >{{ session?.user?.email }}</span>
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-2.5">
            <NuxtLink to="/test/retest">
              <button
                type="button"
                class="lg-pill px-4 py-2 text-xs sm:text-sm font-bold bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 shadow-lg hover:brightness-105 flex items-center gap-1.5 cursor-pointer"
              >
                <Icon name="mdi:target" size="1.1rem" />
                <span>Launch Error Retest</span>
              </button>
            </NuxtLink>

            <div class="lg-pill px-3.5 py-1.5 flex items-center gap-2 text-xs lg-text-secondary bg-white/5">
              <span>Theme:</span>
              <select
                v-model="preferredCbtTheme"
                class="bg-transparent font-bold lg-text-primary focus:outline-none cursor-pointer"
                @change="savePreferences"
              >
                <option value="nta" class="bg-slate-900 text-white">NTA Classic</option>
                <option value="apple_glass" class="bg-slate-900 text-white">Apple Glass</option>
                <option value="gay_ui" class="bg-slate-900 text-white">Gay UI 🏳️‍🌈</option>
              </select>
            </div>

            <NuxtLink to="/settings">
              <button
                type="button"
                class="lg-pill px-3.5 py-2 text-xs font-semibold lg-text-secondary hover:bg-white/15 flex items-center gap-1.5 cursor-pointer"
              >
                <Icon name="material-symbols:settings-rounded" size="1rem" />
                <span>Settings</span>
              </button>
            </NuxtLink>
          </div>
        </div>

        <!-- KPI Strip -->
        <div class="grid grid-cols-2 lg:grid-cols-5 gap-3">
          <div class="lg-subcard p-4">
            <div class="text-[11px] uppercase tracking-wider font-semibold lg-text-muted">Tests Taken</div>
            <div class="mt-1 text-2xl font-extrabold lg-text-primary">{{ summary?.kpis.testsTaken ?? 0 }}</div>
            <div class="text-xs lg-text-muted mt-0.5">{{ summary?.kpis.totalAttempts ?? 0 }} total attempts</div>
          </div>

          <div class="lg-subcard p-4">
            <div class="text-[11px] uppercase tracking-wider font-semibold lg-text-muted">Avg Score</div>
            <div class="mt-1 text-2xl font-extrabold text-emerald-400">{{ summary?.kpis.avgScore ?? 0 }}</div>
            <div class="text-xs lg-text-muted mt-0.5">Across submitted mocks</div>
          </div>

          <div class="lg-subcard p-4">
            <div class="text-[11px] uppercase tracking-wider font-semibold lg-text-muted">Avg Accuracy</div>
            <div class="mt-1 text-2xl font-extrabold text-cyan-400">{{ summary?.kpis.avgAccuracy ?? 0 }}%</div>
            <div class="text-xs lg-text-muted mt-0.5">Server-verified ratio</div>
          </div>

          <div class="lg-subcard p-4">
            <div class="text-[11px] uppercase tracking-wider font-semibold lg-text-muted">Best Peer %ile</div>
            <div class="mt-1 text-2xl font-extrabold text-violet-400">{{ summary?.kpis.bestPeerPercentile ?? 0 }}%</div>
            <div class="text-xs lg-text-muted mt-0.5">Among cohort attempts</div>
          </div>

          <!-- Editable Target Score Goal Tracker -->
          <div class="col-span-2 lg:col-span-1 lg-subcard p-4 flex flex-col justify-between">
            <div class="flex items-center justify-between gap-2">
              <span class="text-[11px] uppercase tracking-wider font-semibold lg-text-muted">Target Goal</span>
              <div class="flex items-center gap-1">
                <input
                  v-model.number="targetScore"
                  type="number"
                  min="0"
                  max="360"
                  class="w-14 rounded-lg bg-white/10 border border-white/15 px-1.5 py-0.5 text-xs font-bold text-emerald-400 text-center focus:outline-none"
                  @change="savePreferences"
                >
                <span class="text-[11px] lg-text-muted">pts</span>
              </div>
            </div>
            <div class="mt-2">
              <div class="h-2 w-full rounded-full bg-white/10 overflow-hidden">
                <div
                  class="h-full rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400 transition-all duration-500"
                  :style="{ width: `${targetProgressPercent}%` }"
                />
              </div>
              <div class="mt-1 flex justify-between text-[11px] lg-text-muted">
                <span>{{ targetProgressPercent }}% of goal</span>
                <span v-if="summary && summary.kpis.totalAttempts > 0">
                  {{ summary.kpis.avgScore >= targetScore ? 'Target met' : `${Math.round(targetScore - summary.kpis.avgScore)} to go` }}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- ECharts Progression + PCM Strength -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <!-- Score & Accuracy Progression Line Chart -->
        <section class="lg:col-span-7 lg-card p-5 flex flex-col gap-3">
          <div class="flex items-center justify-between">
            <div>
              <h2 class="text-base font-bold lg-text-primary">Score &amp; Accuracy Progression</h2>
              <p class="text-xs lg-text-muted">Performance trajectory across all completed mock tests</p>
            </div>
          </div>
          <div class="lg-data-surface p-3 h-72">
            <div
              v-if="!summary || summary.progression.length === 0"
              class="h-full flex items-center justify-center text-sm lg-text-muted"
            >
              Complete your first test to plot Score &amp; Accuracy trends.
            </div>
            <v-chart
              v-else
              :option="progressionChartOption"
              :autoresize="{ throttle: 250 }"
              class="w-full h-full"
            />
          </div>
        </section>

        <!-- PCM Subject Strength Cards -->
        <section class="lg:col-span-5 lg-card p-5 flex flex-col gap-3">
          <div>
            <h2 class="text-base font-bold lg-text-primary">PCM Subject Strength</h2>
            <p class="text-xs lg-text-muted">Cumulative score %, accuracy, and avg seconds/question</p>
          </div>
          <div class="space-y-3 flex-1 flex flex-col justify-center">
            <div
              v-for="sub in (summary?.pcmStrength || [])"
              :key="sub.subject"
              class="lg-subcard p-3.5 space-y-2"
            >
              <div class="flex items-center justify-between">
                <span class="font-bold text-sm lg-text-primary">{{ sub.subject }}</span>
                <div class="flex items-center gap-3 text-xs">
                  <span class="font-semibold text-emerald-400">{{ sub.avgScorePct }}% score</span>
                  <span class="font-semibold text-cyan-400">{{ sub.avgAccuracy }}% acc</span>
                  <span class="lg-text-muted">{{ sub.avgTimePerQSec }}s/Q</span>
                </div>
              </div>
              <div class="h-2 w-full rounded-full bg-white/10 overflow-hidden">
                <div
                  class="h-full rounded-full transition-all duration-500"
                  :class="sub.subject === 'Physics'
                    ? 'bg-sky-400'
                    : sub.subject === 'Chemistry'
                      ? 'bg-emerald-400'
                      : 'bg-violet-400'"
                  :style="{ width: `${Math.max(4, Math.min(100, sub.avgScorePct))}%` }"
                />
              </div>
            </div>
          </div>
        </section>
      </div>

      <!-- Mistake-Tag Breakdown + Subject-Order Strategy Insights -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section class="lg:col-span-5 lg-card p-5 flex flex-col gap-3">
          <div class="flex items-center justify-between">
            <div>
              <h2 class="text-base font-bold lg-text-primary">Cumulative Mistake-Tag Breakdown</h2>
              <p class="text-xs lg-text-muted">Tagged patterns saved in your Revision Notebook</p>
            </div>
            <NuxtLink to="/notebook" class="text-xs font-semibold text-cyan-400 hover:underline">
              Open Notebook →
            </NuxtLink>
          </div>
          <div class="lg-data-surface p-3 h-64">
            <div
              v-if="!summary || summary.mistakeTagBreakdown.length === 0"
              class="h-full flex items-center justify-center text-sm lg-text-muted text-center px-4"
            >
              Bookmark and tag mistakes during post-test review to see your top error drivers.
            </div>
            <v-chart
              v-else
              :option="mistakeTagChartOption"
              :autoresize="{ throttle: 250 }"
              class="w-full h-full"
            />
          </div>
        </section>

        <section class="lg:col-span-7 lg-card p-5 flex flex-col gap-3">
          <div>
            <h2 class="text-base font-bold lg-text-primary">Subject-Order Strategy Insights</h2>
            <p class="text-xs lg-text-muted">Average score &amp; accuracy grouped by the exact sequence you attempted subjects</p>
          </div>
          <div class="lg-data-surface p-3 overflow-x-auto flex-1">
            <div
              v-if="!summary || summary.subjectOrderInsights.length === 0"
              class="h-52 flex items-center justify-center text-sm lg-text-muted"
            >
              No subject sequence logs recorded yet.
            </div>
            <table v-else class="w-full text-sm text-left">
              <thead class="border-b border-white/10 text-xs uppercase lg-text-muted">
                <tr>
                  <th class="px-3 py-2.5">Subject Sequence</th>
                  <th class="px-3 py-2.5">Tests</th>
                  <th class="px-3 py-2.5">Avg Score</th>
                  <th class="px-3 py-2.5">Avg Accuracy</th>
                  <th class="px-3 py-2.5">Best</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-white/10">
                <tr v-for="strat in summary.subjectOrderInsights" :key="strat.sequence">
                  <td class="px-3 py-2.5 font-semibold lg-text-primary">{{ strat.sequence }}</td>
                  <td class="px-3 py-2.5 lg-text-secondary">{{ strat.attempts }}</td>
                  <td class="px-3 py-2.5 font-bold text-emerald-400">
                    {{ strat.avgScore }} ({{ strat.avgScorePct }}%)
                  </td>
                  <td class="px-3 py-2.5 font-semibold text-cyan-400">{{ strat.avgAccuracy }}%</td>
                  <td class="px-3 py-2.5 font-semibold lg-text-primary">{{ strat.bestScore }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <!-- Available Tests Grid -->
      <section class="space-y-3">
        <div class="flex items-center justify-between px-1">
          <div>
            <h2 class="text-lg font-bold lg-text-primary">Available Mock Tests</h2>
            <p class="text-xs lg-text-muted">Launch a full CBT session or inspect detailed analytics</p>
          </div>
          <span class="lg-pill px-3 py-1 text-xs font-semibold lg-text-secondary">
            {{ summary?.tests.length ?? 0 }} Tests
          </span>
        </div>

        <div v-if="loading" class="lg-card p-8 text-center text-sm lg-text-muted">
          Loading tests...
        </div>
        <div v-else-if="!summary || summary.tests.length === 0" class="lg-card p-8 text-center text-sm lg-text-muted">
          No mock tests published yet.
        </div>
        <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <article
            v-for="test in summary.tests"
            :key="test.id"
            class="lg-card lg-card-interactive p-5 flex flex-col justify-between gap-4"
          >
            <div class="space-y-3">
              <div class="flex items-start justify-between gap-2">
                <span
                  class="lg-pill px-2.5 py-0.5 text-[11px] font-bold"
                  :class="test.attempted
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/35'
                    : 'bg-sky-500/15 text-sky-300 border-sky-400/30'"
                >
                  {{ test.attempted ? `Attempted (${test.attemptsCount}×)` : 'Unattempted' }}
                </span>

                <span
                  v-if="test.bestScore !== null"
                  class="lg-pill px-2.5 py-0.5 text-[11px] font-bold bg-violet-500/20 text-violet-300 border-violet-400/35"
                >
                  Best: {{ test.bestScore }}{{ test.maxMarks ? `/${test.maxMarks}` : '' }}
                </span>
              </div>

              <h3 class="text-base font-bold leading-snug lg-text-primary">
                {{ test.title }}
              </h3>

              <div class="flex flex-wrap gap-1.5">
                <span
                  v-for="sub in test.subjects"
                  :key="sub"
                  class="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-medium lg-text-secondary"
                >
                  {{ sub }}
                </span>
              </div>

              <div class="text-xs lg-text-muted flex items-center gap-3">
                <span>{{ test.questionCount }} Questions</span>
                <span>·</span>
                <span>{{ Math.round(test.durationSec / 60) }} mins</span>
                <template v-if="test.latestPercentile !== null">
                  <span>·</span>
                  <span class="text-cyan-400 font-semibold">{{ test.latestPercentile }}%ile</span>
                </template>
              </div>
            </div>

            <div class="flex flex-wrap gap-2 pt-3 border-t border-white/10">
              <NuxtLink :to="`/test/${test.id}`" class="flex-1 min-w-28">
                <button
                  type="button"
                  class="w-full rounded-full px-4 py-2 text-xs font-bold bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 shadow-md hover:brightness-105 transition cursor-pointer"
                >
                  {{ test.attempted ? 'Reattempt' : 'Start Test' }}
                </button>
              </NuxtLink>

              <NuxtLink v-if="test.latestAttemptId" :to="`/analysis/${test.latestAttemptId}`" class="flex-1 min-w-28">
                <button
                  type="button"
                  class="w-full lg-pill px-4 py-2 text-xs font-semibold lg-text-primary hover:bg-white/15 cursor-pointer"
                >
                  View Analysis
                </button>
              </NuxtLink>
            </div>
          </article>
        </div>
      </section>

      <!-- Credits & Support Footer -->
      <footer class="lg-card px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs lg-text-muted">
        <p>
          Mockingbird · Built &amp; curated by <span class="font-semibold lg-text-primary">Lumination Spectre</span> (fellow JEE aspirant)
        </p>
        <p>
          Need support? Email
          <a
            href="mailto:subbyshoot@gmail.com?subject=Mockingbird%20Support"
            class="font-mono font-semibold text-emerald-400 hover:underline"
          >subbyshoot@gmail.com</a>
        </p>
      </footer>
    </div>
  </div>
</template>

<script setup lang="ts">
interface DashboardSummaryResponse {
  kpis: {
    testsTaken: number
    totalAttempts: number
    avgScore: number
    avgAccuracy: number
    bestPeerPercentile: number
    targetScore: number
  }
  progression: Array<{
    attemptId: string
    testId: string
    testTitle: string
    score: number
    maxMarks: number
    accuracy: number
    percentile: number
    createdAt: string
  }>
  pcmStrength: Array<{
    subject: string
    avgScorePct: number
    avgAccuracy: number
    avgTimePerQSec: number
    totalQuestions: number
    totalAttempted: number
  }>
  mistakeTagBreakdown: Array<{ tag: string, count: number }>
  subjectOrderInsights: Array<{
    sequence: string
    attempts: number
    avgScore: number
    avgScorePct: number
    avgAccuracy: number
    bestScore: number
  }>
  tests: Array<{
    id: string
    title: string
    durationSec: number
    subjects: string[]
    questionCount: number
    createdAt: string
    attempted: boolean
    attemptsCount: number
    bestScore: number | null
    maxMarks: number | null
    latestScore: number | null
    latestAccuracy: number | null
    latestPercentile: number | null
    latestAttemptId: string | null
  }>
}

const { session, refreshSession } = useMockingbirdSession()
const { glassMode } = useLiquidGlassTheme()
const { startHold, cancelHold } = useHiddenAdminGate()

const loading = ref(true)
const summary = ref<DashboardSummaryResponse | null>(null)

const targetScore = ref(session.value?.user?.targetScore ?? 200)
const rawPrefTheme = session.value?.user?.preferredCbtTheme
const preferredCbtTheme = ref(
  rawPrefTheme === 'apple_glass' || rawPrefTheme === 'gay_ui' ? rawPrefTheme : 'nta',
)

const targetProgressPercent = computed(() => {
  const goal = Math.max(1, targetScore.value || 200)
  const avg = Math.max(0, summary.value?.kpis.avgScore || 0)
  return Math.min(100, Math.round((avg / goal) * 100))
})

const chartTextColor = computed(() => (glassMode.value === 'light' ? '#334155' : '#cbd5e1'))

const progressionChartOption = computed(() => {
  const rows = summary.value?.progression || []
  return {
    backgroundColor: 'transparent',
    tooltip: { trigger: 'axis' },
    legend: {
      top: 0,
      textStyle: { color: chartTextColor.value },
    },
    grid: { left: 42, right: 42, top: 36, bottom: 28 },
    xAxis: {
      type: 'category',
      data: rows.map((r, i) => r.testTitle.slice(0, 14) || `Test ${i + 1}`),
      axisLabel: { color: chartTextColor.value, fontSize: 11 },
    },
    yAxis: [
      {
        type: 'value',
        name: 'Score',
        axisLabel: { color: chartTextColor.value },
        splitLine: { lineStyle: { color: 'rgba(148,163,184,0.16)' } },
      },
      {
        type: 'value',
        name: 'Acc %',
        min: 0,
        max: 100,
        axisLabel: { color: chartTextColor.value },
        splitLine: { show: false },
      },
    ],
    series: [
      {
        name: 'Score',
        type: 'line',
        smooth: true,
        data: rows.map(r => r.score),
        itemStyle: { color: '#34d399' },
        lineStyle: { width: 3 },
      },
      {
        name: 'Accuracy %',
        type: 'line',
        yAxisIndex: 1,
        smooth: true,
        data: rows.map(r => r.accuracy),
        itemStyle: { color: '#38bdf8' },
        lineStyle: { width: 2.5, type: 'dashed' },
      },
    ],
  }
})

const mistakeTagChartOption = computed(() => {
  const rows = summary.value?.mistakeTagBreakdown || []
  const palette = ['#f43f5e', '#f59e0b', '#8b5cf6', '#06b6d4', '#10b981', '#64748b']
  return {
    backgroundColor: 'transparent',
    tooltip: { trigger: 'item' },
    legend: {
      bottom: 0,
      type: 'scroll',
      textStyle: { color: chartTextColor.value, fontSize: 11 },
    },
    series: [
      {
        name: 'Mistakes',
        type: 'pie',
        radius: ['42%', '70%'],
        center: ['50%', '44%'],
        label: { show: false },
        data: rows.map((r, i) => ({
          name: r.tag,
          value: r.count,
          itemStyle: { color: palette[i % palette.length] },
        })),
      },
    ],
  }
})

async function loadSummary() {
  loading.value = true
  try {
    const res = await $fetch<DashboardSummaryResponse>('/api/dashboard/summary')
    summary.value = res
    if (res.kpis.targetScore) targetScore.value = res.kpis.targetScore
  }
  finally {
    loading.value = false
  }
}

async function savePreferences() {
  await $fetch('/api/user/preferences', {
    method: 'PATCH',
    body: {
      targetScore: targetScore.value,
      preferredCbtTheme: preferredCbtTheme.value,
    },
  })
  await refreshSession()
}

onMounted(loadSummary)
</script>
