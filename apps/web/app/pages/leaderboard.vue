<template>
  <div class="flex flex-col grow min-h-0 overflow-y-auto px-4 py-6 sm:px-8 max-w-5xl mx-auto w-full gap-6">
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
      <div>
        <h1 class="text-2xl font-bold text-white flex items-center gap-2">
          <Icon name="material-symbols:trophy-rounded" class="text-amber-400" size="1.5rem" />
          <span>Opt-In Leaderboard</span>
        </h1>
        <p class="text-sm text-slate-400">
          Only students who opt in appear on rankings. Best attempt per test is shown.
        </p>
      </div>

      <div class="flex items-center gap-3">
        <select
          v-model="selectedTestId"
          class="rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-sm text-white"
          @change="fetchLeaderboard"
        >
          <option v-for="t in tests" :key="t.id" :value="t.id">{{ t.title }}</option>
        </select>
        <label class="flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs text-slate-200 cursor-pointer">
          <input
            v-model="optIn"
            type="checkbox"
            class="accent-emerald-400"
            @change="toggleOptIn"
          >
          <span>Show me</span>
        </label>
      </div>
    </div>

    <div v-if="loading" class="text-sm text-slate-400">
      Loading rankings...
    </div>
    <div v-else-if="entries.length === 0" class="rounded-2xl border border-white/10 bg-white/5 p-8 text-center text-slate-400">
      No opted-in attempts for this test yet.
    </div>
    <div v-else class="overflow-x-auto rounded-2xl border border-white/10 bg-white/5">
      <table class="w-full text-sm text-left">
        <thead class="border-b border-white/10 text-xs uppercase text-slate-400">
          <tr>
            <th class="px-4 py-3">Rank</th>
            <th class="px-4 py-3">Student</th>
            <th class="px-4 py-3">Score</th>
            <th class="px-4 py-3">Accuracy</th>
            <th class="px-4 py-3">Date</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-white/10">
          <tr
            v-for="entry in entries"
            :key="`${entry.rank}-${entry.name}`"
            :class="entry.isCurrentUser ? 'bg-emerald-500/10' : 'hover:bg-white/5'"
          >
            <td class="px-4 py-3 font-bold text-amber-300">#{{ entry.rank }}</td>
            <td class="px-4 py-3 flex items-center gap-2.5">
              <img
                v-if="entry.avatarUrl"
                :src="entry.avatarUrl"
                alt="Avatar"
                class="size-7 rounded-full object-cover"
              >
              <span class="font-medium text-white">
                {{ entry.name }}
                <span v-if="entry.isCurrentUser" class="ml-1 text-xs text-emerald-400">(You)</span>
              </span>
            </td>
            <td class="px-4 py-3 font-bold text-emerald-400">{{ entry.score }} / {{ entry.maxMarks }}</td>
            <td class="px-4 py-3 text-cyan-300">{{ entry.accuracy }}%</td>
            <td class="px-4 py-3 text-xs text-slate-400">{{ new Date(entry.createdAt).toLocaleDateString() }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
interface LeaderboardResponse {
  tests: Array<{ id: string, title: string }>
  selectedTestId: string | null
  optIn: boolean
  entries: Array<{
    rank: number
    name: string
    avatarUrl: string | null
    isCurrentUser: boolean
    score: number
    maxMarks: number
    accuracy: number
    createdAt: string
  }>
}

const { refreshSession } = useMockingbirdSession()
const loading = ref(true)
const tests = ref<LeaderboardResponse['tests']>([])
const selectedTestId = ref('')
const optIn = ref(false)
const entries = ref<LeaderboardResponse['entries']>([])

async function fetchLeaderboard() {
  loading.value = true
  try {
    const query = selectedTestId.value ? `?testId=${encodeURIComponent(selectedTestId.value)}` : ''
    const data = await $fetch<LeaderboardResponse>(`/api/leaderboard${query}`)
    tests.value = data.tests
    if (!selectedTestId.value && data.selectedTestId) {
      selectedTestId.value = data.selectedTestId
    }
    optIn.value = data.optIn
    entries.value = data.entries
  }
  finally {
    loading.value = false
  }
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
