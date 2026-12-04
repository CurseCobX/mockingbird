<template>
  <div class="flex flex-col grow min-h-0 overflow-y-auto px-4 py-6 sm:px-8 max-w-6xl mx-auto w-full gap-6">
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
      <div>
        <h1 class="text-2xl font-bold text-white flex items-center gap-2">
          <Icon name="material-symbols:book-2-rounded" class="text-amber-400" size="1.5rem" />
          <span>Mistake Notebook</span>
        </h1>
        <p class="text-sm text-slate-400">
          Review bookmarked questions, mistake tags, and revision notes across all tests.
        </p>
      </div>
      <div class="flex items-center gap-2 flex-wrap">
        <select
          v-model="selectedTag"
          class="rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-sm text-slate-200"
        >
          <option value="">All Mistake Tags</option>
          <option v-for="tag in availableTags" :key="tag" :value="tag">{{ tag }}</option>
        </select>
        <NuxtLink :to="selectedTag ? `/test/retest?tag=${encodeURIComponent(selectedTag)}` : '/test/retest'">
          <BaseButton label="Launch Mini Retest" icon-name="mdi:target" />
        </NuxtLink>
      </div>
    </div>

    <div v-if="loading" class="text-sm text-slate-400">
      Loading mistake notebook...
    </div>
    <div v-else-if="filteredBookmarks.length === 0" class="rounded-2xl border border-white/10 bg-white/5 p-8 text-center text-slate-400">
      No bookmarked questions yet. Open any test analysis and bookmark questions you want to revise!
    </div>
    <div v-else class="grid grid-cols-1 gap-5">
      <div
        v-for="item in filteredBookmarks"
        :key="item.id"
        class="rounded-2xl border border-white/10 bg-white/5 p-5 space-y-4"
      >
        <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-white/10 pb-3">
          <div>
            <div class="font-bold text-white">
              {{ item.testTitle }} — {{ item.section }} (Q{{ item.secQueId }})
            </div>
            <div class="text-xs text-slate-400">
              Global Q#{{ item.queId }} · Added {{ new Date(item.createdAt).toLocaleDateString() }}
            </div>
          </div>
          <div class="flex items-center gap-2">
            <select
              v-model="item.mistakeTag"
              class="rounded-lg border border-white/15 bg-slate-900 px-2.5 py-1 text-xs text-amber-300"
              @change="updateBookmark(item)"
            >
              <option value="">Untagged</option>
              <option value="Conceptual Gap">Conceptual Gap</option>
              <option value="Silly Mistake">Silly Mistake</option>
              <option value="Formula Forgotten">Formula Forgotten</option>
              <option value="Time Trap">Time Trap</option>
              <option value="Calculation Error">Calculation Error</option>
              <option value="Wild Guess">Wild Guess</option>
            </select>
            <BaseButton
              size="sm"
              variant="destructive"
              icon-name="mdi:trash-can-outline"
              label="Remove"
              @click="removeBookmark(item.id)"
            />
          </div>
        </div>

        <div class="rounded-xl bg-white p-3 space-y-2 overflow-x-auto">
          <img
            v-for="filename in item.assetKeys"
            :key="filename"
            :src="`/api/asset/${item.testId}/${encodeURIComponent(filename)}`"
            alt="Question image"
            class="max-w-full h-auto object-contain"
          >
        </div>

        <div>
          <label class="block text-xs text-slate-400 mb-1">Revision Note</label>
          <div class="flex gap-2">
            <textarea
              v-model="item.note"
              rows="2"
              placeholder="Write the key takeaway or trap to avoid next time..."
              class="w-full rounded-xl border border-white/15 bg-slate-900/70 px-3 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-emerald-400"
            />
            <BaseButton
              size="sm"
              label="Save"
              icon-name="mdi:content-save-outline"
              @click="updateBookmark(item)"
            />
          </div>
        </div>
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

const loading = ref(true)
const bookmarks = ref<NotebookBookmark[]>([])
const selectedTag = ref('')

const availableTags = computed(() => {
  const tags = new Set<string>()
  for (const b of bookmarks.value) {
    if (b.mistakeTag) tags.add(b.mistakeTag)
  }
  return [...tags]
})

const filteredBookmarks = computed(() => {
  if (!selectedTag.value) return bookmarks.value
  return bookmarks.value.filter(b => b.mistakeTag === selectedTag.value)
})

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
}

async function removeBookmark(id: string) {
  await $fetch(`/api/notebook/${id}`, { method: 'DELETE' })
  bookmarks.value = bookmarks.value.filter(b => b.id !== id)
}

onMounted(fetchBookmarks)
</script>
