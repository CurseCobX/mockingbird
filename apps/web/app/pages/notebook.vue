<template>
  <div class="flex flex-col grow min-h-0 overflow-y-auto px-3 sm:px-6 pb-10 pt-2">
    <div class="mx-auto w-full max-w-6xl space-y-6">
      <!-- Liquid Glass Header & Search/Filter Toolbar -->
      <section class="lg-card p-5 sm:p-6 space-y-4">
        <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div class="inline-flex items-center gap-2 lg-pill px-3 py-1 text-xs font-semibold lg-text-secondary">
              <Icon name="material-symbols:book-2-rounded" size="0.95rem" class="text-amber-400" />
              <span>Revision Notebook &amp; Mistake Bank</span>
            </div>
            <h1 class="mt-2 text-2xl font-bold lg-text-primary">
              Saved Mistakes &amp; Concepts ({{ filteredBookmarks.length }})
            </h1>
          </div>

          <button
            type="button"
            :disabled="filteredBookmarks.length === 0"
            class="lg-pill px-5 py-2.5 text-xs sm:text-sm font-bold bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 shadow-lg hover:brightness-105 disabled:opacity-40 flex items-center gap-2 cursor-pointer"
            @click="launchRetestFiltered()"
          >
            <Icon name="mdi:target" size="1.15rem" />
            <span>Retest Filtered Questions ({{ filteredBookmarks.length }})</span>
          </button>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div class="lg-subcard px-3.5 py-2 flex items-center gap-2">
            <Icon name="mdi:magnify" size="1.1rem" class="lg-text-muted" />
            <input
              v-model.trim="searchQuery"
              type="text"
              placeholder="Search notes, sections, tests, tags..."
              class="w-full bg-transparent text-sm lg-text-primary placeholder:text-slate-400 focus:outline-none"
            >
          </div>

          <select
            v-model="selectedTag"
            class="lg-subcard px-3.5 py-2 text-sm lg-text-primary focus:outline-none"
          >
            <option value="" class="bg-slate-900 text-white">All Mistake Tags</option>
            <option v-for="tag in availableTags" :key="tag" :value="tag" class="bg-slate-900 text-white">
              {{ tag }}
            </option>
          </select>

          <select
            v-model="selectedTestId"
            class="lg-subcard px-3.5 py-2 text-sm lg-text-primary focus:outline-none"
          >
            <option value="" class="bg-slate-900 text-white">All Tests</option>
            <option v-for="t in availableTests" :key="t.id" :value="t.id" class="bg-slate-900 text-white">
              {{ t.title }}
            </option>
          </select>
        </div>
      </section>

      <!-- Bookmarks Feed -->
      <div
        v-if="lensNotice"
        class="lg-card border border-cyan-400/35 bg-cyan-500/15 px-4 py-3 text-xs text-cyan-100 flex flex-wrap items-center justify-between gap-2"
      >
        <span>{{ lensNotice }}</span>
        <a
          v-if="lensNeedsManualOpen"
          href="https://lens.google.com/"
          target="_blank"
          rel="noopener noreferrer"
          class="lg-pill px-3 py-1 text-[11px] font-bold bg-cyan-400 text-slate-950"
        >
          Open Google Lens
        </a>
      </div>

      <div v-if="loading" class="lg-card p-8 text-center text-sm lg-text-muted">
        Loading your Revision Notebook...
      </div>
      <div v-else-if="filteredBookmarks.length === 0" class="lg-card p-8 text-center text-sm lg-text-muted">
        No matching bookmarked questions. Bookmark questions from any test analysis to build your Mistake Bank!
      </div>
      <div v-else class="grid grid-cols-1 gap-5">
        <article
          v-for="item in filteredBookmarks"
          :key="item.id"
          class="lg-card p-5 space-y-4"
        >
          <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-white/10 pb-3">
            <div>
              <h2 class="font-bold text-base lg-text-primary">
                {{ item.testTitle }} — {{ item.section }} (Q{{ item.secQueId }})
              </h2>
              <p class="text-xs lg-text-muted">
                Global Q#{{ item.queId }} · Saved {{ new Date(item.createdAt).toLocaleDateString() }}
              </p>
            </div>

            <div class="flex flex-wrap items-center gap-2">
              <select
                v-model="item.mistakeTag"
                class="lg-pill px-3 py-1.5 text-xs font-semibold text-amber-300 bg-amber-500/10 focus:outline-none"
                @change="updateBookmark(item)"
              >
                <option value="" class="bg-slate-900 text-white">Untagged</option>
                <option v-for="tag in MISTAKE_TAGS" :key="tag" :value="tag" class="bg-slate-900 text-white">
                  {{ tag }}
                </option>
              </select>

              <button
                type="button"
                :disabled="copyingLens || !(item.assetKeys && item.assetKeys.length)"
                class="lg-pill px-3 py-1.5 text-xs font-bold text-cyan-200 bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/35 disabled:opacity-45 flex items-center gap-1 cursor-pointer"
                @click="copyQuestionAndOpenLens(item.testId, item.assetKeys || [])"
              >
                <Icon
                  :name="copyingLens ? 'mdi:loading' : 'mdi:image-search-outline'"
                  size="0.9rem"
                  :class="copyingLens ? 'animate-spin' : ''"
                />
                <span>Google Lens</span>
              </button>

              <a
                :href="googleSearchUrl(item)"
                target="_blank"
                rel="noopener noreferrer"
                class="lg-pill px-3 py-1.5 text-xs font-semibold lg-text-secondary hover:bg-white/15 flex items-center gap-1"
              >
                <Icon name="mdi:google" size="0.9rem" />
                <span>Web Search</span>
              </a>

              <button
                type="button"
                class="lg-pill px-3 py-1.5 text-xs font-semibold text-rose-400 hover:bg-rose-500/15 cursor-pointer"
                @click="removeBookmark(item.id)"
              >
                Remove
              </button>
            </div>
          </div>

          <div class="rounded-2xl bg-white p-3.5 space-y-2 overflow-x-auto border border-white/50">
            <img
              v-for="filename in item.assetKeys"
              :key="filename"
              :src="`/api/asset/${item.testId}/${encodeURIComponent(filename)}`"
              alt="Question image"
              class="max-w-full h-auto object-contain"
            >
          </div>

          <div class="flex flex-col sm:flex-row gap-2.5">
            <textarea
              v-model="item.note"
              rows="2"
              placeholder="Write the key concept, trap, or formula to remember..."
              class="flex-1 lg-subcard px-3.5 py-2.5 text-sm lg-text-primary placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-cyan-400"
            />
            <button
              type="button"
              class="lg-pill px-5 py-2.5 text-xs font-bold bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 self-end sm:self-stretch cursor-pointer"
              @click="updateBookmark(item)"
            >
              {{ savedNoticeId === item.id ? 'Saved ✓' : 'Save Note' }}
            </button>
          </div>
        </article>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
interface NotebookBookmark {
  id: string
  testId: string
  testTitle: string
  queId: number
  section: string
  secQueId: number
  assetKeys: string[]
  mistakeTag: string
  note: string
  createdAt: string
}

const MISTAKE_TAGS = [
  'Conceptual',
  'Silly/Calc',
  'Misread',
  'Time Pressure',
  'Wild Guess',
]

const loading = ref(true)
const bookmarks = ref<NotebookBookmark[]>([])
const searchQuery = ref('')
const selectedTag = ref('')
const selectedTestId = ref('')
const savedNoticeId = ref('')
const { copyingLens, lensNotice, lensNeedsManualOpen, copyQuestionAndOpenLens, buildCleanGoogleSearchUrl } = useQuestionLensSearch()

const availableTags = computed(() => {
  const tags = new Set<string>(MISTAKE_TAGS)
  for (const b of bookmarks.value) {
    if (b.mistakeTag) tags.add(b.mistakeTag)
  }
  return [...tags]
})

const availableTests = computed(() => {
  const map = new Map<string, string>()
  for (const b of bookmarks.value) {
    if (!map.has(b.testId)) map.set(b.testId, b.testTitle)
  }
  return [...map.entries()].map(([id, title]) => ({ id, title }))
})

const filteredBookmarks = computed(() => {
  const q = searchQuery.value.toLowerCase()
  return bookmarks.value.filter((b) => {
    if (selectedTag.value && b.mistakeTag !== selectedTag.value) return false
    if (selectedTestId.value && b.testId !== selectedTestId.value) return false
    if (!q) return true
    return (
      b.testTitle.toLowerCase().includes(q)
      || b.section.toLowerCase().includes(q)
      || b.mistakeTag.toLowerCase().includes(q)
      || b.note.toLowerCase().includes(q)
      || `q${b.secQueId}`.includes(q)
    )
  })
})

function googleSearchUrl(item: NotebookBookmark): string {
  return buildCleanGoogleSearchUrl(item.section, item.note)
}

async function fetchBookmarks() {
  loading.value = true
  try {
    bookmarks.value = await $fetch<NotebookBookmark[]>('/api/notebook')
  }
  finally {
    loading.value = false
  }
}

async function updateBookmark(item: NotebookBookmark) {
  await $fetch(`/api/notebook/${item.id}`, {
    method: 'PATCH',
    body: {
      mistakeTag: item.mistakeTag,
      note: item.note,
    },
  })
  savedNoticeId.value = item.id
  setTimeout(() => {
    if (savedNoticeId.value === item.id) savedNoticeId.value = ''
  }, 1500)
}

async function removeBookmark(id: string) {
  await $fetch(`/api/notebook/${id}`, { method: 'DELETE' })
  bookmarks.value = bookmarks.value.filter(b => b.id !== id)
}

function launchRetestFiltered() {
  const refs = filteredBookmarks.value.slice(0, 75).map(b => ({
    testId: b.testId,
    queId: b.queId,
  }))
  if (refs.length === 0) return

  if (import.meta.client) {
    sessionStorage.setItem('mockingbird:retest-refs', JSON.stringify(refs))
  }
  const refsQuery = refs.slice(0, 25).map(r => `${r.testId}:${r.queId}`).join(',')
  navigateTo(`/test/retest?refs=${encodeURIComponent(refsQuery)}`)
}

onMounted(fetchBookmarks)
</script>
