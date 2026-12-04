<template>
  <div class="min-h-dvh">
    <div
      v-if="loadError"
      class="flex flex-col items-center justify-center min-h-dvh bg-slate-950 text-white p-6 gap-4"
    >
      <p class="text-lg font-semibold text-rose-400">{{ loadError }}</p>
      <NuxtLink to="/dashboard">
        <BaseButton label="Back to Dashboard" icon-name="mdi:arrow-left" />
      </NuxtLink>
    </div>

    <div
      v-else-if="isLoading"
      class="flex flex-col items-center justify-center min-h-dvh bg-slate-950 text-white p-6 gap-3"
    >
      <Icon name="mdi:loading" size="2.5rem" class="animate-spin text-emerald-400" />
      <p class="text-base font-medium text-slate-300">Loading test from Mockingbird...</p>
    </div>

    <MockingbirdCbtRunner
      v-else-if="testDataPayload"
      :draft-storage-key="draftStorageKey"
      :test-title="testDataPayload.title"
      :duration-sec="testDataPayload.durationSec"
      :pdf-file-hash="testDataPayload.pdfFileHash"
      :raw-test-data="testDataPayload.metadataJson.testData"
      :raw-test-config="testDataPayload.metadataJson.testConfig"
      :asset-manifest="testDataPayload.assetManifest"
      :test-id-for-assets="testDataPayload.id"
      :on-submit-attempt="handleSubmitAttempt"
    />
  </div>
</template>

<script lang="ts" setup>
import type { RunnerSubmissionData } from '~/components/MockingbirdCbtRunner.vue'

definePageMeta({
  layout: false,
})

interface ServerTestResponse {
  id: string
  title: string
  durationSec: number
  pdfFileHash: string
  metadataJson: {
    appVersion?: string
    testConfig: TestInterfaceJsonOutput['testConfig']
    testData: CropperOutputData
  }
  assetManifest: Record<string, string[]>
}

const route = useRoute()
const testId = computed(() => String(route.params.testId))
const { session } = useMockingbirdSession()

const isLoading = ref(true)
const loadError = ref('')
const testDataPayload = ref<ServerTestResponse | null>(null)

const draftStorageKey = computed(() => {
  const email = session.value?.user?.email || 'anon'
  return `mockingbird:cbt-draft:${email}:${testId.value}`
})

async function handleSubmitAttempt(payload: RunnerSubmissionData) {
  await $fetch(`/api/tests/${testId.value}/submit`, {
    method: 'POST',
    body: {
      testData: payload.testData,
      testLogs: payload.testLogs,
      testSummary: payload.testSummary,
      startedAt: payload.startedAt,
      finishedAt: payload.finishedAt,
      testConfig: payload.testConfig,
    },
  })
  await navigateTo('/dashboard')
}

onMounted(async () => {
  isLoading.value = true
  loadError.value = ''
  try {
    testDataPayload.value = await $fetch<ServerTestResponse>(`/api/tests/${testId.value}`)
  }
  catch (err: unknown) {
    const fetchErr = err as { data?: { statusMessage?: string, message?: string }, statusMessage?: string }
    loadError.value = fetchErr?.data?.statusMessage || fetchErr?.data?.message || fetchErr?.statusMessage || 'Failed to load test.'
  }
  finally {
    isLoading.value = false
  }
})
</script>
