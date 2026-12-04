<template>
  <Teleport to="body">
    <div
      v-if="modalOpen"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md px-4"
      @click.self="closeModal"
    >
      <div class="lg-card w-full max-w-sm p-6 space-y-4">
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-2 text-sm font-bold lg-text-primary">
            <Icon name="mdi:shield-key-outline" size="1.2rem" class="text-emerald-400" />
            <span>Console Verification</span>
          </div>
          <button
            type="button"
            class="rounded-full p-1 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
            @click="closeModal"
          >
            <Icon name="mdi:close" size="1.1rem" />
          </button>
        </div>

        <form class="space-y-3" @submit.prevent="submitPasscode">
          <input
            v-model="passcode"
            type="password"
            autocomplete="off"
            autofocus
            placeholder="Enter console password"
            class="w-full rounded-xl border border-white/20 bg-slate-900/75 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-400/60"
          >

          <p v-if="errorMsg" class="text-xs text-rose-400">
            {{ errorMsg }}
          </p>

          <div class="flex justify-end gap-2">
            <button
              type="button"
              class="lg-pill px-4 py-2 text-xs font-semibold lg-text-secondary hover:bg-white/10 cursor-pointer"
              @click="closeModal"
            >
              Cancel
            </button>
            <button
              type="submit"
              :disabled="verifying || !passcode"
              class="rounded-full px-5 py-2 text-xs font-bold bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 shadow-md hover:brightness-105 disabled:opacity-50 cursor-pointer"
            >
              {{ verifying ? 'Checking...' : 'Open Console' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
const { modalOpen } = useHiddenAdminGate()
const { refreshSession } = useMockingbirdSession()

const passcode = ref('')
const verifying = ref(false)
const errorMsg = ref('')

function closeModal() {
  modalOpen.value = false
  passcode.value = ''
  errorMsg.value = ''
}

async function submitPasscode() {
  if (!passcode.value) return
  verifying.value = true
  errorMsg.value = ''

  try {
    await $fetch('/api/admin/unlock-console', {
      method: 'POST',
      body: { passcode: passcode.value },
    })
    await refreshSession()
    closeModal()
    await navigateTo('/admin')
  }
  catch (err: unknown) {
    const fetchErr = err as { data?: { statusMessage?: string, message?: string }, statusMessage?: string }
    errorMsg.value = fetchErr?.data?.statusMessage || fetchErr?.data?.message || 'Incorrect password.'
  }
  finally {
    verifying.value = false
  }
}
</script>
