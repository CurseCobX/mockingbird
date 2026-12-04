<template>
  <div class="flex flex-col grow min-h-0 overflow-y-auto px-3 sm:px-6 pb-10 pt-2">
    <div class="mx-auto w-full max-w-6xl space-y-6">
      <!-- Liquid Glass Header -->
      <section class="lg-card p-5 sm:p-6 space-y-4">
        <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div class="inline-flex items-center gap-2 lg-pill px-3 py-1 text-xs font-semibold lg-text-secondary">
              <Icon name="material-symbols:trophy-rounded" size="0.95rem" class="text-amber-400" />
              <span>Opt-In Peer Leaderboard</span>
            </div>
            <h1 class="mt-2 text-2xl font-bold lg-text-primary">
              Cohort Rankings &amp; Friend Comparison
            </h1>
            <p class="text-xs lg-text-muted mt-0.5">
              Only students who opt in are visible. Compare your PCM strength side-by-side with any peer.
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-2.5">
            <!-- Mode Switcher Pill -->
            <div class="lg-pill p-1 flex items-center gap-1 bg-white/5">
              <button
                type="button"
                class="px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer"
                :class="mode === 'test' ? 'lg-pill-active' : 'lg-text-secondary'"
                @click="switchMode('test')"
              >
                Per-Test
              </button>
              <button
                type="button"
                class="px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer"
                :class="mode === 'overall' ? 'lg-pill-active' : 'lg-text-secondary'"
                @click="switchMode('overall')"
              >
                Overall
              </button>
            </div>

            <select
              v-if="mode === 'test'"
              v-model="selectedTestId"
              class="lg-subcard px-3.5 py-2 text-xs sm:text-sm lg-text-primary focus:outline-none"
              @change="fetchLeaderboard()"
            >
              <option v-for="t in tests" :key="t.id" :value="t.id" class="bg-slate-900 text-white">
                {{ t.title }}
              </option>
            </select>

            <label class="lg-pill px-3.5 py-2 flex items-center gap-2 text-xs font-semibold lg-text-primary cursor-pointer bg-white/5">
              <input
                v-model="optIn"
                type="checkbox"
                class="accent-emerald-400"
                @change="toggleOptIn"
              >
              <span>Opt-in to Leaderboard</span>
            </label>
          </div>
        </div>
      </section>

      <!-- Side-by-Side Friend Comparison -->
      <section v-if="selfSummary && selectedPeer" class="lg-card p-5 sm:p-6 space-y-4">
        <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 class="text-base font-bold lg-text-primary">Side-by-Side Friend Comparison</h2>
            <p class="text-xs lg-text-muted">Comparing your performance vs {{ selectedPeer.name }}</p>
          </div>
          <select
            v-model="selectedPeerKey"
            class="lg-subcard px-3 py-1.5 text-xs lg-text-primary focus:outline-none"
          >
            <option
              v-for="entry in entries"
              :key="entry.emailKey"
              :value="entry.emailKey"
              class="bg-slate-900 text-white"
            >
              #{{ entry.rank }} · {{ entry.name }} ({{ entry.score }})
            </option>
          </select>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          <div class="lg:col-span-5 grid grid-cols-2 gap-3">
            <div class="lg-subcard p-4 space-y-1.5 border border-emerald-400/35">
              <div class="text-xs font-bold text-emerald-400">You</div>
              <div class="text-xl font-extrabold lg-text-primary">
                {{ selfSummary.score }} <span class="text-xs font-normal lg-text-muted">/ {{ selfSummary.maxMarks }}</span>
              </div>
              <div class="text-xs lg-text-secondary">
                Accuracy: <strong class="text-cyan-400">{{ selfSummary.accuracy }}%</strong>
              </div>
              <div class="text-xs lg-text-muted">
                Score %: {{ selfSummary.scorePct }}% · Tests: {{ selfSummary.testsTaken }}
              </div>
            </div>

            <div class="lg-subcard p-4 space-y-1.5 border border-violet-400/35">
              <div class="text-xs font-bold text-violet-400 truncate">{{ selectedPeer.name }}</div>
              <div class="text-xl font-extrabold lg-text-primary">
                {{ selectedPeer.score }} <span class="text-xs font-normal lg-text-muted">/ {{ selectedPeer.maxMarks }}</span>
              </div>
              <div class="text-xs lg-text-secondary">
                Accuracy: <strong class="text-cyan-400">{{ selectedPeer.accuracy }}%</strong>
              </div>
              <div class="text-xs lg-text-muted">
                Score %: {{ selectedPeer.scorePct }}% · Rank #{{ selectedPeer.rank }}
              </div>
            </div>
          </div>

          <div class="lg:col-span-7 lg-data-surface p-3 h-52">
            <v-chart
              :option="comparisonChartOption"
              :autoresize="{ throttle: 250 }"
              class="w-full h-full"
            />
          </div>
        </div>
      </section>

      <!-- Leaderboard Table -->
      <section class="lg-card p-5 space-y-3">
        <div v-if="loading" class="p-8 text-center text-sm lg-text-muted">
          Loading peer rankings...
        </div>
        <div v-else-if="entries.length === 0" class="p-8 text-center text-sm lg-text-muted">
          No opted-in peer attempts found yet. Toggle "Opt-in to Leaderboard" above to appear here!
        </div>
        <div v-else class="lg-data-surface overflow-x-auto">
          <table class="w-full text-sm text-left">
            <thead class="border-b border-white/10 text-xs uppercase lg-text-muted">
              <tr>
                <th class="px-4 py-3">Rank</th>
                <th class="px-4 py-3">Student</th>
                <th v-if="mode === 'overall'" class="px-4 py-3">Tests</th>
                <th class="px-4 py-3">{{ mode === 'overall' ? 'Avg Score' : 'Score' }}</th>
                <th class="px-4 py-3">Accuracy</th>
                <th class="px-4 py-3">PCM Acc</th>
                <th class="px-4 py-3 text-right">Compare</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-white/10">
              <tr
                v-for="entry in entries"
                :key="entry.emailKey"
                :class="entry.isCurrentUser ? 'bg-emerald-500/10' : 'hover:bg-white/5'"
              >
                <td class="px-4 py-3 font-extrabold text-amber-400">#{{ entry.rank }}</td>
                <td class="px-4 py-3">
                  <div class="flex items-center gap-2.5">
                    <img
                      v-if="entry.avatarUrl"
                      :src="entry.avatarUrl"
                      alt="Avatar"
                      class="size-7 rounded-full object-cover"
                    >
                    <div
                      v-else
                      class="size-7 rounded-full bg-white/10 flex items-center justify-center text-xs font-bold lg-text-primary"
                    >
                      {{ entry.name[0]?.toUpperCase() || 'S' }}
                    </div>
                    <span class="font-semibold lg-text-primary">
                      {{ entry.name }}
                      <span v-if="entry.isCurrentUser" class="ml-1 text-xs text-emerald-400 font-bold">(You)</span>
                    </span>
                  </div>
                </td>
                <td v-if="mode === 'overall'" class="px-4 py-3 lg-text-secondary">{{ entry.testsTaken }}</td>
                <td class="px-4 py-3 font-bold text-emerald-400">
                  {{ entry.score }} / {{ entry.maxMarks }}
                  <span class="text-xs font-normal lg-text-muted">({{ entry.scorePct }}%)</span>
                </td>
                <td class="px-4 py-3 font-semibold text-cyan-400">{{ entry.accuracy }}%</td>
                <td class="px-4 py-3 text-xs lg-text-secondary">
                  P: {{ entry.pcmSummary.Physics.accuracy }}% ·
                  C: {{ entry.pcmSummary.Chemistry.accuracy }}% ·
                  M: {{ entry.pcmSummary.Mathematics.accuracy }}%
                </td>
                <td class="px-4 py-3 text-right">
                  <button
                    type="button"
                    class="lg-pill px-3 py-1 text-xs font-semibold cursor-pointer"
                    :class="selectedPeerKey === entry.emailKey ? 'lg-pill-active' : 'lg-text-secondary hover:bg-white/10'"
                    @click="selectedPeerKey = entry.emailKey"
                  >
                    {{ selectedPeerKey === entry.emailKey ? 'Comparing' : 'Compare' }}
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
interface PcmSummary {
  Physics: { score: number, maxMarks: number, accuracy: number }
  Chemistry: { score: number, maxMarks: number, accuracy: number }
  Mathematics: { score: number, maxMarks: number, accuracy: number }
}

interface LeaderboardEntry {
  rank: number
  emailKey: string
  name: string
  avatarUrl: string | null
  isCurrentUser: boolean
  testsTaken: number
  score: number
  maxMarks: number
  scorePct: number
  accuracy: number
  createdAt: string
  pcmSummary: PcmSummary
}

interface LeaderboardResponse {
  mode: 'test' | 'overall'
  tests: Array<{ id: string, title: string }>
  selectedTestId: string | null
  optIn: boolean
  selfSummary: Omit<LeaderboardEntry, 'rank'> | null
  entries: LeaderboardEntry[]
}

const { refreshSession } = useMockingbirdSession()
const { glassMode } = useLiquidGlassTheme()

const loading = ref(true)
const mode = ref<'test' | 'overall'>('test')
const tests = ref<LeaderboardResponse['tests']>([])
const selectedTestId = ref('')
const optIn = ref(false)
const selfSummary = ref<LeaderboardResponse['selfSummary']>(null)
const entries = ref<LeaderboardEntry[]>([])
const selectedPeerKey = ref('')

const selectedPeer = computed(() => {
  return entries.value.find(e => e.emailKey === selectedPeerKey.value)
    || entries.value.find(e => !e.isCurrentUser)
    || entries.value[0]
    || null
})

const chartTextColor = computed(() => (glassMode.value === 'light' ? '#334155' : '#cbd5e1'))

const comparisonChartOption = computed(() => {
  if (!selfSummary.value || !selectedPeer.value) return {}
  const subjects = ['Physics', 'Chemistry', 'Mathematics'] as const
  return {
    backgroundColor: 'transparent',
    tooltip: { trigger: 'axis' },
    legend: {
      top: 0,
      textStyle: { color: chartTextColor.value, fontSize: 11 },
    },
    grid: { left: 36, right: 16, top: 32, bottom: 24 },
    xAxis: {
      type: 'category',
      data: [...subjects],
      axisLabel: { color: chartTextColor.value },
    },
    yAxis: {
      type: 'value',
      max: 100,
      axisLabel: { color: chartTextColor.value, formatter: '{value}%' },
      splitLine: { lineStyle: { color: 'rgba(148,163,184,0.16)' } },
    },
    series: [
      {
        name: 'You (Acc %)',
        type: 'bar',
        data: subjects.map(s => selfSummary.value!.pcmSummary[s].accuracy),
        itemStyle: { color: '#34d399', borderRadius: [6, 6, 0, 0] },
      },
      {
        name: `${selectedPeer.value.name} (Acc %)`,
        type: 'bar',
        data: subjects.map(s => selectedPeer.value!.pcmSummary[s].accuracy),
        itemStyle: { color: '#a78bfa', borderRadius: [6, 6, 0, 0] },
      },
    ],
  }
})

async function fetchLeaderboard() {
  loading.value = true
  try {
    const params = new URLSearchParams({ mode: mode.value })
    if (mode.value === 'test' && selectedTestId.value) {
      params.set('testId', selectedTestId.value)
    }
    const data = await $fetch<LeaderboardResponse>(`/api/leaderboard?${params.toString()}`)
    tests.value = data.tests
    if (!selectedTestId.value && data.selectedTestId) {
      selectedTestId.value = data.selectedTestId
    }
    optIn.value = data.optIn
    selfSummary.value = data.selfSummary
    entries.value = data.entries

    const firstOther = data.entries.find(e => !e.isCurrentUser) || data.entries[0]
    if (firstOther && !data.entries.some(e => e.emailKey === selectedPeerKey.value)) {
      selectedPeerKey.value = firstOther.emailKey
    }
  }
  finally {
    loading.value = false
  }
}

function switchMode(nextMode: 'test' | 'overall') {
  mode.value = nextMode
  fetchLeaderboard()
}

async function toggleOptIn() {
  await $fetch('/api/user/preferences', {
    method: 'PATCH',
    body: { leaderboardOptIn: optIn.value },
  })
  await refreshSession()
  await fetchLeaderboard()
}

onMounted(fetchLeaderboard)
</script>
