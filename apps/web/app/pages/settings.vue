<template>
  <div class="flex flex-col grow min-h-0 overflow-y-auto px-3 sm:px-6 pb-12 pt-2">
    <div class="mx-auto w-full max-w-5xl space-y-6">
      <!-- Header -->
      <section class="lg-card p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div class="inline-flex items-center gap-2 lg-pill px-3 py-1 text-xs font-semibold text-cyan-400">
            <Icon name="material-symbols:settings-rounded" size="0.95rem" />
            <span>Account &amp; Workspace Preferences</span>
          </div>
          <h1 class="mt-2 text-2xl sm:text-3xl font-bold tracking-tight lg-text-primary">
            Settings
          </h1>
          <p class="mt-1 text-xs sm:text-sm lg-text-muted">
            Personalize your JEE target score, exam interface theme, ideal time benchmarks, and leaderboard privacy.
          </p>
        </div>

        <NuxtLink to="/dashboard">
          <button
            type="button"
            class="lg-pill px-4 py-2 text-xs font-semibold lg-text-secondary hover:bg-white/15 cursor-pointer"
          >
            ← Back to Dashboard
          </button>
        </NuxtLink>
      </section>

      <!-- Account Card -->
      <section class="lg-card p-6 space-y-4">
        <h2 class="text-base font-bold lg-text-primary">Profile &amp; Access Pass</h2>

        <div class="lg-subcard p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div
            class="flex items-center gap-3.5 select-none"
            @pointerdown="startHold"
            @pointerup="cancelHold"
            @pointerleave="cancelHold"
            @pointercancel="cancelHold"
            @contextmenu.prevent
          >
            <img
              v-if="session?.user?.avatarUrl"
              :src="session.user.avatarUrl"
              alt="Profile Avatar"
              class="size-12 rounded-full object-cover border border-white/25 pointer-events-none"
            >
            <div
              v-else
              class="size-12 rounded-full bg-gradient-to-br from-emerald-400 to-cyan-500 flex items-center justify-center text-slate-950 font-extrabold text-lg"
            >
              {{ session?.user?.email?.[0]?.toUpperCase() || 'U' }}
            </div>
            <div>
              <div class="text-sm font-bold lg-text-primary">
                {{ session?.user?.name || 'JEE Candidate' }}
              </div>
              <div class="text-xs font-mono lg-text-muted">
                {{ session?.user?.email }}
              </div>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <span
              class="lg-pill px-3 py-1 text-xs font-bold"
              :class="session?.isPaid
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/35'
                : 'bg-cyan-500/20 text-cyan-300 border-cyan-400/35'"
            >
              {{ session?.isPaid ? 'Paid Pass Active' : 'Authorized Access' }}
            </span>
            <span
              v-if="session?.user?.submittedUtr"
              class="lg-pill px-3 py-1 text-xs font-mono lg-text-muted"
            >
              UTR: {{ session.user.submittedUtr }}
            </span>
          </div>
        </div>
      </section>

      <!-- Study Goals, Theme & Privacy -->
      <section class="lg-card p-6 space-y-5">
        <div class="flex items-center justify-between">
          <div>
            <h2 class="text-base font-bold lg-text-primary">JEE Target, Exam Theme &amp; Privacy</h2>
            <p class="text-xs lg-text-muted">Synced across devices with your Google account</p>
          </div>
          <span
            v-if="saveToast"
            class="lg-pill px-3 py-1 text-xs font-bold bg-emerald-500/20 text-emerald-300 border-emerald-400/35"
          >
            {{ saveToast }}
          </span>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <!-- Target JEE Score -->
          <div class="lg-subcard p-4 space-y-3">
            <div class="flex items-center justify-between">
              <label class="text-xs font-bold uppercase tracking-wider lg-text-muted">Target Score (out of 300 / 360)</label>
              <span class="text-lg font-extrabold text-emerald-400">{{ form.targetScore }}</span>
            </div>
            <input
              v-model.number="form.targetScore"
              type="range"
              min="50"
              max="360"
              step="5"
              class="w-full accent-emerald-400"
            >
            <div class="flex justify-between text-[11px] lg-text-muted">
              <span>50</span>
              <span>150</span>
              <span>220</span>
              <span>300</span>
              <span>360</span>
            </div>
          </div>

          <!-- Leaderboard Visibility -->
          <div class="lg-subcard p-4 flex flex-col justify-between gap-3">
            <div>
              <div class="text-xs font-bold uppercase tracking-wider lg-text-muted">Public Peer Leaderboard</div>
              <p class="mt-1 text-xs lg-text-secondary leading-relaxed">
                Opt in to show your name, score %, and accuracy on the anonymized cohort leaderboard. Turning this off hides you while keeping your personal rank predictor active.
              </p>
            </div>
            <label class="inline-flex items-center gap-3 cursor-pointer select-none">
              <input
                v-model="form.leaderboardOptIn"
                type="checkbox"
                class="size-4 accent-emerald-400"
              >
              <span class="text-sm font-semibold lg-text-primary">
                {{ form.leaderboardOptIn ? 'Visible on Leaderboard' : 'Hidden (Private Mode)' }}
              </span>
            </label>
          </div>
        </div>

        <!-- Default CBT Exam Theme -->
        <div class="space-y-2.5">
          <label class="text-xs font-bold uppercase tracking-wider lg-text-muted">Default CBT Exam Interface Theme</label>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
            <button
              v-for="theme in CBT_THEMES"
              :key="theme.id"
              type="button"
              class="lg-subcard p-4 text-left transition cursor-pointer"
              :class="form.preferredCbtTheme === theme.id ? 'border-emerald-400 bg-emerald-500/15 ring-1 ring-emerald-400/50' : 'hover:bg-white/10'"
              @click="form.preferredCbtTheme = theme.id"
            >
              <div class="flex items-center justify-between gap-2">
                <span class="text-sm font-bold lg-text-primary">{{ theme.label }}</span>
                <span
                  class="size-4 rounded-full border border-white/30"
                  :style="{ background: theme.swatch }"
                />
              </div>
              <p class="mt-1.5 text-xs lg-text-muted">{{ theme.description }}</p>
            </button>
          </div>
        </div>

        <!-- Dashboard Appearance -->
        <div class="lg-subcard p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div class="text-sm font-bold lg-text-primary">Dashboard Liquid Glass Surface</div>
            <div class="text-xs lg-text-muted">Switch between Dark Liquid Glass and Light Frost Glass</div>
          </div>
          <div class="flex gap-2">
            <button
              type="button"
              class="lg-pill px-4 py-1.5 text-xs font-bold cursor-pointer"
              :class="glassMode === 'dark' ? 'lg-pill-active' : 'lg-text-secondary hover:bg-white/10'"
              @click="glassMode !== 'dark' && toggleGlassTheme()"
            >
              Dark Glass
            </button>
            <button
              type="button"
              class="lg-pill px-4 py-1.5 text-xs font-bold cursor-pointer"
              :class="glassMode === 'light' ? 'lg-pill-active' : 'lg-text-secondary hover:bg-white/10'"
              @click="glassMode !== 'light' && toggleGlassTheme()"
            >
              Light Glass
            </button>
          </div>
        </div>

        <div class="flex justify-end">
          <button
            type="button"
            :disabled="savingCloud"
            class="rounded-full px-6 py-2.5 text-xs sm:text-sm font-bold bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 shadow-lg hover:brightness-105 disabled:opacity-50 cursor-pointer"
            @click="saveCloudPreferences()"
          >
            {{ savingCloud ? 'Saving...' : 'Save Account Preferences' }}
          </button>
        </div>
      </section>

      <!-- Attempt Analytics Ideal Time Benchmarks -->
      <section class="lg-card p-6 space-y-4">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 class="text-base font-bold lg-text-primary">Ideal Time Per Question Benchmarks</h2>
            <p class="text-xs lg-text-muted">
              Used across Attempt Analysis to separate Perfect vs Overtime questions
            </p>
          </div>
          <button
            type="button"
            class="lg-pill px-3.5 py-1.5 text-xs font-semibold lg-text-secondary hover:bg-white/10 cursor-pointer"
            @click="handleResetIdealTimes()"
          >
            Reset Defaults (90s / 150s / 180s)
          </button>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div class="lg-subcard p-4 space-y-2">
            <div class="flex justify-between text-xs font-bold">
              <span class="text-emerald-400">Chemistry</span>
              <span class="lg-text-primary">{{ idealTimes.Chemistry }}s</span>
            </div>
            <input v-model.number="idealTimes.Chemistry" type="range" min="30" max="360" step="10" class="w-full accent-emerald-400" @change="saveIdealTimes()">
          </div>
          <div class="lg-subcard p-4 space-y-2">
            <div class="flex justify-between text-xs font-bold">
              <span class="text-sky-400">Physics</span>
              <span class="lg-text-primary">{{ idealTimes.Physics }}s</span>
            </div>
            <input v-model.number="idealTimes.Physics" type="range" min="30" max="360" step="10" class="w-full accent-sky-400" @change="saveIdealTimes()">
          </div>
          <div class="lg-subcard p-4 space-y-2">
            <div class="flex justify-between text-xs font-bold">
              <span class="text-violet-400">Mathematics</span>
              <span class="lg-text-primary">{{ idealTimes.Mathematics }}s</span>
            </div>
            <input v-model.number="idealTimes.Mathematics" type="range" min="30" max="360" step="10" class="w-full accent-violet-400" @change="saveIdealTimes()">
          </div>
        </div>
      </section>

      <!-- CBT Local Drafts & Support -->
      <section class="lg-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div class="space-y-1">
          <h2 class="text-base font-bold lg-text-primary">Local Exam Drafts &amp; Support</h2>
          <p class="text-xs lg-text-muted">
            {{ localDraftCount }} saved in-progress exam draft(s) on this browser · Support:
            <a href="mailto:subbyshoot@gmail.com?subject=Mockingbird%20Support" class="font-mono text-emerald-400 hover:underline">subbyshoot@gmail.com</a>
          </p>
        </div>

        <button
          type="button"
          class="lg-pill px-4 py-2 text-xs font-bold text-rose-300 hover:bg-rose-500/15 border-rose-400/30 cursor-pointer"
          @click="clearLocalDrafts()"
        >
          Clear Local Exam Drafts
        </button>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
const { session, refreshSession } = useMockingbirdSession()
const { glassMode, toggleGlassTheme } = useLiquidGlassTheme()
const { idealTimes, loadIdealTimes, saveIdealTimes, resetIdealTimes } = useIdealTimePreferences()
const { startHold, cancelHold } = useHiddenAdminGate()

const CBT_THEMES = [
  {
    id: 'nta',
    label: 'NTA Classic',
    description: 'Authentic JEE Main NTA interface & 5-state palette.',
    swatch: '#7d00b3',
  },
  {
    id: 'apple_glass',
    label: 'Apple Glass (iOS 26)',
    description: 'Frosted Liquid Glass pills, specular bevels & soft mesh.',
    swatch: 'linear-gradient(135deg, #38bdf8, #818cf8)',
  },
  {
    id: 'gay_ui',
    label: 'Pride Mode',
    description: 'Vibrant animated rainbow gradients & high-energy pills.',
    swatch: 'linear-gradient(135deg, #ef4444, #f59e0b, #10b981, #3b82f6, #8b5cf6)',
  },
] as const

const form = reactive({
  targetScore: 200,
  preferredCbtTheme: 'nta' as string,
  leaderboardOptIn: false,
})

const savingCloud = ref(false)
const saveToast = ref('')
const localDraftCount = ref(0)

function countLocalDrafts() {
  if (!import.meta.client) return
  let count = 0
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i)
    if (k && k.startsWith('mockingbird:draft:')) {
      count++
    }
  }
  localDraftCount.value = count
}

function clearLocalDrafts() {
  if (!import.meta.client) return
  const keysToRemove: string[] = []
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i)
    if (k && k.startsWith('mockingbird:draft:')) {
      keysToRemove.push(k)
    }
  }
  for (const k of keysToRemove) {
    localStorage.removeItem(k)
  }
  countLocalDrafts()
  saveToast.value = 'Cleared browser exam drafts'
  setTimeout(() => {
    saveToast.value = ''
  }, 2500)
}

function handleResetIdealTimes() {
  resetIdealTimes()
  saveToast.value = 'Ideal times reset'
  setTimeout(() => {
    saveToast.value = ''
  }, 2000)
}

async function saveCloudPreferences() {
  savingCloud.value = true
  saveToast.value = ''
  try {
    await $fetch('/api/user/preferences', {
      method: 'PATCH',
      body: {
        targetScore: form.targetScore,
        preferredCbtTheme: form.preferredCbtTheme,
        leaderboardOptIn: form.leaderboardOptIn,
      },
    })
    await refreshSession()
    saveToast.value = 'Saved to your account'
    setTimeout(() => {
      saveToast.value = ''
    }, 2500)
  }
  finally {
    savingCloud.value = false
  }
}

watch(
  () => session.value?.user,
  (u) => {
    if (!u) return
    form.targetScore = u.targetScore ?? 200
    form.preferredCbtTheme = u.preferredCbtTheme || 'nta'
    form.leaderboardOptIn = Boolean(u.leaderboardOptIn)
  },
  { immediate: true },
)

onMounted(() => {
  loadIdealTimes()
  countLocalDrafts()
})
</script>
