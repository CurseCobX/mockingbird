<template>
  <div class="flex flex-col grow min-h-0 overflow-y-auto px-4 py-8 max-w-5xl mx-auto w-full gap-6">
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
      <div>
        <h1 class="text-2xl font-bold text-emerald-400">Admin Test Uploader</h1>
        <p class="text-sm text-slate-400">
          Upload a pdf2cbt Test <code>.zip</code> + <code>pdf2cbt_answer_key.json</code>. Answers are stripped from client metadata and stored securely server-side.
        </p>
      </div>
      <NuxtLink to="/dashboard">
        <BaseButton variant="outline" label="Back to Dashboard" icon-name="mdi:arrow-left" />
      </NuxtLink>
    </div>

    <UiCard>
      <UiCardHeader>
        <UiCardTitle>Publish New Mock Test</UiCardTitle>
      </UiCardHeader>
      <UiCardContent>
        <form class="space-y-4" @submit.prevent="uploadTest">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <UiLabel for="test_title" class="mb-1.5 block">Test Title (optional override)</UiLabel>
              <UiInput
                id="test_title"
                v-model="title"
                placeholder="e.g. JEE Main Full Mock #01"
              />
            </div>
            <div>
              <UiLabel for="test_duration" class="mb-1.5 block">Duration in Seconds (optional override)</UiLabel>
              <UiInput
                id="test_duration"
                v-model="durationSec"
                type="number"
                placeholder="10800 (3 hours)"
              />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div class="rounded-xl border border-white/10 p-4 bg-white/5">
              <UiLabel for="zip_file" class="mb-1.5 block font-semibold">1. pdf2cbt Test ZIP (.zip)</UiLabel>
              <p class="text-xs text-slate-400 mb-2">
                Contains <code>data.json</code> and PNGs named <code>{Section}__--__{secQueId}__--__{part}.png</code>.
              </p>
              <input
                id="zip_file"
                type="file"
                accept=".zip,application/zip"
                class="block w-full text-sm text-slate-200 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-emerald-500/20 file:text-emerald-300"
                @change="onZipSelected"
              >
            </div>

            <div class="rounded-xl border border-white/10 p-4 bg-white/5">
              <UiLabel for="key_file" class="mb-1.5 block font-semibold">2. Answer Key JSON (pdf2cbt_answer_key.json)</UiLabel>
              <p class="text-xs text-slate-400 mb-2">
                Contains <code>testConfig</code>, <code>testData</code> / <code>pdfCropperData</code>, and <code>testAnswerKey</code>.
              </p>
              <input
                id="key_file"
                type="file"
                accept=".json,application/json"
                class="block w-full text-sm text-slate-200 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-cyan-500/20 file:text-cyan-300"
                @change="onKeySelected"
              >
            </div>
          </div>

          <p v-if="uploadError" class="text-sm text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-lg px-3 py-2">
            {{ uploadError }}
          </p>
          <p v-if="uploadSuccess" class="text-sm text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded-lg px-3 py-2">
            {{ uploadSuccess }}
          </p>

          <BaseButton
            type="submit"
            :disabled="uploading || !zipFile || !answerKeyFile"
            :label="uploading ? 'Unzipping & Uploading Assets...' : 'Upload & Publish Test'"
            icon-name="mdi:cloud-upload"
          />
        </form>
      </UiCardContent>
    </UiCard>

    <UiCard>
      <UiCardHeader>
        <UiCardTitle>Published Tests ({{ tests.length }})</UiCardTitle>
      </UiCardHeader>
      <UiCardContent>
        <div v-if="tests.length === 0" class="text-sm text-slate-400">
          No tests published yet.
        </div>
        <div v-else class="divide-y divide-white/10">
          <div
            v-for="t in tests"
            :key="t.id"
            class="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
          >
            <div>
              <div class="font-semibold text-white">{{ t.title }}</div>
              <div class="text-xs text-slate-400">
                {{ t.questionCount }} questions · {{ Math.round(t.durationSec / 60) }} mins · ID: <span class="font-mono">{{ t.id }}</span>
              </div>
            </div>
            <div class="flex gap-2">
              <NuxtLink :to="`/test/${t.id}`">
                <BaseButton size="sm" variant="outline" label="Open CBT" icon-name="mdi:play" />
              </NuxtLink>
              <BaseButton
                size="sm"
                variant="destructive"
                label="Delete"
                icon-name="mdi:trash-can-outline"
                @click="deleteTest(t.id)"
              />
            </div>
          </div>
        </div>
      </UiCardContent>
    </UiCard>
  </div>
</template>

<script setup lang="ts">
interface AdminTestItem {
  id: string
  title: string
  durationSec: number
  questionCount: number
  createdAt: string
}

const title = ref('')
const durationSec = ref('')
const zipFile = ref<File | null>(null)
const answerKeyFile = ref<File | null>(null)
const uploading = ref(false)
const uploadError = ref('')
const uploadSuccess = ref('')
const tests = ref<AdminTestItem[]>([])

function onZipSelected(e: Event) {
  const input = e.target as HTMLInputElement
  zipFile.value = input.files?.[0] || null
}

function onKeySelected(e: Event) {
  const input = e.target as HTMLInputElement
  answerKeyFile.value = input.files?.[0] || null
}

async function fetchTests() {
  tests.value = await $fetch<AdminTestItem[]>('/api/admin/tests')
}

async function uploadTest() {
  if (!zipFile.value || !answerKeyFile.value) return
  uploadError.value = ''
  uploadSuccess.value = ''
  uploading.value = true

  try {
    const form = new FormData()
    form.append('zipFile', zipFile.value)
    form.append('answerKeyFile', answerKeyFile.value)
    if (title.value.trim()) form.append('title', title.value.trim())
    if (durationSec.value.trim()) form.append('durationSec', durationSec.value.trim())

    const res = await $fetch<{
      id: string
      title: string
      totalQuestions: number
      uploadedPngCount: number
    }>('/api/admin/upload-test', {
      method: 'POST',
      body: form,
    })

    uploadSuccess.value = `Published "${res.title}" (${res.totalQuestions} questions, ${res.uploadedPngCount} PNGs stored privately).`
    title.value = ''
    durationSec.value = ''
    await fetchTests()
  }
  catch (err: unknown) {
    const fetchErr = err as { data?: { statusMessage?: string, message?: string }, statusMessage?: string }
    uploadError.value = fetchErr?.data?.statusMessage || fetchErr?.data?.message || fetchErr?.statusMessage || 'Upload failed.'
  }
  finally {
    uploading.value = false
  }
}

async function deleteTest(id: string) {
  await $fetch(`/api/admin/tests/${id}`, { method: 'DELETE' })
  await fetchTests()
}

onMounted(fetchTests)
</script>
