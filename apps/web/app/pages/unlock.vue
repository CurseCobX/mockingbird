<template>
  <div class="relative flex flex-col grow min-h-0 overflow-y-auto bg-[#070b14] text-white px-4 py-8 sm:py-12">
    <!-- iOS 26 Liquid Glass Ambient Mesh -->
    <div class="pointer-events-none fixed inset-0 overflow-hidden">
      <div class="absolute -top-32 -left-20 size-[34rem] rounded-full bg-cyan-500/20 blur-[110px]" />
      <div class="absolute top-1/3 -right-24 size-[32rem] rounded-full bg-emerald-500/20 blur-[110px]" />
      <div class="absolute -bottom-32 left-1/3 size-[28rem] rounded-full bg-indigo-500/20 blur-[110px]" />
    </div>

    <div class="relative z-10 mx-auto w-full max-w-5xl space-y-8">
      <div class="liquid-glass rounded-[2rem] p-6 sm:p-10">
        <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-white/15">
          <div>
            <div class="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/20 px-3 py-1 text-xs font-medium text-cyan-200">
              <Icon name="mdi:shield-lock-outline" size="0.95rem" />
              <span>Private Access Paywall</span>
            </div>
            <h1 class="mt-3 text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Unlock Mockingbird JEE CBT
            </h1>
            <p class="mt-1 text-sm text-slate-300">
              Full access to all curated mock tests, deep attempt &amp; percentile analytics, Google Lens solutions, and Mistake Notebook.
            </p>
          </div>
          <div class="liquid-pill px-5 py-3 text-right shrink-0 space-y-0.5">
            <div class="inline-flex items-center gap-1 rounded-full bg-amber-400/15 border border-amber-300/35 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-200">
              First 50 Users · Early Bird
            </div>
            <div class="flex items-baseline justify-end gap-2">
              <span class="text-sm font-semibold text-slate-400 line-through">₹250</span>
              <span class="text-2xl font-extrabold text-emerald-300">₹{{ unlockPrice }}</span>
            </div>
            <div class="text-[11px] uppercase tracking-wider text-slate-300">One-Time Lifetime Pass</div>
          </div>
        </div>

        <!-- Step 1: Google Identity -->
        <div class="mt-6">
          <div
            v-if="oauthErrorMessage"
            class="mb-5 rounded-2xl border border-rose-400/35 bg-rose-500/15 px-4 py-3 text-xs text-rose-100 flex items-start gap-2.5"
          >
            <Icon name="mdi:alert-circle-outline" size="1.15rem" class="shrink-0 mt-0.5 text-rose-300" />
            <div>
              <div class="font-semibold text-rose-200">Sign-In Incomplete</div>
              <p class="mt-0.5 leading-relaxed text-rose-100/90">{{ oauthErrorMessage }}</p>
            </div>
          </div>

          <div
            v-if="!session?.authenticated"
            class="liquid-subcard rounded-2xl p-6 text-center"
          >
            <Icon name="mdi:google" size="2.4rem" class="mx-auto text-cyan-300 mb-3" />
            <h2 class="text-lg font-semibold">Sign in with Google to continue</h2>
            <p class="mt-1 text-sm text-slate-300">
              Your Gmail is linked to your unlock status and test analytics.
            </p>
            <a
              href="/auth/google"
              class="mt-5 inline-flex items-center gap-2.5 rounded-full bg-white text-slate-950 font-semibold px-6 py-3 text-sm shadow-lg hover:bg-slate-100 transition"
            >
              <Icon name="mdi:google" size="1.2rem" />
              <span>Sign in with Google</span>
            </a>
          </div>

          <div
            v-else
            class="grid grid-cols-1 md:grid-cols-2 gap-6 items-start"
          >
            <!-- Left: Logged-in Gmail + FamPay QR -->
            <div class="liquid-subcard rounded-2xl p-5 flex flex-col items-center text-center">
              <div
                class="w-full flex items-center gap-3 rounded-xl bg-white/8 border border-white/15 px-3.5 py-2.5 mb-5 text-left select-none"
                @pointerdown="startHold"
                @pointerup="cancelHold"
                @pointerleave="cancelHold"
                @pointercancel="cancelHold"
                @contextmenu.prevent
              >
                <img
                  v-if="session.user?.avatarUrl"
                  :src="session.user.avatarUrl"
                  alt="Google Avatar"
                  class="size-9 rounded-full object-cover border border-white/25 pointer-events-none"
                >
                <div
                  v-else
                  class="size-9 rounded-full bg-emerald-500/25 flex items-center justify-center font-bold text-emerald-200"
                >
                  {{ session.user?.email?.[0]?.toUpperCase() || 'U' }}
                </div>
                <div class="min-w-0 flex-1">
                  <div class="text-xs text-slate-300">Signed in Gmail</div>
                  <div class="text-sm font-semibold text-white truncate">
                    {{ session.user?.email }}
                  </div>
                </div>
                <span class="rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 px-2 py-0.5 text-[11px] font-medium">
                  Verified
                </span>
              </div>

              <div class="rounded-2xl bg-white p-3 shadow-xl border border-white/40">
                <img
                  src="/fampay-qr.png"
                  alt="FamPay UPI QR Code"
                  class="size-52 object-contain rounded-xl"
                >
              </div>

              <p class="mt-4 text-sm font-medium text-slate-200">
                Scan with FamPay / GPay / PhonePe / Paytm
              </p>
              <p class="mt-1 text-xs text-slate-300">
                Pay <span class="text-emerald-300 font-semibold">₹{{ unlockPrice }}</span>
                <span class="text-slate-400 line-through ml-1">₹250</span>
                <span class="ml-1">(early-bird minimum ₹{{ unlockPrice }})</span>
              </p>

              <div
                v-if="hasValidUpiHandle"
                class="mt-2.5 flex flex-wrap items-center justify-center gap-2"
              >
                <button
                  type="button"
                  class="inline-flex items-center gap-1.5 rounded-full bg-white/10 hover:bg-white/15 border border-white/20 px-3 py-1 text-xs font-mono text-cyan-200 transition cursor-pointer"
                  @click="copyUpiId"
                >
                  <span>{{ fampayUpiId }}</span>
                  <Icon
                    :name="copiedUpiId ? 'mdi:check' : 'mdi:content-copy'"
                    size="0.85rem"
                    :class="copiedUpiId ? 'text-emerald-300' : 'text-slate-300'"
                  />
                  <span v-if="copiedUpiId" class="text-[10px] font-sans font-semibold text-emerald-300">Copied</span>
                </button>

                <a
                  :href="upiPayDeepLink"
                  class="sm:hidden inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/35 px-3 py-1 text-xs font-semibold text-emerald-200 transition"
                >
                  <Icon name="mdi:cellphone-arrow-down" size="0.9rem" />
                  <span>Open UPI App</span>
                </a>
              </div>
              <p
                v-else-if="fampayUpiId"
                class="mt-2 text-xs font-medium text-cyan-200"
              >
                {{ fampayUpiId }}
              </p>

              <p class="mt-2 text-[11px] text-amber-200/90">
                First 50 aspirants offer · Payments below ₹{{ unlockPrice }} cannot pass the paygate.
              </p>
            </div>

            <!-- Right: 12-Digit UTR Submission -->
            <div class="liquid-subcard rounded-2xl p-6">
              <h2 class="text-lg font-semibold text-white">Submit 12-Digit UPI UTR</h2>
              <p class="mt-1 text-xs text-slate-300 leading-relaxed">
                After completing your UPI payment, enter the 12-digit UTR / Ref No. below. Each UTR can only be used once.
              </p>

              <div
                v-if="submittedUtr"
                class="mt-4 rounded-xl border border-cyan-400/35 bg-cyan-500/10 p-4"
              >
                <div class="flex items-center gap-2 text-cyan-200 font-semibold text-sm">
                  <Icon name="mdi:clock-check-outline" size="1.2rem" />
                  <span>UTR Submitted — Awaiting Confirmation</span>
                </div>
                <p class="mt-1.5 text-xs text-slate-200">
                  Recorded UTR: <span class="font-mono font-bold text-white">{{ submittedUtr }}</span>. Automated verification runs every <span class="font-semibold text-cyan-200">5 minutes</span>.
                </p>
                <div class="mt-3 flex gap-2">
                  <BaseButton
                    size="sm"
                    label="Check Verification Status"
                    icon-name="mdi:refresh"
                    :disabled="checkingStatus"
                    @click="checkStatus()"
                  />
                </div>
              </div>

              <form
                class="mt-5 space-y-4"
                @submit.prevent="submitUtr"
              >
                <div>
                  <label
                    for="utr_input"
                    class="block text-xs font-medium uppercase tracking-wider text-slate-300 mb-1.5"
                  >
                    12-Digit UPI UTR Number
                  </label>
                  <input
                    id="utr_input"
                    v-model.trim="utrInput"
                    type="text"
                    inputmode="numeric"
                    maxlength="12"
                    placeholder="e.g. 412345678901"
                    class="w-full rounded-xl bg-white/10 border border-white/20 px-4 py-3 text-base font-mono tracking-widest text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/60"
                  >
                </div>

                <p
                  v-if="errorMessage"
                  class="rounded-xl bg-rose-500/15 border border-rose-400/30 px-3.5 py-2.5 text-xs text-rose-200"
                >
                  {{ errorMessage }}
                </p>

                <p
                  v-if="successMessage"
                  class="rounded-xl bg-emerald-500/15 border border-emerald-400/30 px-3.5 py-2.5 text-xs text-emerald-200"
                >
                  {{ successMessage }}
                </p>

                <button
                  type="submit"
                  :disabled="submitting || !isValidUtr"
                  class="w-full rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 font-bold py-3 px-5 text-sm shadow-lg transition hover:brightness-105 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {{ submitting ? 'Submitting UTR...' : (submittedUtr ? 'Update Submitted UTR' : 'Verify & Submit UTR') }}
                </button>
              </form>
            </div>
          </div>
        </div>

        <!-- Stuck Payment Support & Credits -->
        <div class="mt-6 liquid-subcard rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-white/15">
          <div class="space-y-1 text-left">
            <div class="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-200">
              <Icon name="mdi:lifebuoy" size="1rem" />
              <span>Need Help / Stuck After Paying?</span>
            </div>
            <p class="text-xs text-slate-300 leading-relaxed">
              Built &amp; curated by <span class="font-semibold text-white">Lumination Spectre</span> (fellow JEE aspirant). Automated payment checks run every <span class="font-semibold text-cyan-200">5 minutes</span> — if your access hasn’t unlocked within 5 minutes of paying ₹{{ unlockPrice }}+, email your Gmail &amp; payment screenshot + 12-digit UTR to
              <a
                href="mailto:subbyshoot@gmail.com?subject=Mockingbird%20Payment%20Support"
                class="font-mono font-semibold text-emerald-300 underline decoration-emerald-400/50 hover:text-emerald-200"
              >subbyshoot@gmail.com</a>.
            </p>
          </div>
          <a
            href="mailto:subbyshoot@gmail.com?subject=Mockingbird%20Payment%20Support"
            class="shrink-0 inline-flex items-center justify-center gap-2 rounded-full bg-white/10 hover:bg-white/15 border border-white/20 px-4 py-2 text-xs font-semibold text-white transition"
          >
            <Icon name="mdi:email-outline" size="1rem" />
            <span>Contact Support</span>
          </a>
        </div>
      </div>

      <PromoFeatureShowcase />
    </div>
  </div>
</template>

<script setup lang="ts">
const runtimeConfig = useRuntimeConfig()
const route = useRoute()
const { session, refreshSession } = useMockingbirdSession()
const { startHold, cancelHold } = useHiddenAdminGate()

const oauthErrorMessage = computed(() => {
  const err = typeof route.query.error === 'string' ? route.query.error : ''
  if (err === 'oauth_failed') {
    return 'Google Sign-In could not complete. Ensure Google OAuth Client ID/Secret, Session Secret, and Supabase keys are configured in Vercel.'
  }
  if (err === 'missing_email') {
    return 'Google did not return an email address for your account.'
  }
  if (err === 'db_error') {
    return 'Signed in with Google, but failed to reach Supabase database. Check SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, and schema setup.'
  }
  return err ? `Authentication error: ${err}` : ''
})

const unlockPrice = computed(() => Math.max(99, session.value?.minPrice || runtimeConfig.public.unlockPriceInr || 99))
const fampayUpiId = computed(() => (runtimeConfig.public.fampayUpiId || '').trim())
const hasValidUpiHandle = computed(() => /^[^\s@]+@[^\s@]+$/.test(fampayUpiId.value))
const upiPayDeepLink = computed(() => {
  if (!hasValidUpiHandle.value) return '#'
  const pa = encodeURIComponent(fampayUpiId.value)
  const pn = encodeURIComponent(runtimeConfig.public.fampayDisplayName || 'Mockingbird')
  return `upi://pay?pa=${pa}&pn=${pn}&am=${unlockPrice.value}&cu=INR`
})
const copiedUpiId = ref(false)

async function copyUpiId() {
  if (!import.meta.client || !navigator.clipboard) return
  try {
    await navigator.clipboard.writeText(fampayUpiId.value)
    copiedUpiId.value = true
    setTimeout(() => {
      copiedUpiId.value = false
    }, 1800)
  }
  catch {
    // Clipboard access blocked cleanly ignored
  }
}

const utrInput = ref(session.value?.user?.submittedUtr || '')
const submittedUtr = ref(session.value?.user?.submittedUtr || '')
const submitting = ref(false)
const checkingStatus = ref(false)
const errorMessage = ref('')
const successMessage = ref('')

const isValidUtr = computed(() => /^\d{12}$/.test(utrInput.value))

watch(
  () => session.value?.user?.submittedUtr,
  (val) => {
    if (val && !submittedUtr.value) {
      submittedUtr.value = val
      if (!utrInput.value) utrInput.value = val
    }
  },
)

async function submitUtr() {
  errorMessage.value = ''
  successMessage.value = ''
  if (!isValidUtr.value) {
    errorMessage.value = 'Please enter an exact 12-digit numeric UPI UTR.'
    return
  }

  submitting.value = true
  try {
    const res = await $fetch<{ ok: boolean, alreadyUnlocked?: boolean, submittedUtr: string }>('/api/unlock/submit-utr', {
      method: 'POST',
      body: { utr: utrInput.value },
    })

    if (res.alreadyUnlocked) {
      await refreshSession()
      await navigateTo('/dashboard')
      return
    }

    submittedUtr.value = res.submittedUtr
    successMessage.value = 'UTR recorded! Automated verification checks emails every 5 minutes and unlocks access automatically.'
    await refreshSession()
  }
  catch (err: unknown) {
    const fetchErr = err as { data?: { statusMessage?: string, message?: string }, statusMessage?: string }
    errorMessage.value = fetchErr?.data?.statusMessage || fetchErr?.data?.message || fetchErr?.statusMessage || 'Failed to submit UTR.'
  }
  finally {
    submitting.value = false
  }
}

async function checkStatus() {
  checkingStatus.value = true
  try {
    const updated = await refreshSession()
    if (updated?.hasAccess) {
      await navigateTo('/dashboard')
    }
  }
  finally {
    checkingStatus.value = false
  }
}

let pollTimer: ReturnType<typeof setInterval> | null = null
onMounted(() => {
  if (session.value?.hasAccess) {
    navigateTo('/dashboard')
    return
  }
  pollTimer = setInterval(async () => {
    if (submittedUtr.value && session.value?.authenticated && !session.value.hasAccess) {
      const updated = await refreshSession()
      if (updated?.hasAccess) {
        await navigateTo('/dashboard')
      }
    }
  }, 8000)
})

onBeforeUnmount(() => {
  if (pollTimer) clearInterval(pollTimer)
})
</script>

<style scoped>
.liquid-glass {
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.14), rgba(255, 255, 255, 0.05));
  backdrop-filter: blur(28px) saturate(160%);
  -webkit-backdrop-filter: blur(28px) saturate(160%);
  border: 1px solid rgba(255, 255, 255, 0.22);
  box-shadow:
    0 24px 64px rgba(0, 0, 0, 0.55),
    inset 0 1px 0 rgba(255, 255, 255, 0.28);
}

.liquid-subcard {
  background: rgba(15, 23, 42, 0.48);
  backdrop-filter: blur(18px);
  border: 1px solid rgba(255, 255, 255, 0.14);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.12);
}

.liquid-pill {
  background: rgba(255, 255, 255, 0.09);
  backdrop-filter: blur(14px);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 1.25rem;
}
</style>
