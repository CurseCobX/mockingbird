<template>
  <div class="flex flex-col grow min-h-0 overflow-y-auto px-3 sm:px-6 pb-12 pt-2">
    <div class="mx-auto w-full max-w-6xl space-y-6">
      <!-- Top Header -->
      <section class="lg-card p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div class="inline-flex items-center gap-2 lg-pill px-3 py-1 text-xs font-bold bg-emerald-500/20 text-emerald-300 border-emerald-400/35">
            <Icon name="mdi:shield-check-outline" size="0.95rem" />
            <span>Admin Console Unlocked</span>
          </div>
          <h1 class="mt-2 text-2xl sm:text-3xl font-bold tracking-tight lg-text-primary">
            Mockingbird Command Center
          </h1>
          <p class="mt-1 text-xs sm:text-sm lg-text-muted">
            Direct-to-Storage test publisher (no 4.5 MB limit), test metadata editor, paywall control, and attempt moderation.
          </p>
        </div>

        <div class="flex flex-wrap gap-2">
          <button
            type="button"
            class="lg-pill px-4 py-2 text-xs font-bold text-rose-300 bg-rose-500/15 border-rose-400/30 hover:bg-rose-500/25 cursor-pointer flex items-center gap-1.5"
            @click="lockConsole()"
          >
            <Icon name="mdi:lock-outline" size="1rem" />
            <span>Lock Admin</span>
          </button>
          <NuxtLink to="/dashboard">
            <button
              type="button"
              class="lg-pill px-4 py-2 text-xs font-semibold lg-text-secondary hover:bg-white/15 cursor-pointer"
            >
              ← Dashboard
            </button>
          </NuxtLink>
        </div>
      </section>

      <!-- KPI Overview -->
      <section class="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div class="lg-card p-4">
          <div class="text-[11px] uppercase lg-text-muted font-semibold">Total Users</div>
          <div class="mt-1 text-2xl font-extrabold lg-text-primary">{{ overview?.stats.totalUsers ?? 0 }}</div>
        </div>
        <div class="lg-card p-4">
          <div class="text-[11px] uppercase lg-text-muted font-semibold">Paid Users</div>
          <div class="mt-1 text-2xl font-extrabold text-emerald-400">{{ overview?.stats.paidUsers ?? 0 }}</div>
        </div>
        <div class="lg-card p-4">
          <div class="text-[11px] uppercase lg-text-muted font-semibold">Pending UTRs</div>
          <div class="mt-1 text-2xl font-extrabold text-amber-400">{{ overview?.stats.pendingUtrs ?? 0 }}</div>
        </div>
        <div class="lg-card p-4">
          <div class="text-[11px] uppercase lg-text-muted font-semibold">Mock Tests</div>
          <div class="mt-1 text-2xl font-extrabold text-cyan-400">{{ overview?.stats.totalTests ?? 0 }}</div>
        </div>
        <div class="lg-card p-4">
          <div class="text-[11px] uppercase lg-text-muted font-semibold">Total Attempts</div>
          <div class="mt-1 text-2xl font-extrabold text-violet-400">{{ overview?.stats.totalAttempts ?? 0 }}</div>
        </div>
      </section>

      <!-- Navigation Pills -->
      <div class="flex flex-wrap gap-1.5">
        <button
          v-for="tab in ADMIN_TABS"
          :key="tab.id"
          type="button"
          class="lg-pill px-4 py-2 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          :class="activeTab === tab.id ? 'lg-pill-active' : 'lg-text-secondary hover:bg-white/10'"
          @click="activeTab = tab.id"
        >
          <Icon :name="tab.icon" size="1rem" />
          <span>{{ tab.label }}</span>
        </button>
      </div>

      <!-- TAB 1: Direct-to-Supabase Publisher -->
      <section v-show="activeTab === 'publish'" class="lg-card p-6 space-y-5">
        <div>
          <h2 class="text-lg font-bold lg-text-primary">Publish New Mock Test (Unlimited Size)</h2>
          <p class="text-xs lg-text-muted">
            Unzips in browser and streams PNG assets straight to private Supabase Storage via signed URLs — completely bypassing Vercel's 4.5 MB limit.
          </p>
        </div>

        <form class="space-y-4" @submit.prevent="uploadTest">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label for="test_title" class="block text-xs font-semibold lg-text-muted mb-1.5">Test Title (optional override)</label>
              <input
                id="test_title"
                v-model="title"
                placeholder="e.g. JEE Main Full Mock #01"
                class="w-full rounded-xl border border-white/15 bg-slate-900/70 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-cyan-400"
              >
            </div>
            <div>
              <label for="test_duration" class="block text-xs font-semibold lg-text-muted mb-1.5">Duration in Seconds (optional override)</label>
              <input
                id="test_duration"
                v-model="durationSec"
                type="number"
                placeholder="10800 (3 hours)"
                class="w-full rounded-xl border border-white/15 bg-slate-900/70 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-cyan-400"
              >
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div class="lg-subcard p-4">
              <label for="zip_file" class="block text-xs font-bold lg-text-primary mb-1">1. Test Archive ZIP (.zip)</label>
              <p class="text-[11px] lg-text-muted mb-2.5">
                Contains <code>data.json</code> and PNGs named <code>{Section}__--__{secQueId}__--__{part}.png</code>.
              </p>
              <input
                id="zip_file"
                type="file"
                accept=".zip,application/zip"
                class="block w-full text-xs text-slate-200 file:mr-3 file:py-1.5 file:px-3 file:rounded-full file:border-0 file:bg-emerald-500/20 file:text-emerald-300 file:font-semibold"
                @change="onZipSelected"
              >
            </div>

            <div class="lg-subcard p-4">
              <label for="key_file" class="block text-xs font-bold lg-text-primary mb-1">2. Answer Key JSON (answer_key.json)</label>
              <p class="text-[11px] lg-text-muted mb-2.5">
                Contains <code>testConfig</code>, <code>testData</code> / <code>pdfCropperData</code>, and <code>testAnswerKey</code>.
              </p>
              <input
                id="key_file"
                type="file"
                accept=".json,application/json"
                class="block w-full text-xs text-slate-200 file:mr-3 file:py-1.5 file:px-3 file:rounded-full file:border-0 file:bg-cyan-500/20 file:text-cyan-300 file:font-semibold"
                @change="onKeySelected"
              >
            </div>
          </div>

          <div v-if="uploadProgress.total > 0" class="lg-subcard p-3.5 space-y-2">
            <div class="flex justify-between text-xs font-semibold lg-text-primary">
              <span>{{ uploadProgress.label }}</span>
              <span>{{ uploadProgress.completed }} / {{ uploadProgress.total }} PNGs ({{ Math.round((uploadProgress.completed / uploadProgress.total) * 100) }}%)</span>
            </div>
            <div class="h-2 w-full rounded-full bg-white/10 overflow-hidden">
              <div
                class="h-full rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400 transition-all duration-200"
                :style="{ width: `${Math.round((uploadProgress.completed / uploadProgress.total) * 100)}%` }"
              />
            </div>
          </div>

          <p v-if="uploadError" class="rounded-xl bg-rose-500/15 border border-rose-400/35 px-3.5 py-2.5 text-xs text-rose-200">
            {{ uploadError }}
          </p>
          <p v-if="uploadSuccess" class="rounded-xl bg-emerald-500/15 border border-emerald-400/35 px-3.5 py-2.5 text-xs text-emerald-200">
            {{ uploadSuccess }}
          </p>

          <button
            type="submit"
            :disabled="uploading || !zipFile || !answerKeyFile"
            class="rounded-full px-6 py-2.5 text-xs sm:text-sm font-bold bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 shadow-lg hover:brightness-105 disabled:opacity-50 cursor-pointer flex items-center gap-2"
          >
            <Icon name="mdi:cloud-upload" size="1.1rem" />
            <span>{{ uploading ? 'Uploading & Publishing...' : 'Upload & Publish Test' }}</span>
          </button>
        </form>
      </section>

      <!-- TAB 2: Manage Tests -->
      <section v-show="activeTab === 'tests'" class="lg-card p-6 space-y-4">
        <div class="flex items-center justify-between">
          <h2 class="text-lg font-bold lg-text-primary">Published Mock Tests ({{ tests.length }})</h2>
          <button
            type="button"
            class="lg-pill px-3 py-1.5 text-xs font-semibold lg-text-secondary hover:bg-white/10 cursor-pointer"
            @click="fetchOverview()"
          >
            Refresh
          </button>
        </div>

        <div v-if="tests.length === 0" class="text-sm lg-text-muted py-4">
          No tests published yet. Upload your first test from the Publish tab.
        </div>
        <div v-else class="space-y-3">
          <div
            v-for="t in tests"
            :key="t.id"
            class="lg-subcard p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3"
          >
            <div v-if="editingTestId === t.id" class="flex-1 flex flex-wrap gap-2 items-center">
              <input
                v-model="editForm.title"
                placeholder="Test Title"
                class="flex-1 min-w-48 rounded-lg border border-white/20 bg-slate-900/80 px-3 py-1.5 text-sm text-white"
              >
              <input
                v-model.number="editForm.durationSec"
                type="number"
                min="60"
                class="w-32 rounded-lg border border-white/20 bg-slate-900/80 px-3 py-1.5 text-sm text-white"
              >
              <button
                type="button"
                class="rounded-full bg-emerald-400 text-slate-950 px-3.5 py-1.5 text-xs font-bold cursor-pointer"
                @click="saveTestEdit(t.id)"
              >
                Save
              </button>
              <button
                type="button"
                class="lg-pill px-3 py-1.5 text-xs font-semibold lg-text-secondary cursor-pointer"
                @click="editingTestId = null"
              >
                Cancel
              </button>
            </div>
            <div v-else>
              <div class="font-bold lg-text-primary">{{ t.title }}</div>
              <div class="text-xs lg-text-muted mt-0.5">
                {{ t.questionCount }} questions · {{ Math.round(t.durationSec / 60) }} mins · {{ t.attemptsCount }} attempts ·
                <span class="font-mono">{{ t.id }}</span>
              </div>
            </div>

            <div class="flex flex-wrap gap-2">
              <button
                type="button"
                class="lg-pill px-3 py-1.5 text-xs font-semibold lg-text-secondary hover:bg-white/10 cursor-pointer"
                @click="startEditTest(t)"
              >
                Edit
              </button>
              <NuxtLink :to="`/test/${t.id}`">
                <button
                  type="button"
                  class="lg-pill px-3 py-1.5 text-xs font-bold text-cyan-300 bg-cyan-500/15 hover:bg-cyan-500/25 cursor-pointer"
                >
                  Launch CBT
                </button>
              </NuxtLink>
              <button
                type="button"
                class="lg-pill px-3 py-1.5 text-xs font-bold text-rose-300 bg-rose-500/15 hover:bg-rose-500/25 cursor-pointer"
                @click="deleteTest(t.id)"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      </section>

      <!-- TAB 3: Users & Paywall Control -->
      <section v-show="activeTab === 'users'" class="lg-card p-6 space-y-4">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div class="flex flex-wrap gap-1.5">
            <button
              v-for="f in USER_FILTERS"
              :key="f.id"
              type="button"
              class="lg-pill px-3 py-1.5 text-xs font-bold cursor-pointer"
              :class="userFilter === f.id ? 'lg-pill-active' : 'lg-text-secondary hover:bg-white/10'"
              @click="userFilter = f.id"
            >
              {{ f.label }}
            </button>
          </div>
          <input
            v-model="userSearch"
            placeholder="Search email or UTR..."
            class="lg-subcard px-3.5 py-1.5 text-xs lg-text-primary focus:outline-none w-full sm:w-64"
          >
        </div>

        <div class="lg-data-surface overflow-x-auto">
          <table class="w-full text-sm text-left">
            <thead class="border-b border-white/10 text-xs uppercase lg-text-muted">
              <tr>
                <th class="px-4 py-3">User</th>
                <th class="px-4 py-3">Paywall Status</th>
                <th class="px-4 py-3">Submitted UTR</th>
                <th class="px-4 py-3">Attempts</th>
                <th class="px-4 py-3">Leaderboard</th>
                <th class="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-white/10">
              <tr v-for="u in filteredUsers" :key="u.email">
                <td class="px-4 py-3">
                  <div class="font-bold text-xs lg-text-primary">{{ u.name || 'Student' }}</div>
                  <div class="text-[11px] font-mono lg-text-muted">{{ u.email }}</div>
                </td>
                <td class="px-4 py-3">
                  <span
                    class="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                    :class="u.isPaid
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : u.submittedUtr
                        ? 'bg-amber-500/20 text-amber-300'
                        : 'bg-slate-500/20 text-slate-300'"
                  >
                    {{ u.isPaid ? 'Paid' : u.submittedUtr ? 'Pending UTR' : 'Unpaid' }}
                  </span>
                </td>
                <td class="px-4 py-3 font-mono text-xs lg-text-secondary">
                  {{ u.submittedUtr || '—' }}
                </td>
                <td class="px-4 py-3 text-xs lg-text-secondary">{{ u.attemptsCount }}</td>
                <td class="px-4 py-3 text-xs">
                  <button
                    type="button"
                    class="lg-pill px-2.5 py-0.5 text-[11px] font-semibold cursor-pointer"
                    :class="u.leaderboardOptIn ? 'text-cyan-300 bg-cyan-500/15' : 'lg-text-muted'"
                    @click="toggleUserLeaderboard(u)"
                  >
                    {{ u.leaderboardOptIn ? 'Public' : 'Hidden' }}
                  </button>
                </td>
                <td class="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                  <button
                    type="button"
                    class="lg-pill px-3 py-1 text-xs font-bold cursor-pointer"
                    :class="u.isPaid
                      ? 'text-rose-300 bg-rose-500/15 hover:bg-rose-500/25'
                      : 'text-slate-950 bg-emerald-400 hover:brightness-105'"
                    @click="toggleUserPaid(u)"
                  >
                    {{ u.isPaid ? 'Revoke' : 'Approve Paid' }}
                  </button>
                  <button
                    v-if="u.submittedUtr"
                    type="button"
                    class="lg-pill px-2.5 py-1 text-xs lg-text-secondary hover:bg-white/10 cursor-pointer"
                    @click="clearUserUtr(u.email)"
                  >
                    Clear UTR
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- TAB 4: Attempts & Activity -->
      <section v-show="activeTab === 'attempts'" class="lg-card p-6 space-y-4">
        <h2 class="text-lg font-bold lg-text-primary">Recent Student Attempts ({{ attempts.length }})</h2>
        <div class="lg-data-surface overflow-x-auto">
          <table class="w-full text-sm text-left">
            <thead class="border-b border-white/10 text-xs uppercase lg-text-muted">
              <tr>
                <th class="px-4 py-3">Student</th>
                <th class="px-4 py-3">Test</th>
                <th class="px-4 py-3">Score</th>
                <th class="px-4 py-3">Accuracy</th>
                <th class="px-4 py-3">Date</th>
                <th class="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-white/10">
              <tr v-for="att in attempts" :key="att.id">
                <td class="px-4 py-3 font-mono text-xs lg-text-primary">{{ att.userEmail }}</td>
                <td class="px-4 py-3 text-xs font-semibold lg-text-secondary">{{ att.testTitle }}</td>
                <td class="px-4 py-3 font-bold text-emerald-400 text-xs">{{ att.score }} / {{ att.maxMarks }}</td>
                <td class="px-4 py-3 text-xs text-cyan-400">{{ att.accuracy }}%</td>
                <td class="px-4 py-3 text-xs lg-text-muted">{{ new Date(att.createdAt).toLocaleString() }}</td>
                <td class="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                  <NuxtLink :to="`/analysis/${att.id}`" class="text-xs font-bold text-cyan-400 hover:underline">
                    View
                  </NuxtLink>
                  <button
                    type="button"
                    class="text-xs font-bold text-rose-400 hover:underline cursor-pointer"
                    @click="deleteAttempt(att.id)"
                  >
                    Delete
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
import JSZip from 'jszip'

interface AdminTestItem {
  id: string
  title: string
  durationSec: number
  questionCount: number
  attemptsCount: number
  createdAt: string
}

interface AdminUserItem {
  email: string
  name: string | null
  avatarUrl: string | null
  isPaid: boolean
  submittedUtr: string | null
  paidAt: string | null
  targetScore: number
  preferredCbtTheme: string
  leaderboardOptIn: boolean
  attemptsCount: number
  createdAt: string
}

interface AdminAttemptItem {
  id: string
  testId: string
  testTitle: string
  userEmail: string
  score: number
  maxMarks: number
  accuracy: number
  createdAt: string
}

interface AdminOverviewResponse {
  stats: {
    totalUsers: number
    paidUsers: number
    pendingUtrs: number
    totalTests: number
    totalAttempts: number
  }
  users: AdminUserItem[]
  tests: AdminTestItem[]
  attempts: AdminAttemptItem[]
}

const ADMIN_TABS = [
  { id: 'publish', label: 'Publish Test', icon: 'mdi:cloud-upload-outline' },
  { id: 'tests', label: 'Manage Tests', icon: 'mdi:file-document-edit-outline' },
  { id: 'users', label: 'Users & Paywall', icon: 'mdi:account-cog-outline' },
  { id: 'attempts', label: 'Attempts', icon: 'mdi:history' },
] as const

const USER_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'pending', label: 'Pending UTR' },
  { id: 'paid', label: 'Paid' },
  { id: 'unpaid', label: 'Unpaid' },
] as const

const PNG_NAME_REGEX = /^(.*)__--__(\d+)__--__(\d+)\.png$/i

const { session, refreshSession } = useMockingbirdSession()

const activeTab = ref<(typeof ADMIN_TABS)[number]['id']>('publish')
const overview = ref<AdminOverviewResponse | null>(null)
const tests = computed(() => overview.value?.tests ?? [])
const users = computed(() => overview.value?.users ?? [])
const attempts = computed(() => overview.value?.attempts ?? [])

const title = ref('')
const durationSec = ref('')
const zipFile = ref<File | null>(null)
const answerKeyFile = ref<File | null>(null)
const uploading = ref(false)
const uploadError = ref('')
const uploadSuccess = ref('')
const uploadProgress = reactive({
  label: '',
  completed: 0,
  total: 0,
})

const editingTestId = ref<string | null>(null)
const editForm = reactive({ title: '', durationSec: 10800 })

const userFilter = ref<(typeof USER_FILTERS)[number]['id']>('all')
const userSearch = ref('')

const filteredUsers = computed(() => {
  const q = userSearch.value.trim().toLowerCase()
  return users.value.filter((u) => {
    if (userFilter.value === 'pending' && (u.isPaid || !u.submittedUtr)) return false
    if (userFilter.value === 'paid' && !u.isPaid) return false
    if (userFilter.value === 'unpaid' && u.isPaid) return false
    if (q) {
      const hitEmail = u.email.toLowerCase().includes(q)
      const hitUtr = (u.submittedUtr || '').toLowerCase().includes(q)
      const hitName = (u.name || '').toLowerCase().includes(q)
      if (!hitEmail && !hitUtr && !hitName) return false
    }
    return true
  })
})

function onZipSelected(e: Event) {
  const input = e.target as HTMLInputElement
  zipFile.value = input.files?.[0] || null
}

function onKeySelected(e: Event) {
  const input = e.target as HTMLInputElement
  answerKeyFile.value = input.files?.[0] || null
}

async function fetchOverview() {
  try {
    overview.value = await $fetch<AdminOverviewResponse>('/api/admin/overview')
  }
  catch {
    await navigateTo('/dashboard')
  }
}

async function lockConsole() {
  await $fetch('/api/admin/lock-console', { method: 'POST' })
  await refreshSession()
  await navigateTo('/dashboard')
}

async function uploadSinglePngFallback(testId: string, filename: string, bytes: Uint8Array) {
  const form = new FormData()
  form.append('testId', testId)
  form.append('filename', filename)
  const buf = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer
  form.append('file', new Blob([buf], { type: 'image/png' }), filename)
  await $fetch('/api/admin/upload-asset', {
    method: 'POST',
    body: form,
  })
}

async function uploadTest() {
  if (!zipFile.value || !answerKeyFile.value) return
  uploadError.value = ''
  uploadSuccess.value = ''
  uploadProgress.label = 'Unzipping archive in browser...'
  uploadProgress.completed = 0
  uploadProgress.total = 0
  uploading.value = true

  try {
    const keyText = await answerKeyFile.value.text()
    const answerKeyJson = JSON.parse(keyText) as Record<string, unknown>

    const zip = await JSZip.loadAsync(zipFile.value)
    let zipDataJson: Record<string, unknown> | null = null
    const pngMap = new Map<string, Uint8Array>()

    for (const [entryPath, zipObj] of Object.entries(zip.files)) {
      if (zipObj.dir) continue
      const baseName = entryPath.replace(/\\/g, '/').split('/').pop() || ''
      if (baseName === 'data.json') {
        const text = await zipObj.async('string')
        zipDataJson = JSON.parse(text) as Record<string, unknown>
      }
      else if (PNG_NAME_REGEX.test(baseName)) {
        const bytes = await zipObj.async('uint8array')
        pngMap.set(baseName, bytes)
      }
    }

    const filenames = [...pngMap.keys()]
    if (filenames.length === 0) {
      throw new Error('No question PNGs matching {Section}__--__{secQueId}__--__{part}.png were found in the ZIP.')
    }

    uploadProgress.label = 'Creating private storage upload URLs...'
    uploadProgress.total = filenames.length

    const initRes = await $fetch<{
      testId: string
      uploads: Array<{ filename: string, signedUrl: string, token: string }>
    }>('/api/admin/init-upload', {
      method: 'POST',
      body: { filenames },
    })

    uploadProgress.label = 'Streaming PNG assets directly to private Supabase Storage...'
    const CONCURRENCY = 6
    for (let i = 0; i < initRes.uploads.length; i += CONCURRENCY) {
      const batch = initRes.uploads.slice(i, i + CONCURRENCY)
      await Promise.all(
        batch.map(async (item) => {
          const bytes = pngMap.get(item.filename)!
          const arrayBuffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer
          try {
            const putRes = await fetch(item.signedUrl, {
              method: 'PUT',
              headers: { 'Content-Type': 'image/png' },
              body: arrayBuffer,
            })
            if (!putRes.ok) {
              await uploadSinglePngFallback(initRes.testId, item.filename, bytes)
            }
          }
          catch {
            await uploadSinglePngFallback(initRes.testId, item.filename, bytes)
          }
          uploadProgress.completed++
        }),
      )
    }

    uploadProgress.label = 'Finalizing test metadata & answer key...'
    const parsedDuration = Number(durationSec.value.trim())
    const finalRes = await $fetch<{
      id: string
      title: string
      totalQuestions: number
      uploadedPngCount: number
    }>('/api/admin/finalize-upload', {
      method: 'POST',
      body: {
        testId: initRes.testId,
        title: title.value.trim() || undefined,
        durationSec: Number.isFinite(parsedDuration) && parsedDuration > 0 ? Math.round(parsedDuration) : null,
        filenames,
        zipDataJson,
        answerKeyJson,
      },
    })

    uploadSuccess.value = `Published "${finalRes.title}" (${finalRes.totalQuestions} questions, ${finalRes.uploadedPngCount} PNGs stored privately).`
    title.value = ''
    durationSec.value = ''
    await fetchOverview()
  }
  catch (err: unknown) {
    const fetchErr = err as { data?: { statusMessage?: string, message?: string }, statusMessage?: string, message?: string }
    uploadError.value = fetchErr?.data?.statusMessage || fetchErr?.data?.message || fetchErr?.statusMessage || fetchErr?.message || 'Upload failed.'
  }
  finally {
    uploading.value = false
  }
}

function startEditTest(t: AdminTestItem) {
  editingTestId.value = t.id
  editForm.title = t.title
  editForm.durationSec = t.durationSec
}

async function saveTestEdit(id: string) {
  await $fetch(`/api/admin/tests/${id}`, {
    method: 'PATCH',
    body: {
      title: editForm.title.trim(),
      durationSec: Math.max(60, Math.round(editForm.durationSec || 10800)),
    },
  })
  editingTestId.value = null
  await fetchOverview()
}

async function deleteTest(id: string) {
  await $fetch(`/api/admin/tests/${id}`, { method: 'DELETE' })
  await fetchOverview()
}

async function toggleUserPaid(u: AdminUserItem) {
  await $fetch('/api/admin/users', {
    method: 'PATCH',
    body: { email: u.email, isPaid: !u.isPaid },
  })
  await fetchOverview()
}

async function toggleUserLeaderboard(u: AdminUserItem) {
  await $fetch('/api/admin/users', {
    method: 'PATCH',
    body: { email: u.email, leaderboardOptIn: !u.leaderboardOptIn },
  })
  await fetchOverview()
}

async function clearUserUtr(email: string) {
  await $fetch('/api/admin/users', {
    method: 'PATCH',
    body: { email, submittedUtr: null },
  })
  await fetchOverview()
}

async function deleteAttempt(id: string) {
  await $fetch(`/api/admin/attempts/${id}`, { method: 'DELETE' })
  await fetchOverview()
}

onMounted(async () => {
  if (!session.value?.adminUnlocked) {
    await navigateTo('/dashboard')
    return
  }
  await fetchOverview()
})
</script>
