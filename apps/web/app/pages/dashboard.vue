<template>
  <div class="flex flex-col grow min-h-0 overflow-y-auto px-4 py-6 sm:px-8 max-w-7xl mx-auto w-full gap-6">
    <!-- Top Welcome & Settings Bar -->
    <div class="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 rounded-2xl border border-white/10 bg-white/5 p-5">
      <div>
        <h1 class="text-2xl font-bold text-white">
          Welcome back, {{ session?.user?.name || session?.user?.email }}
        </h1>
        <p class="text-sm text-slate-400 mt-0.5">
          Select a mock test to launch the JEE CBT runner or review Quizrr-grade analytics from past attempts.
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-3">
        <div class="flex items-center gap-2 rounded-xl border border-white/10 bg-slate-900/60 px-3 py-1.5">
          <span class="text-xs text-slate-400">Target Score</span>
          <input
            v-model.number="targetScore"
            type="number"
            min="0"
            max="360"
            class="w-16 bg-transparent text-sm font-bold text-emerald-400 focus:outline-none text-center"
            @change="savePreferences"
          >
        </div>

        <div class="flex items-center gap-2 rounded-xl border border-white/10 bg-slate-900/60 px-3 py-1.5">
          <span class="text-xs text-slate-400">CBT Theme</span>
          <select
            v-model="preferredCbtTheme"
            class="bg-transparent text-sm font-semibold text-cyan-300 focus:outline-none"
            @change="savePreferences"
          >
            <option value="nta" class="bg-slate-900">NTA Classic</option>
            <option value="apple_glass" class="bg-slate-900">Apple Glass</option>
            <option value="gay_ui" class="bg-slate-900">Gay UI 🏳️‍🌈</option>
          </select>
        </div>

        <label class="flex items-center gap-2 rounded-xl border border-white/10 bg-slate-900/60 px-3 py-1.5 cursor-pointer text-xs text-slate-300">
          <input
            v-model="leaderboardOptIn"
            type="checkbox"
            class="accent-emerald-400"
            @change="savePreferences"
          >
          <span>Leaderboard Opt-In</span>
        </label>
      </div>
    </div>

    <!-- Available Mock Tests -->
    <div>
      <div class="flex items-center justify-between mb-3">
        <h2 class="text-lg font-bold text-white flex items-center gap-2">
          <Icon name="line-md:computer" class="text-emerald-400" size="1.3rem" />
          <span>Available Mock Tests</span>
        </h2>
        <span class="text-xs text-slate-400">{{ tests.length }} tests available</span>
      </div>

      <div v-if="loading" class="text-sm text-slate-400 py-6">
        Loading tests...
      </div>
      <div v-else-if="tests.length === 0" class="rounded-2xl border border-white/10 bg-white/5 p-8 text-center text-slate-400">
        No mock tests published yet. Ask your admin to upload a pdf2cbt ZIP + answer key on <code>/admin</code>.
      </div>
      <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <div
          v-for="test in tests"
          :key="test.id"
          class="rounded-2xl border border-white/10 bg-white/5 p-5 flex flex-col justify-between gap-4 hover:border-emerald-500/40 transition"
        >
          <div>
            <div class="flex items-start justify-between gap-2">
              <h3 class="font-bold text-base text-white leading-snug">
                {{ test.title }}
              </h3>
              <span class="shrink-0 rounded-full bg-cyan-500/15 text-cyan-300 px-2.5 py-0.5 text-xs font-semibold">
                {{ Math.round(test.durationSec / 60) }}m
              </span>
            </div>
            <div class="mt-2 flex flex-wrap gap-1.5">
              <span
                v-for="sub in test.subjects"
                :key="sub"
                class="rounded-md bg-white/8 px-2 py-0.5 text-[11px] text-slate-300"
              >
                {{ sub }}
              </span>
            </div>
            <div class="mt-3 text-xs text-slate-400 flex items-center gap-4">
              <span>{{ test.questionCount }} Questions</span>
              <span>{{ test.attemptsCount }} Attempts</span>
              <span v-if="test.bestScore !== null" class="text-emerald-400 font-semibold">
                Best: {{ test.bestScore }}
              </span>
            </div>
          </div>

          <div class="flex gap-2 pt-2 border-t border-white/10">
            <NuxtLink :to="`/test/${test.id}`" class="flex-1">
              <BaseButton
                class="w-full"
                label="Start CBT"
                icon-name="mdi:play-circle-outline"
              />
            </NuxtLink>
            <NuxtLink v-if="test.latestAttemptId" :to="`/analysis/${test.latestAttemptId}`">
              <BaseButton
                variant="outline"
                label="Analysis"
                icon-name="material-symbols:bar-chart-4-bars-rounded"
              />
            </NuxtLink>
          </div>
        </div>
      </div>
    </div>

    <!-- Recent Attempts -->
    <div>
      <h2 class="text-lg font-bold text-white mb-3 flex items-center gap-2">
        <Icon name="material-symbols:history-rounded" class="text-cyan-400" size="1.3rem" />
        <span>Recent Attempts & Analytics</span>
      </h2>

      <div v-if="attempts.length === 0" class="rounded-2xl border border-white/10 bg-white/5 p-6 text-sm text-slate-400">
        You haven't completed a test yet. Start one above to unlock your Quizrr-grade analytics!
      </div>
      <div v-else class="overflow-x-auto rounded-2xl border border-white/10 bg-white/5">
        <table class="w-full text-sm text-left">
          <thead class="border-b border-white/10 text-xs uppercase text-slate-400">
            <tr>
              <th class="px-4 py-3">Test</th>
              <th class="px-4 py-3">Score</th>
              <th class="px-4 py-3">Target Gap</th>
              <th class="px-4 py-3">Accuracy</th>
              <th class="px-4 py-3">Date</th>
              <th class="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-white/10">
            <tr v-for="att in attempts" :key="att.id" class="hover:bg-white/5">
              <td class="px-4 py-3 font-medium text-white">{{ att.testTitle }}</td>
              <td class="px-4 py-3 font-bold text-emerald-400">
                {{ att.score }} / {{ att.maxMarks }}
              </td>
              <td class="px-4 py-3">
                <span :class="att.score >= targetScore ? 'text-emerald-400' : 'text-amber-300'">
                  {{ att.score >= targetScore ? `+${Math.round(att.score - targetScore)} above` : `${Math.round(targetScore - att.score)} below` }}
                </span>
              </td>
              <td class="px-4 py-3 text-cyan-300">{{ att.accuracy }}%</td>
              <td class="px-4 py-3 text-slate-400 text-xs">
                {{ new Date(att.createdAt).toLocaleString() }}
              </td>
              <td class="px-4 py-3 text-right flex justify-end gap-2">
                <NuxtLink :to="`/test/retest?attemptId=${att.id}&filter=wrong`">
                  <BaseButton size="sm" variant="outline" label="Retest Errors" />
                </NuxtLink>
                <NuxtLink :to="`/analysis/${att.id}`">
                  <BaseButton size="sm" variant="outline" label="View Analysis" />
                </NuxtLink>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
interface DashboardTest {
  id: string
  title: string
  durationSec: number
  subjects: string[]
  questionCount: number
  attemptsCount: number
  bestScore: number | null
  latestAttemptId: string | null
}

interface DashboardAttempt {
  id: string
  testId: string
  testTitle: string
  score: number
  maxMarks: number
  accuracy: number
  createdAt: string
}

const { session, refreshSession } = useMockingbirdSession()

const loading = ref(true)
const tests = ref<DashboardTest[]>([])
const attempts = ref<DashboardAttempt[]>([])

const targetScore = ref(session.value?.user?.targetScore ?? 200)
const rawPrefTheme = session.value?.user?.preferredCbtTheme
const preferredCbtTheme = ref(
  rawPrefTheme === 'apple_glass' || rawPrefTheme === 'gay_ui' ? rawPrefTheme : 'nta',
)
const leaderboardOptIn = ref(session.value?.user?.leaderboardOptIn ?? false)

async function loadData() {
  loading.value = true
  try {
    const [testsRes, attemptsRes] = await Promise.all([
      $fetch<DashboardTest[]>('/api/tests'),
      $fetch<DashboardAttempt[]>('/api/attempts'),
    ])
    tests.value = testsRes
    attempts.value = attemptsRes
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
      leaderboardOptIn: leaderboardOptIn.value,
    },
  })
  await refreshSession()
}

onMounted(loadData)
</script>
