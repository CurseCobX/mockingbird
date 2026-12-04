<template>
  <div class="relative flex flex-col grow min-h-0 overflow-y-auto bg-slate-950 text-white items-center justify-center px-4 py-12">
    <div class="pointer-events-none absolute inset-0 overflow-hidden">
      <div class="absolute -top-28 left-1/4 size-96 rounded-full bg-emerald-500/20 blur-3xl" />
      <div class="absolute bottom-0 right-1/4 size-96 rounded-full bg-cyan-500/15 blur-3xl" />
    </div>

    <div class="relative z-10 max-w-xl w-full rounded-3xl border border-white/15 bg-white/5 backdrop-blur-2xl p-8 sm:p-10 shadow-2xl text-center">
      <div class="mx-auto mb-5 flex size-14 items-center justify-center rounded-2xl bg-emerald-500/20 border border-emerald-400/30">
        <Icon
          name="mdi:bird"
          size="2rem"
          class="text-emerald-300"
        />
      </div>
      <h1 class="text-3xl sm:text-4xl font-bold tracking-tight">
        Mockingbird
      </h1>
      <p class="mt-3 text-slate-300 text-base">
        Private NTA-grade JEE CBT runner with Quizrr-style analytics, mistake notebook, and server-verified scoring.
      </p>

      <div class="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
        <template v-if="session?.hasAccess">
          <NuxtLink to="/dashboard">
            <BaseButton
              size="lg"
              label="Open Dashboard"
              icon-name="material-symbols:dashboard-rounded"
              class="w-full sm:w-auto"
            />
          </NuxtLink>
        </template>
        <template v-else-if="session?.authenticated">
          <NuxtLink to="/unlock">
            <BaseButton
              size="lg"
              label="Complete Access Unlock"
              icon-name="mdi:lock-open-outline"
              class="w-full sm:w-auto"
            />
          </NuxtLink>
        </template>
        <template v-else>
          <a href="/auth/google">
            <BaseButton
              size="lg"
              label="Continue with Google"
              icon-name="mdi:google"
              class="w-full sm:w-auto"
            />
          </a>
          <NuxtLink to="/unlock">
            <BaseButton
              size="lg"
              variant="outline"
              label="Unlock Access"
              icon-name="mdi:qrcode-scan"
              class="w-full sm:w-auto"
            />
          </NuxtLink>
        </template>
      </div>

      <div class="mt-8 pt-5 border-t border-white/10 text-xs text-slate-400 space-y-1">
        <p>
          Built &amp; curated by <span class="text-slate-200 font-semibold">Lumination Spectre</span> (fellow JEE aspirant) ·
          CBT core based on <span class="text-slate-300">pdf2cbt</span>
        </p>
        <p>
          Support &amp; payment help:
          <a
            href="mailto:subbyshoot@gmail.com?subject=Mockingbird%20Support"
            class="text-emerald-300 hover:text-emerald-200 underline decoration-emerald-400/40 font-mono"
          >subbyshoot@gmail.com</a>
        </p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const { session } = useMockingbirdSession()

onMounted(() => {
  if (session.value?.hasAccess) {
    navigateTo('/dashboard')
  }
})
</script>
