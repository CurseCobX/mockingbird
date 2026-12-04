<template>
  <section class="space-y-6">
    <!-- Hero Screenshot Preview -->
    <div class="liquid-glass rounded-[2rem] p-5 sm:p-7 space-y-5 border border-white/15">
      <div class="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div class="space-y-1.5">
          <div class="inline-flex items-center gap-2 rounded-full bg-emerald-500/15 border border-emerald-400/30 px-3 py-1 text-xs font-semibold text-emerald-200">
            <Icon name="mdi:monitor-screenshot" size="0.95rem" />
            <span>Inside Mockingbird CBT &amp; Analytics</span>
          </div>
          <h2 class="text-xl sm:text-2xl font-bold tracking-tight text-white">
            Authentic NTA Test Interface Meets Deep Post-Test Telemetry
          </h2>
          <p class="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
            Built specifically for JEE Main &amp; Advanced aspirants — zero lag when jumping between questions, automatic 15-second crash-safe saving, and every analytical breakdown you need after submitting.
          </p>
        </div>

        <div class="flex flex-wrap gap-2 shrink-0">
          <span class="liquid-pill px-3 py-1 text-[11px] font-semibold text-cyan-200 border border-cyan-400/30 bg-cyan-500/10">
            0ms RAM Question Preloader
          </span>
          <span class="liquid-pill px-3 py-1 text-[11px] font-semibold text-emerald-200 border border-emerald-400/30 bg-emerald-500/10">
            First 50 Users · <span class="line-through text-slate-400 mr-1">₹250</span>₹99 Pass
          </span>
        </div>
      </div>

      <!-- Framed Screenshot Window -->
      <div class="rounded-2xl overflow-hidden border border-white/20 bg-slate-900/90 shadow-2xl">
        <div class="flex items-center justify-between gap-3 px-4 py-2.5 bg-white/[0.06] border-b border-white/10">
          <div class="flex items-center gap-1.5">
            <span class="size-2.5 rounded-full bg-rose-400/85" />
            <span class="size-2.5 rounded-full bg-amber-400/85" />
            <span class="size-2.5 rounded-full bg-emerald-400/85" />
            <span class="ml-2 text-[11px] font-mono text-slate-300 truncate">
              mockingbird / Live CBT Test Interface
            </span>
          </div>
          <div class="hidden sm:flex items-center gap-2 text-[11px] text-slate-300">
            <span class="px-2 py-0.5 rounded-full bg-white/10">NTA</span>
            <span class="px-2 py-0.5 rounded-full bg-white/10">Apple Glass</span>
            <span class="px-2 py-0.5 rounded-full bg-white/10">Pride Theme</span>
          </div>
        </div>

        <div class="bg-white">
          <img
            src="/promo-cbt-preview.jpg"
            alt="Mockingbird JEE CBT Runner interface showing Mathematics question, marking scheme, live timer, and 5-state NTA question palette"
            class="w-full h-auto block object-contain max-h-[540px] mx-auto"
            loading="eager"
          >
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 px-4 py-3 bg-slate-950/90 border-t border-white/10 text-[11px] text-slate-300">
          <div class="flex items-center gap-1.5">
            <Icon name="mdi:lightning-bolt" size="0.95rem" class="text-amber-300 shrink-0" />
            <span>Instant 0ms Q-switching</span>
          </div>
          <div class="flex items-center gap-1.5">
            <Icon name="mdi:grid" size="0.95rem" class="text-emerald-300 shrink-0" />
            <span>5-State NTA Palette</span>
          </div>
          <div class="flex items-center gap-1.5">
            <Icon name="mdi:calculator-variant-outline" size="0.95rem" class="text-cyan-300 shrink-0" />
            <span>MCQ / MSQ / NAT / MSM</span>
          </div>
          <div class="flex items-center gap-1.5">
            <Icon name="mdi:shield-check-outline" size="0.95rem" class="text-violet-300 shrink-0" />
            <span>Server-Verified Grading</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Complete Feature Matrix -->
    <div class="liquid-glass rounded-[2rem] p-5 sm:p-7 space-y-5 border border-white/15">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 class="text-lg sm:text-xl font-bold text-white">
            Everything Unlocked With Your One-Time Pass
          </h3>
          <p class="text-xs text-slate-300 mt-0.5">
            All mocks, analytics modules, cross-device Mistake Notebook, and future test uploads included — no monthly subscriptions.
          </p>
        </div>
        <span class="liquid-pill px-3 py-1 text-xs font-semibold text-emerald-300 border border-emerald-400/30 bg-emerald-500/10 self-start sm:self-auto">
          18+ Analytical Tools
        </span>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <article
          v-for="item in FEATURE_CARDS"
          :key="item.title"
          class="liquid-subcard rounded-2xl p-4 sm:p-5 border border-white/15 space-y-2.5 flex flex-col justify-between"
        >
          <div class="space-y-2">
            <div class="flex items-center gap-2.5">
              <div
                class="size-9 rounded-xl flex items-center justify-center shrink-0 border border-white/15"
                :class="item.iconBg"
              >
                <Icon :name="item.icon" size="1.2rem" :class="item.iconColor" />
              </div>
              <h4 class="text-sm font-bold text-white leading-snug">
                {{ item.title }}
              </h4>
            </div>
            <p class="text-xs text-slate-300 leading-relaxed">
              {{ item.description }}
            </p>
          </div>

          <ul class="pt-2 border-t border-white/10 space-y-1 text-[11px] text-slate-300">
            <li
              v-for="point in item.bullets"
              :key="point"
              class="flex items-start gap-1.5"
            >
              <Icon name="mdi:check-circle-outline" size="0.85rem" class="text-emerald-400 shrink-0 mt-0.5" />
              <span>{{ point }}</span>
            </li>
          </ul>
        </article>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
const FEATURE_CARDS = [
  {
    title: 'Zero-Lag Exam Runner',
    icon: 'mdi:speedometer',
    iconBg: 'bg-cyan-500/15',
    iconColor: 'text-cyan-300',
    description: 'Real NTA CBT layout plus Apple Glass and Pride themes with smooth 8-worker RAM preloading so next/previous questions open instantaneously.',
    bullets: [
      'Auto-saves attempt draft every 15s',
      'Custom zoom, layout & timer offset',
      'Instant Question Paper modal overview',
    ],
  },
  {
    title: 'NTA Percentile & AIR Predictor',
    icon: 'mdi:trophy-outline',
    iconBg: 'bg-amber-500/15',
    iconColor: 'text-amber-300',
    description: 'Post-submission calibrated 300-mark JEE Main percentile estimate, expected AIR band, and live peer rank across every mock attempt.',
    bullets: [
      'Subject-wise PCM Rank & Percentile',
      'Peer score histogram & topper gap',
      '1-click Export Liquid Glass PNG Scorecard',
    ],
  },
  {
    title: 'Score Potential & What-If Simulator',
    icon: 'mdi:tune-variant',
    iconBg: 'bg-emerald-500/15',
    iconColor: 'text-emerald-300',
    description: 'Measure how much negative marking cost you with -25% to -100% error reduction curves and live interactive error toggles.',
    bullets: [
      'Drop specific silly mistakes live',
      'Preview simulated score & new peer rank',
      'Separate Fix-to-Correct vs Skip-Negatives view',
    ],
  },
  {
    title: '4-Bucket & Difficulty Matrix',
    icon: 'mdi:chart-scatter-plot',
    iconBg: 'bg-violet-500/15',
    iconColor: 'text-violet-300',
    description: 'Categorizes every question into Perfect, Overtime, Wasted, or Confused using customizable per-subject ideal-time sliders.',
    bullets: [
      'Section A vs Section B accuracy split',
      'Peer-calibrated Easy / Medium / Hard matrix',
      'Highlights Missed Easy & Trapped Hard Qs',
    ],
  },
  {
    title: 'Time, Stamina & Question Journey',
    icon: 'mdi:map-marker-path',
    iconBg: 'bg-rose-500/15',
    iconColor: 'text-rose-300',
    description: '30-minute phase breakdown, cumulative pacing curve, fatigue alert, subject-order strategy insights, and switch history.',
    bullets: [
      'Flags "Right -> Wrong" answer flips',
      'Visit count & exact time-per-visit logs',
      'Painful Questions & peer time delta comparison',
    ],
  },
  {
    title: 'Google Lens & Mistake Notebook',
    icon: 'mdi:image-search-outline',
    iconBg: 'bg-sky-500/15',
    iconColor: 'text-sky-300',
    description: 'Copy any question’s merged PNG in one click for instant Google Lens lookup, tag mistakes, and launch a targeted retest anytime.',
    bullets: [
      'Tags: Conceptual, Silly/Calc, Misread, Guess',
      '1-click Targeted Error & Weak Qs Retest',
      'Cloud-synced via Google across all devices',
    ],
  },
] as const
</script>
