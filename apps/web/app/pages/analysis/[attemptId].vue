<template>
  <div class="flex flex-col grow min-h-0 overflow-y-auto px-3 sm:px-6 pb-12 pt-2">
    <div v-if="loading" class="m-auto flex flex-col items-center gap-3 py-16">
      <Icon name="mdi:loading" size="2.4rem" class="animate-spin text-emerald-400" />
      <span class="text-sm lg-text-muted">Loading Mockingbird analysis &amp; peer benchmarks...</span>
    </div>

    <div v-else-if="loadError" class="m-auto text-center space-y-4 py-16">
      <p class="text-rose-400 font-semibold">{{ loadError }}</p>
      <NuxtLink to="/dashboard">
        <BaseButton label="Back to Dashboard" icon-name="mdi:arrow-left" />
      </NuxtLink>
    </div>

    <div v-else-if="attempt && testResultJsonData" class="mx-auto w-full max-w-7xl space-y-5">
      <!-- Top Header & Export Glass Scorecard -->
      <section class="lg-card p-5 sm:p-6 space-y-4">
        <div class="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div class="flex flex-wrap items-center gap-2">
              <span class="lg-pill px-3 py-1 text-xs font-bold bg-violet-500/20 text-violet-300 border-violet-400/35">
                Peer Rank #{{ attempt.peerBenchmarks.rank }} / {{ attempt.peerBenchmarks.totalAttempts }}
              </span>
              <span class="lg-pill px-3 py-1 text-xs font-bold bg-cyan-500/20 text-cyan-300 border-cyan-400/35">
                {{ attempt.peerBenchmarks.percentile }}%ile
              </span>
              <span class="text-xs lg-text-muted">
                {{ new Date(attempt.createdAt).toLocaleString() }}
              </span>
            </div>
            <h1 class="mt-2 text-2xl sm:text-3xl font-bold tracking-tight lg-text-primary">
              {{ attempt.testTitle }}
            </h1>
          </div>

          <div class="flex flex-wrap gap-2">
            <button
              type="button"
              :disabled="exportingScorecard"
              class="lg-pill px-4 py-2 text-xs sm:text-sm font-bold bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 shadow-lg hover:brightness-105 flex items-center gap-1.5 cursor-pointer"
              @click="exportGlassScorecard()"
            >
              <Icon name="mdi:camera-outline" size="1.1rem" />
              <span>{{ exportingScorecard ? 'Exporting PNG...' : 'Export Glass Scorecard' }}</span>
            </button>

            <NuxtLink :to="`/test/retest?attemptId=${attempt.id}&filter=wrong`">
              <button
                type="button"
                class="lg-pill px-4 py-2 text-xs sm:text-sm font-semibold text-amber-300 hover:bg-amber-500/15 flex items-center gap-1.5 cursor-pointer"
              >
                <Icon name="mdi:target" size="1.05rem" />
                <span>Retest Wrong Qs</span>
              </button>
            </NuxtLink>

            <NuxtLink to="/dashboard">
              <button
                type="button"
                class="lg-pill px-4 py-2 text-xs sm:text-sm font-semibold lg-text-secondary hover:bg-white/10 cursor-pointer"
              >
                ← Dashboard
              </button>
            </NuxtLink>
          </div>
        </div>

        <!-- Floating Liquid Glass Pill Tabs -->
        <div class="flex flex-wrap gap-1.5 pt-2 border-t border-white/10">
          <button
            v-for="tab in TABS"
            :key="tab.id"
            type="button"
            class="lg-pill px-3.5 py-2 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            :class="activeTab === tab.id
              ? 'lg-pill-active'
              : 'lg-text-secondary hover:bg-white/10 border-transparent'"
            @click="activeTab = tab.id"
          >
            <Icon :name="tab.icon" size="1rem" />
            <span>{{ tab.label }}</span>
          </button>
        </div>
      </section>

      <!-- TAB 1: Overview & Peer Benchmarks (also holds the Export Glass Scorecard surface) -->
      <div v-if="activeTab === 'overview'" class="space-y-5">
        <!-- Exportable Liquid Glass Scorecard Card -->
        <div ref="scorecardExportRef" class="lg-card p-5 sm:p-6 space-y-5">
          <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-white/10 pb-3">
            <div>
              <div class="text-xs font-bold uppercase tracking-wider text-emerald-400">
                Mockingbird Performance Scorecard
              </div>
              <div class="text-lg font-bold lg-text-primary">{{ attempt.testTitle }}</div>
              <div class="text-xs lg-text-muted">
                {{ session?.user?.name || session?.user?.email }} · {{ new Date(attempt.createdAt).toLocaleDateString() }}
              </div>
            </div>
            <div class="text-left sm:text-right">
              <div class="text-3xl font-extrabold text-emerald-400">
                {{ analytics.score }} <span class="text-base font-semibold lg-text-muted">/ {{ analytics.maxMarks }}</span>
              </div>
              <div class="text-xs font-semibold text-cyan-400">
                Rank #{{ attempt.peerBenchmarks.rank }} of {{ attempt.peerBenchmarks.totalAttempts }} · {{ attempt.peerBenchmarks.percentile }}%ile
              </div>
            </div>
          </div>

          <!-- KPI & Peer Comparison Strip -->
          <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div class="lg-subcard p-3.5">
              <div class="text-[11px] uppercase lg-text-muted font-semibold">Accuracy</div>
              <div class="mt-1 text-xl font-extrabold text-cyan-400">{{ analytics.accuracy }}%</div>
            </div>
            <div class="lg-subcard p-3.5">
              <div class="text-[11px] uppercase lg-text-muted font-semibold">Attempt %</div>
              <div class="mt-1 text-xl font-extrabold lg-text-primary">{{ analytics.attemptRate }}%</div>
            </div>
            <div class="lg-subcard p-3.5">
              <div class="text-[11px] uppercase lg-text-muted font-semibold">Target Gap</div>
              <div
                class="mt-1 text-xl font-extrabold"
                :class="analytics.score >= targetScore ? 'text-emerald-400' : 'text-amber-400'"
              >
                {{ analytics.score >= targetScore ? `+${Math.round(analytics.score - targetScore)}` : Math.round(analytics.score - targetScore) }}
              </div>
            </div>
            <div class="lg-subcard p-3.5">
              <div class="text-[11px] uppercase lg-text-muted font-semibold">Avg Peer Score</div>
              <div class="mt-1 text-xl font-extrabold lg-text-primary">{{ attempt.peerBenchmarks.avgPeerScore }}</div>
            </div>
            <div class="lg-subcard p-3.5">
              <div class="text-[11px] uppercase lg-text-muted font-semibold">Top Peer Score</div>
              <div class="mt-1 text-xl font-extrabold text-violet-400">{{ attempt.peerBenchmarks.topPeerScore }}</div>
            </div>
            <div class="lg-subcard p-3.5">
              <div class="text-[11px] uppercase lg-text-muted font-semibold">Time Used</div>
              <div class="mt-1 text-xl font-extrabold lg-text-primary">{{ formatDuration(analytics.totalTimeSec) }}</div>
            </div>
          </div>

          <!-- PCM Subject Breakdown -->
          <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div
              v-for="sub in analytics.subjectBreakdown"
              :key="sub.subject"
              class="lg-subcard p-4 space-y-2"
            >
              <div class="flex items-center justify-between gap-2">
                <span class="font-bold text-base lg-text-primary">{{ sub.subject }}</span>
                <span class="text-sm font-extrabold text-emerald-400">{{ sub.score }} / {{ sub.maxMarks }}</span>
              </div>
              <div class="flex flex-wrap justify-between gap-2 text-xs lg-text-secondary">
                <span>Accuracy: <strong class="text-cyan-400">{{ sub.accuracy }}%</strong></span>
                <span>Attempted: {{ sub.attemptRate }}%</span>
                <span>{{ formatDuration(sub.timeSpentSec) }}</span>
              </div>
              <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] pt-1 border-t border-white/10">
                <span class="text-emerald-300">+{{ marksAnatomy.bySubject[sub.subject]?.positive ?? 0 }} earned</span>
                <span class="text-rose-300">-{{ marksAnatomy.bySubject[sub.subject]?.negative ?? 0 }} penalty</span>
                <span v-if="getSubjectBenchmark(sub.subject)" class="text-violet-300 font-semibold">
                  Rank #{{ getSubjectBenchmark(sub.subject)!.rank }} · {{ getSubjectBenchmark(sub.subject)!.percentile }}%ile
                </span>
              </div>
              <div class="text-xs lg-text-muted">
                ✓ {{ sub.correct }} Correct · ✗ {{ sub.incorrect }} Wrong · ○ {{ sub.unattempted }} Unattempted
              </div>
            </div>
          </div>

          <!-- NTA Predicted Percentile & Marks Anatomy Strip -->
          <div class="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
            <div class="lg-subcard p-4 border border-cyan-400/25">
              <div class="text-[11px] uppercase tracking-wider text-cyan-300 font-semibold">
                Estimated JEE Main %ile (300-Mark Curve)
              </div>
              <div class="mt-1 flex items-baseline gap-2">
                <span class="text-2xl font-extrabold text-cyan-300">{{ ntaPrediction.percentile }}%ile</span>
                <span class="text-xs lg-text-muted">≈ AIR {{ ntaPrediction.estimatedAir.toLocaleString() }}</span>
              </div>
              <div class="mt-1 text-[11px] lg-text-muted">
                Normalized {{ ntaPrediction.normalized300 }} / 300 benchmark
              </div>
            </div>

            <div class="lg-subcard p-4">
              <div class="text-[11px] uppercase tracking-wider lg-text-muted font-semibold">
                Marks Anatomy (Gross vs Negative)
              </div>
              <div class="mt-1 flex items-baseline gap-3">
                <span class="text-lg font-extrabold text-emerald-400">+{{ marksAnatomy.overallPositive }}</span>
                <span class="text-lg font-extrabold text-rose-400">-{{ marksAnatomy.overallNegative }}</span>
                <span class="text-sm font-bold lg-text-primary">= {{ analytics.score }} Net</span>
              </div>
              <div class="mt-1 text-[11px] lg-text-muted">
                Accuracy penalty ratio: {{ marksAnatomy.lossPct }}% of gross marks lost
              </div>
            </div>

            <div class="lg-subcard p-4">
              <div class="text-[11px] uppercase tracking-wider lg-text-muted font-semibold">
                Wasted Time on Errors &amp; Skips
              </div>
              <div class="mt-1 text-2xl font-extrabold text-amber-400">
                {{ formatDuration(analytics.wastedTimeSec) }}
              </div>
              <div class="mt-1 text-[11px] lg-text-muted">
                {{ formatDuration(analytics.incorrectTimeSec) }} wrong · {{ formatDuration(analytics.unattemptedTimeSec) }} left unattempted
              </div>
            </div>
          </div>
        </div>

        <!-- Peer Score Distribution + Attempt History Comparison -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <section class="lg:col-span-7 lg-card p-5 space-y-3">
            <div>
              <h2 class="text-base font-bold lg-text-primary">Cohort Peer Score Distribution</h2>
              <p class="text-xs lg-text-muted">Where your score stands across all {{ attempt.peerBenchmarks.totalAttempts }} cohort attempt(s)</p>
            </div>
            <div class="lg-data-surface p-3 h-64">
              <v-chart
                :option="peerDistributionChartOption"
                :autoresize="{ throttle: 250 }"
                class="w-full h-full"
              />
            </div>
          </section>

          <section class="lg:col-span-5 lg-card p-5 space-y-3">
            <div>
              <h2 class="text-base font-bold lg-text-primary">Your Attempt Progression (This Test)</h2>
              <p class="text-xs lg-text-muted">Compare score, accuracy &amp; time across attempts</p>
            </div>
            <div class="lg-data-surface p-3 max-h-64 overflow-y-auto">
              <div v-if="(attempt.attemptHistory || []).length <= 1" class="text-xs lg-text-muted py-6 text-center">
                First recorded attempt on this test. Reattempt later to track round-over-round growth.
              </div>
              <table v-else class="w-full text-xs text-left">
                <thead class="border-b border-white/10 uppercase lg-text-muted">
                  <tr>
                    <th class="py-2 pr-2">#</th>
                    <th class="py-2 pr-2">Score</th>
                    <th class="py-2 pr-2">Acc</th>
                    <th class="py-2 text-right">Action</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-white/10">
                  <tr
                    v-for="(h, idx) in attempt.attemptHistory"
                    :key="h.id"
                    :class="h.id === attempt.id ? 'bg-emerald-500/10' : ''"
                  >
                    <td class="py-2 pr-2 font-bold lg-text-primary">#{{ idx + 1 }}</td>
                    <td class="py-2 pr-2 font-bold text-emerald-400">{{ h.score }}/{{ h.maxMarks }}</td>
                    <td class="py-2 pr-2 text-cyan-400">{{ h.accuracy }}%</td>
                    <td class="py-2 text-right">
                      <span v-if="h.id === attempt.id" class="text-[11px] font-bold text-emerald-300">Current</span>
                      <NuxtLink v-else :to="`/analysis/${h.id}`" class="text-[11px] font-bold text-cyan-400 hover:underline">
                        Open →
                      </NuxtLink>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        </div>

        <!-- Detailed ScoreCards & Test Journey ECharts Panels -->
        <div class="lg-card p-5 space-y-5">
          <h2 class="text-base font-bold lg-text-primary">Detailed Score Cards &amp; Test Journey Charts</h2>
          <div class="flex flex-row justify-center flex-wrap gap-4">
            <CbtResultsScoreCard
              v-for="(card, idx) in scoreCardsData"
              :key="idx"
              :score-card-data="card"
            />
          </div>
          <div class="lg-data-surface p-4">
            <CbtResultsChartsPanel
              v-if="showChart"
              :chart-data-state="chartDataState"
              :test-result-questions-data="testResultQuestionsData"
              :chart-colors="chartColors"
              :is-light-mode="glassMode === 'light'"
            />
          </div>
        </div>
      </div>

      <!-- TAB 2: Score Potential & Interactive What-If Simulator -->
      <div v-if="activeTab === 'potential'" class="space-y-5">
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <section class="lg:col-span-5 lg-card p-5 space-y-4">
            <div>
              <h2 class="text-base font-bold lg-text-primary">Score Potential (Error Reduction)</h2>
              <p class="text-xs lg-text-muted">Projected score &amp; accuracy if wrong attempts are converted to correct</p>
            </div>

            <div class="space-y-3">
              <div
                v-for="pot in (analytics.scorePotential || [])"
                :key="pot.reductionPercent"
                class="lg-subcard p-3.5 space-y-2"
              >
                <div class="flex items-center justify-between text-xs">
                  <span class="font-bold lg-text-primary">{{ pot.reductionPercent }}% Fewer Errors ({{ pot.questionsFixed }} Qs)</span>
                  <span class="font-extrabold text-emerald-400">
                    {{ pot.potentialScore }} pts (+{{ pot.scoreGain }}) · {{ pot.potentialAccuracy }}% acc
                  </span>
                </div>
                <div class="h-2 w-full rounded-full bg-white/10 overflow-hidden">
                  <div
                    class="h-full rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400"
                    :style="{ width: `${Math.min(100, Math.round((pot.potentialScore / Math.max(1, analytics.maxMarks)) * 100))}%` }"
                  />
                </div>
                <div class="text-[11px] lg-text-muted">
                  Even just skipping those errors saves negative marks → {{ pot.noNegativeScore }} pts
                </div>
              </div>
            </div>
          </section>

          <section class="lg:col-span-7 lg-card p-5 space-y-4">
            <div>
              <h2 class="text-base font-bold lg-text-primary">Score Potential Chart</h2>
              <p class="text-xs lg-text-muted">Visualizing potential gains across error-reduction levels</p>
            </div>
            <div class="lg-data-surface p-3 h-72">
              <v-chart
                :option="scorePotentialChartOption"
                :autoresize="{ throttle: 250 }"
                class="w-full h-full"
              />
            </div>
          </section>
        </div>

        <!-- Interactive What-If Simulator -->
        <section class="lg-card p-5 sm:p-6 space-y-4">
          <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-white/10 pb-4">
            <div>
              <h2 class="text-base font-bold lg-text-primary">Interactive What-If Simulator</h2>
              <p class="text-xs lg-text-muted">
                Toggle specific wrong attempts below to simulate fixing or skipping them and preview live peer rank.
              </p>
            </div>

            <div class="flex flex-wrap items-center gap-2">
              <div class="lg-pill p-1 flex items-center gap-1 bg-white/5 text-xs">
                <button
                  type="button"
                  class="px-3 py-1 rounded-full font-bold cursor-pointer"
                  :class="whatIfMode === 'correct' ? 'lg-pill-active' : 'lg-text-secondary'"
                  @click="whatIfMode = 'correct'"
                >
                  Fix to Correct (+cm)
                </button>
                <button
                  type="button"
                  class="px-3 py-1 rounded-full font-bold cursor-pointer"
                  :class="whatIfMode === 'skip' ? 'lg-pill-active' : 'lg-text-secondary'"
                  @click="whatIfMode = 'skip'"
                >
                  Skip (Avoid -im)
                </button>
              </div>
              <button
                type="button"
                class="lg-pill px-3 py-1.5 text-xs font-semibold text-amber-300 hover:bg-amber-500/15 cursor-pointer"
                @click="selectWhatIfPreset('painful')"
              >
                Painful Only
              </button>
              <button
                type="button"
                class="lg-pill px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/15 cursor-pointer"
                @click="selectWhatIfPreset('flipped')"
              >
                Flipped R→W
              </button>
              <button
                type="button"
                class="lg-pill px-3 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/15 cursor-pointer"
                @click="selectWhatIfPreset('all')"
              >
                Select All
              </button>
              <button
                type="button"
                class="lg-pill px-3 py-1.5 text-xs font-semibold lg-text-secondary hover:bg-white/10 cursor-pointer"
                @click="toggledWhatIfQueIds.clear()"
              >
                Reset
              </button>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div class="lg-subcard p-3.5">
              <div class="text-[11px] uppercase lg-text-muted font-semibold">Simulated Score</div>
              <div class="mt-1 text-2xl font-extrabold text-emerald-400">
                {{ whatIfStats.score }} <span class="text-xs font-normal lg-text-muted">/ {{ analytics.maxMarks }}</span>
              </div>
              <div class="text-xs text-emerald-300">+{{ whatIfStats.deltaScore }} pts gain</div>
            </div>
            <div class="lg-subcard p-3.5">
              <div class="text-[11px] uppercase lg-text-muted font-semibold">Simulated Accuracy</div>
              <div class="mt-1 text-2xl font-extrabold text-cyan-400">{{ whatIfStats.accuracy }}%</div>
              <div class="text-xs lg-text-muted">{{ toggledWhatIfQueIds.size }} errors dropped</div>
            </div>
            <div class="lg-subcard p-3.5">
              <div class="text-[11px] uppercase lg-text-muted font-semibold">Simulated Peer Rank</div>
              <div class="mt-1 text-2xl font-extrabold text-violet-400">
                #{{ whatIfStats.rank }} <span class="text-xs font-normal lg-text-muted">/ {{ attempt.peerBenchmarks.totalAttempts }}</span>
              </div>
            </div>
            <div class="lg-subcard p-3.5">
              <div class="text-[11px] uppercase lg-text-muted font-semibold">Simulated Percentile</div>
              <div class="mt-1 text-2xl font-extrabold lg-text-primary">{{ whatIfStats.percentile }}%ile</div>
            </div>
          </div>

          <div v-if="incorrectQuestionsList.length === 0" class="text-sm lg-text-muted py-4">
            Zero wrong attempts to simulate!
          </div>
          <div v-else class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-80 overflow-y-auto pr-1">
            <label
              v-for="q in incorrectQuestionsList"
              :key="q.queId"
              class="lg-subcard p-3 flex items-center justify-between gap-2 cursor-pointer hover:bg-white/10"
              :class="toggledWhatIfQueIds.has(q.queId) ? 'border-emerald-400/60 bg-emerald-500/10' : ''"
            >
              <div class="flex items-center gap-2.5 min-w-0">
                <input
                  type="checkbox"
                  :checked="toggledWhatIfQueIds.has(q.queId)"
                  class="accent-emerald-400 shrink-0"
                  @change="toggleWhatIfQuestion(q.queId)"
                >
                <div class="min-w-0">
                  <div class="text-xs font-bold lg-text-primary truncate">
                    Q{{ q.queId }} · {{ q.section }}
                  </div>
                  <div class="text-[11px] lg-text-muted">
                    {{ q.subject }} · {{ formatDuration(q.timeSpent) }} · {{ q.result.marks }} marks
                  </div>
                </div>
              </div>
              <span
                v-if="isPainfulQuestion(q.queId)"
                class="shrink-0 rounded-full bg-rose-500/20 text-rose-300 px-2 py-0.5 text-[10px] font-bold"
              >
                Painful
              </span>
            </label>
          </div>
        </section>
      </div>

      <!-- TAB 3: Attempt Analysis (4 Attempt Buckets + Ideal-Time Sliders) -->
      <div v-if="activeTab === 'attempts'" class="space-y-5">
        <section class="lg-card p-5 space-y-4">
          <div>
            <h2 class="text-base font-bold lg-text-primary">Per-Subject Ideal Time Sliders</h2>
            <p class="text-xs lg-text-muted">
              Adjust ideal seconds per question to re-classify Perfect vs Overtime attempts dynamically.
            </p>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div class="lg-subcard p-4 space-y-2">
              <div class="flex justify-between text-xs font-bold">
                <span class="text-emerald-400">Chemistry Ideal Time</span>
                <span class="lg-text-primary">{{ idealTimeSliders.Chemistry }}s</span>
              </div>
              <input v-model.number="idealTimeSliders.Chemistry" type="range" min="30" max="360" step="10" class="w-full accent-emerald-400">
            </div>
            <div class="lg-subcard p-4 space-y-2">
              <div class="flex justify-between text-xs font-bold">
                <span class="text-sky-400">Physics Ideal Time</span>
                <span class="lg-text-primary">{{ idealTimeSliders.Physics }}s</span>
              </div>
              <input v-model.number="idealTimeSliders.Physics" type="range" min="30" max="360" step="10" class="w-full accent-sky-400">
            </div>
            <div class="lg-subcard p-4 space-y-2">
              <div class="flex justify-between text-xs font-bold">
                <span class="text-violet-400">Mathematics Ideal Time</span>
                <span class="lg-text-primary">{{ idealTimeSliders.Mathematics }}s</span>
              </div>
              <input v-model.number="idealTimeSliders.Mathematics" type="range" min="30" max="360" step="10" class="w-full accent-violet-400">
            </div>
          </div>
        </section>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <section
            v-for="bucket in dynamicAttemptBuckets"
            :key="bucket.key"
            class="lg-card p-5 space-y-3"
          >
            <div class="flex items-center justify-between">
              <div>
                <h3 class="text-base font-bold" :class="bucket.colorClass">{{ bucket.title }}</h3>
                <p class="text-xs lg-text-muted">{{ bucket.subtitle }}</p>
              </div>
              <div class="text-right">
                <div class="text-2xl font-extrabold lg-text-primary">{{ bucket.items.length }} Qs</div>
                <div class="text-xs lg-text-muted">{{ formatDuration(bucket.totalTimeSec) }}</div>
              </div>
            </div>

            <div v-if="bucket.items.length === 0" class="text-xs lg-text-muted py-2">
              No questions in this bucket under current ideal-time thresholds.
            </div>
            <div v-else class="flex flex-wrap gap-1.5">
              <button
                v-for="q in bucket.items"
                :key="q.queId"
                type="button"
                class="lg-pill px-2.5 py-1 text-xs font-semibold hover:bg-white/15 cursor-pointer"
                @click="openInspector(q.queId)"
              >
                Q{{ q.queId }} ({{ formatDuration(q.timeSpent) }})
              </button>
            </div>
          </section>
        </div>

        <!-- Subject-Wise Attempt Quality Stacked Bar + Difficulty Matrix -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <section class="lg:col-span-6 lg-card p-5 space-y-3">
            <div>
              <h2 class="text-base font-bold lg-text-primary">Subject-Wise Attempt Quality</h2>
              <p class="text-xs lg-text-muted">Distribution of Perfect, Overtime, Wasted &amp; Confused questions per subject</p>
            </div>
            <div class="lg-data-surface p-3 h-72">
              <v-chart
                :option="subjectBucketChartOption"
                :autoresize="{ throttle: 250 }"
                class="w-full h-full"
              />
            </div>
          </section>

          <section class="lg:col-span-6 lg-card p-5 space-y-4">
            <div>
              <h2 class="text-base font-bold lg-text-primary">Difficulty Level Analysis</h2>
              <p class="text-xs lg-text-muted">Classified via Cohort Correct % (or speed fallback when solo)</p>
            </div>
            <div class="grid grid-cols-3 gap-3">
              <div
                v-for="d in difficultyBreakdown.levels"
                :key="d.level"
                class="lg-subcard p-3.5 space-y-1"
              >
                <div class="text-xs font-bold" :class="d.colorClass">{{ d.level }} ({{ d.total }} Qs)</div>
                <div class="text-lg font-extrabold lg-text-primary">{{ d.accuracy }}% acc</div>
                <div class="text-[11px] lg-text-muted">
                  ✓{{ d.correct }} · ✗{{ d.incorrect }} · ○{{ d.unattempted }}
                </div>
              </div>
            </div>

            <div class="lg-subcard p-4 space-y-2">
              <div class="text-xs font-bold text-amber-300">
                Missed Easy Questions ("Low-Hanging Fruit": {{ difficultyBreakdown.missedEasy.length }})
              </div>
              <div v-if="difficultyBreakdown.missedEasy.length === 0" class="text-xs lg-text-muted">
                Zero easy questions missed!
              </div>
              <div v-else class="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                <button
                  v-for="q in difficultyBreakdown.missedEasy"
                  :key="q.queId"
                  type="button"
                  class="lg-pill px-2.5 py-1 text-xs font-semibold text-amber-200 hover:bg-white/15 cursor-pointer"
                  @click="openInspector(q.queId)"
                >
                  Q{{ q.queId }} ({{ q.subject.slice(0, 4) }} · {{ q.result.status }})
                </button>
              </div>
            </div>
          </section>
        </div>

        <!-- Section-Wise Performance Table (Sec-A MCQ vs Sec-B NAT) -->
        <section class="lg-card p-5 space-y-3">
          <div>
            <h2 class="text-base font-bold lg-text-primary">Section-Wise Breakdown (MCQ / NAT / Type)</h2>
            <p class="text-xs lg-text-muted">Compare Section A vs Section B accuracy, time, and net marks</p>
          </div>
          <div class="lg-data-surface overflow-x-auto">
            <table class="w-full text-sm text-left">
              <thead class="border-b border-white/10 text-xs uppercase lg-text-muted">
                <tr>
                  <th class="px-4 py-3">Subject / Section</th>
                  <th class="px-4 py-3">Qs (Attempted)</th>
                  <th class="px-4 py-3">✓ / ✗ / ○</th>
                  <th class="px-4 py-3">Accuracy</th>
                  <th class="px-4 py-3">Marks</th>
                  <th class="px-4 py-3">Time (Avg/Q)</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-white/10">
                <tr v-for="sec in sectionPerformanceRows" :key="`${sec.subject}-${sec.section}`">
                  <td class="px-4 py-2.5">
                    <div class="font-bold text-xs lg-text-primary">{{ sec.section }}</div>
                    <div class="text-[11px] lg-text-muted">{{ sec.subject }}</div>
                  </td>
                  <td class="px-4 py-2.5 text-xs lg-text-secondary">{{ sec.total }} ({{ sec.attempted }})</td>
                  <td class="px-4 py-2.5 text-xs">
                    <span class="text-emerald-400">{{ sec.correct }}</span> /
                    <span class="text-rose-400">{{ sec.incorrect }}</span> /
                    <span class="lg-text-muted">{{ sec.unattempted }}</span>
                  </td>
                  <td class="px-4 py-2.5 text-xs font-bold text-cyan-400">{{ sec.accuracy }}%</td>
                  <td class="px-4 py-2.5 text-xs font-extrabold text-emerald-400">{{ sec.score }} / {{ sec.maxMarks }}</td>
                  <td class="px-4 py-2.5 text-xs lg-text-secondary">
                    {{ formatDuration(sec.timeSpentSec) }} ({{ formatDuration(sec.avgTimeSec) }}/Q)
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <!-- TAB 4: Time & Stamina Analysis -->
      <div v-if="activeTab === 'time'" class="space-y-5">
        <div
          v-if="analytics.fatigueAlert?.triggered"
          class="lg-card p-4 border-amber-400/45 bg-amber-500/15 flex items-center gap-3"
        >
          <Icon name="mdi:alert-outline" size="1.5rem" class="text-amber-400 shrink-0" />
          <div>
            <div class="text-sm font-bold text-amber-300">Late-Stage Fatigue Alert</div>
            <div class="text-xs lg-text-secondary">{{ analytics.fatigueAlert.message }}</div>
          </div>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <section class="lg:col-span-5 lg-card p-5 space-y-3">
            <div>
              <h2 class="text-base font-bold lg-text-primary">Quality of Time Spent</h2>
              <p class="text-xs lg-text-muted">
                Productive time ratio: <strong class="text-emerald-400">{{ analytics.timeQuality?.productiveRatioPercent ?? 0 }}%</strong>
              </p>
            </div>
            <div class="lg-data-surface p-3 h-72">
              <v-chart
                :option="timeQualityChartOption"
                :autoresize="{ throttle: 250 }"
                class="w-full h-full"
              />
            </div>
          </section>

          <section class="lg:col-span-7 lg-card p-5 space-y-3">
            <div>
              <h2 class="text-base font-bold lg-text-primary">30-Minute Phase Breakdown (0–180m)</h2>
              <p class="text-xs lg-text-muted">Time invested and accuracy % across each 30-minute block</p>
            </div>
            <div class="lg-data-surface p-3 h-72">
              <v-chart
                :option="phaseBreakdownChartOption"
                :autoresize="{ throttle: 250 }"
                class="w-full h-full"
              />
            </div>
          </section>
        </div>

        <!-- Cumulative Pacing Trajectory & Subject Time vs Peer Avg -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <section class="lg:col-span-7 lg-card p-5 space-y-3">
            <div>
              <h2 class="text-base font-bold lg-text-primary">Cumulative Score &amp; Attempt Trajectory</h2>
              <p class="text-xs lg-text-muted">Score build-up across exam duration alongside questions solved</p>
            </div>
            <div class="lg-data-surface p-3 h-72">
              <v-chart
                :option="pacingTrajectoryChartOption"
                :autoresize="{ throttle: 250 }"
                class="w-full h-full"
              />
            </div>
          </section>

          <section class="lg:col-span-5 lg-card p-5 space-y-3">
            <div>
              <h2 class="text-base font-bold lg-text-primary">Your Time vs Peer Avg Time (per Subject)</h2>
              <p class="text-xs lg-text-muted">Minutes invested vs cohort average</p>
            </div>
            <div class="lg-data-surface p-3 h-72">
              <v-chart
                :option="peerSubjectTimeChartOption"
                :autoresize="{ throttle: 250 }"
                class="w-full h-full"
              />
            </div>
          </section>
        </div>

        <!-- Fastest & Slowest Questions -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <section class="lg-card p-5 space-y-3">
            <h2 class="text-base font-bold text-rose-400">Top 5 Slowest Questions</h2>
            <div class="flex flex-wrap gap-2">
              <button
                v-for="q in slowest5Questions"
                :key="q.queId"
                type="button"
                class="lg-pill px-3 py-1.5 text-xs font-semibold hover:bg-white/15 cursor-pointer"
                @click="openInspector(q.queId)"
              >
                Q{{ q.queId }} · {{ formatDuration(q.timeSpent) }} ({{ q.result.status }})
              </button>
            </div>
          </section>

          <section class="lg-card p-5 space-y-3">
            <h2 class="text-base font-bold text-emerald-400">Top 5 Fastest Solved Questions</h2>
            <div class="flex flex-wrap gap-2">
              <button
                v-for="q in fastest5SolvedQuestions"
                :key="q.queId"
                type="button"
                class="lg-pill px-3 py-1.5 text-xs font-semibold hover:bg-white/15 cursor-pointer"
                @click="openInspector(q.queId)"
              >
                Q{{ q.queId }} · {{ formatDuration(q.timeSpent) }} (+{{ q.result.marks }})
              </button>
            </div>
          </section>
        </div>

        <!-- Subject-Order Timeline -->
        <section class="lg-card p-5 space-y-3">
          <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h2 class="text-base font-bold lg-text-primary">Subject-Order Strategy Timeline</h2>
              <p class="text-xs lg-text-muted">
                Attempt Order: <strong class="text-cyan-400">{{ analytics.subjectOrderStrategy?.attemptOrder?.join(' → ') || 'N/A' }}</strong>
                · Subject Switches: {{ analytics.subjectOrderStrategy?.subjectSwitches ?? 0 }}
              </p>
            </div>
          </div>
          <div class="lg-data-surface p-3 overflow-x-auto">
            <table class="w-full text-sm text-left">
              <thead class="border-b border-white/10 text-xs uppercase lg-text-muted">
                <tr>
                  <th class="px-3 py-2">#</th>
                  <th class="px-3 py-2">Subject</th>
                  <th class="px-3 py-2">Window (mins)</th>
                  <th class="px-3 py-2">Duration</th>
                  <th class="px-3 py-2">Qs Visited</th>
                  <th class="px-3 py-2">Answers Saved</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-white/10">
                <tr v-for="(seg, idx) in (analytics.subjectOrderStrategy?.segments || [])" :key="idx">
                  <td class="px-3 py-2 lg-text-muted">{{ idx + 1 }}</td>
                  <td class="px-3 py-2 font-bold lg-text-primary">{{ seg.subject }}</td>
                  <td class="px-3 py-2 lg-text-secondary">{{ seg.startMin }}m → {{ seg.endMin }}m</td>
                  <td class="px-3 py-2 font-semibold text-cyan-400">{{ formatDuration(seg.durationSec) }}</td>
                  <td class="px-3 py-2 lg-text-secondary">{{ seg.questionsVisited }}</td>
                  <td class="px-3 py-2 text-emerald-400 font-semibold">{{ seg.answersSaved }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <!-- TAB 5: Question Journey -->
      <div v-if="activeTab === 'journey'" class="space-y-5">
        <!-- Red-flagged Wrong Attempt, Previously Correct -->
        <section class="lg-card p-5 space-y-3 border-rose-500/35">
          <div class="flex items-center justify-between">
            <div>
              <h2 class="text-base font-bold text-rose-400 flex items-center gap-2">
                <Icon name="mdi:flag-variant" size="1.15rem" />
                <span>Wrong Attempt, Previously Correct ({{ previouslyCorrectWrongItems.length }})</span>
              </h2>
              <p class="text-xs lg-text-muted">
                Questions where testLogs recorded the correct answer earlier before you changed it to a wrong one.
              </p>
            </div>
          </div>

          <div v-if="previouslyCorrectWrongItems.length === 0" class="text-xs lg-text-muted py-2">
            Great discipline — no previously correct answers were flipped into wrong attempts!
          </div>
          <div v-else class="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div
              v-for="item in previouslyCorrectWrongItems"
              :key="item.queId"
              class="lg-subcard p-3.5 border border-rose-500/35 flex items-center justify-between gap-3"
            >
              <div>
                <div class="text-sm font-bold lg-text-primary">
                  Q{{ item.queId }} · {{ item.section }} ({{ item.subject }})
                </div>
                <div class="text-xs text-rose-300 mt-0.5">
                  Had correct option <strong class="text-emerald-300">{{ formatAnswer(item.previouslyCorrectAnswer) }}</strong> earlier · {{ item.visitCount }} visits
                </div>
              </div>
              <button
                type="button"
                class="lg-pill px-3 py-1.5 text-xs font-bold text-white bg-rose-500/25 hover:bg-rose-500/40 cursor-pointer"
                @click="openInspector(item.queId)"
              >
                Inspect
              </button>
            </div>
          </div>
        </section>

        <!-- Answer Transition Matrix & Revisit Impact -->
        <section class="lg-card p-5 space-y-4">
          <div>
            <h2 class="text-base font-bold lg-text-primary">Answer Transitions &amp; Revisit Impact</h2>
            <p class="text-xs lg-text-muted">First-pass attempts vs multi-visit questions and answer switches</p>
          </div>
          <div class="grid grid-cols-2 md:grid-cols-5 gap-3">
            <div class="lg-subcard p-3.5">
              <div class="text-[11px] uppercase lg-text-muted font-semibold">Right → Wrong</div>
              <div class="mt-1 text-2xl font-extrabold text-rose-400">{{ analytics.answerFlips?.rightToWrong ?? 0 }}</div>
            </div>
            <div class="lg-subcard p-3.5">
              <div class="text-[11px] uppercase lg-text-muted font-semibold">Wrong → Right (Saved)</div>
              <div class="mt-1 text-2xl font-extrabold text-emerald-400">{{ analytics.answerFlips?.wrongToRight ?? 0 }}</div>
            </div>
            <div class="lg-subcard p-3.5">
              <div class="text-[11px] uppercase lg-text-muted font-semibold">Cleared Answers</div>
              <div class="mt-1 text-2xl font-extrabold text-amber-400">{{ analytics.answerFlips?.clearedAnswer ?? 0 }}</div>
            </div>
            <div class="lg-subcard p-3.5">
              <div class="text-[11px] uppercase lg-text-muted font-semibold">1st-Visit Acc</div>
              <div class="mt-1 text-2xl font-extrabold text-cyan-400">{{ revisitImpact.firstPassAcc }}%</div>
              <div class="text-[11px] lg-text-muted">{{ revisitImpact.firstPassCount }} Qs ({{ revisitImpact.firstPassMarks }} pts)</div>
            </div>
            <div class="lg-subcard p-3.5">
              <div class="text-[11px] uppercase lg-text-muted font-semibold">Revisit (2+×) Acc</div>
              <div class="mt-1 text-2xl font-extrabold text-violet-400">{{ revisitImpact.revisitAcc }}%</div>
              <div class="text-[11px] lg-text-muted">{{ revisitImpact.revisitCount }} Qs ({{ revisitImpact.revisitMarks }} pts)</div>
            </div>
          </div>
        </section>

        <!-- Visit Count Summary + Chronological Visit Timeline -->
        <section class="lg-card p-5 space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 class="text-base font-bold lg-text-primary">Chronological Visit-Order Timeline</h2>
              <p class="text-xs lg-text-muted">
                Visited Once: {{ analytics.revisitStats.visitedOnce }} ·
                Revisited: {{ analytics.revisitStats.revisited }} ·
                Never Visited: {{ analytics.revisitStats.neverVisited }} ·
                Max Visits: {{ analytics.revisitStats.maxVisitsOnSingleQ }}×
              </p>
            </div>
          </div>

          <div class="lg-data-surface p-3 max-h-96 overflow-y-auto">
            <div v-if="(analytics.questionJourney?.visitOrder || []).length === 0" class="text-xs lg-text-muted p-4">
              No visit logs recorded.
            </div>
            <div v-else class="flex flex-wrap gap-2">
              <button
                v-for="step in analytics.questionJourney.visitOrder"
                :key="step.step"
                type="button"
                class="lg-subcard px-3 py-2 text-left text-xs hover:bg-white/10 transition cursor-pointer"
                @click="openInspector(step.queId)"
              >
                <div class="font-bold lg-text-primary">
                  #{{ step.step }} · Q{{ step.queId }}
                </div>
                <div class="text-[11px] lg-text-muted">
                  {{ Math.round(step.elapsedSec / 60) }}m · {{ step.subject }}
                </div>
              </button>
            </div>
          </div>
        </section>
      </div>

      <!-- TAB 6: Qs-by-Qs Review & Painful Qs -->
      <div v-if="activeTab === 'questions'" class="space-y-4">
        <section class="lg-card p-5 space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div class="flex flex-wrap gap-1.5">
              <button
                v-for="f in QUESTION_FILTERS"
                :key="f.id"
                type="button"
                class="lg-pill px-3 py-1.5 text-xs font-bold cursor-pointer"
                :class="qFilter === f.id ? 'lg-pill-active' : 'lg-text-secondary hover:bg-white/10'"
                @click="qFilter = f.id"
              >
                {{ f.label }}
              </button>
            </div>

            <div class="flex flex-wrap items-center gap-2">
              <select
                v-model="qSubjectFilter"
                class="lg-subcard px-3 py-1.5 text-xs lg-text-primary focus:outline-none"
              >
                <option value="" class="bg-slate-900 text-white">All Subjects</option>
                <option v-for="sub in availableSubjects" :key="sub" :value="sub" class="bg-slate-900 text-white">
                  {{ sub }}
                </option>
              </select>

              <select
                v-model="qTypeFilter"
                class="lg-subcard px-3 py-1.5 text-xs lg-text-primary focus:outline-none"
              >
                <option value="" class="bg-slate-900 text-white">All Types</option>
                <option value="mcq" class="bg-slate-900 text-white">MCQ</option>
                <option value="msq" class="bg-slate-900 text-white">MSQ</option>
                <option value="nat" class="bg-slate-900 text-white">NAT</option>
                <option value="msm" class="bg-slate-900 text-white">MSM</option>
              </select>

              <select
                v-model="qSortBy"
                class="lg-subcard px-3 py-1.5 text-xs lg-text-primary focus:outline-none"
              >
                <option value="queId" class="bg-slate-900 text-white">Sort: Q#</option>
                <option value="timeDesc" class="bg-slate-900 text-white">Sort: Most Time</option>
                <option value="marksAsc" class="bg-slate-900 text-white">Sort: Lowest Marks</option>
                <option value="visitsDesc" class="bg-slate-900 text-white">Sort: Most Visits</option>
                <option value="peerAsc" class="bg-slate-900 text-white">Sort: Hardest (Peer %)</option>
              </select>
            </div>
          </div>

          <div class="lg-data-surface overflow-x-auto">
            <table class="w-full text-sm text-left">
              <thead class="border-b border-white/10 text-xs uppercase lg-text-muted">
                <tr>
                  <th class="px-3.5 py-3">Q#</th>
                  <th class="px-3.5 py-3">Subject / Section</th>
                  <th class="px-3.5 py-3">Type</th>
                  <th class="px-3.5 py-3">Result</th>
                  <th class="px-3.5 py-3">Marks</th>
                  <th class="px-3.5 py-3">Your / Key</th>
                  <th class="px-3.5 py-3">Time (Visits)</th>
                  <th class="px-3.5 py-3">Peer Ghost Stats</th>
                  <th class="px-3.5 py-3 text-right">Tags</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-white/10">
                <tr
                  v-for="q in filteredSortedQuestions"
                  :key="q.queId"
                  class="hover:bg-white/10 cursor-pointer transition"
                  @click="openInspector(q.queId)"
                >
                  <td class="px-3.5 py-2.5 font-bold lg-text-primary">Q{{ q.queId }}</td>
                  <td class="px-3.5 py-2.5">
                    <div class="font-semibold lg-text-primary text-xs">{{ q.subject }}</div>
                    <div class="text-[11px] lg-text-muted">{{ q.section }} (#{{ q.secQueId }})</div>
                  </td>
                  <td class="px-3.5 py-2.5 text-xs uppercase lg-text-secondary">{{ q.type }}</td>
                  <td class="px-3.5 py-2.5">
                    <span
                      class="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                      :class="statusBadgeClass(q.result.status)"
                    >
                      {{ q.result.status }}
                    </span>
                  </td>
                  <td
                    class="px-3.5 py-2.5 font-bold text-xs"
                    :class="q.result.marks > 0 ? 'text-emerald-400' : q.result.marks < 0 ? 'text-rose-400' : 'lg-text-muted'"
                  >
                    {{ q.result.marks > 0 ? `+${q.result.marks}` : q.result.marks }}
                  </td>
                  <td class="px-3.5 py-2.5 text-xs lg-text-secondary">
                    <span>{{ formatAnswer(q.answer) }}</span>
                    <span class="lg-text-muted"> / </span>
                    <span class="text-emerald-400 font-semibold">{{ formatAnswer(q.result.correctAnswer) }}</span>
                  </td>
                  <td class="px-3.5 py-2.5 text-xs lg-text-secondary">
                    {{ formatDuration(q.timeSpent) }} ({{ getVisitCount(q.queId) }}×)
                  </td>
                  <td class="px-3.5 py-2.5 text-xs">
                    <span class="text-cyan-400 font-semibold">{{ getPeerStat(q.queId).correctPct }}% right</span>
                    <span class="lg-text-muted"> · avg {{ formatDuration(getPeerStat(q.queId).avgTimeSec) }}</span>
                  </td>
                  <td class="px-3.5 py-2.5 text-right">
                    <div class="flex justify-end gap-1 flex-wrap">
                      <span
                        class="rounded-full px-2 py-0.5 text-[10px] font-bold"
                        :class="difficultyBadgeClass(getQuestionDifficulty(q))"
                      >
                        {{ getQuestionDifficulty(q) }}
                      </span>
                      <span
                        v-if="isPainfulQuestion(q.queId)"
                        class="rounded-full bg-rose-500/20 text-rose-300 px-2 py-0.5 text-[10px] font-bold"
                      >
                        Painful
                      </span>
                      <span
                        v-if="savedBookmarksMap[q.queId]"
                        class="rounded-full bg-amber-500/20 text-amber-300 px-2 py-0.5 text-[10px] font-bold"
                      >
                        {{ savedBookmarksMap[q.queId]?.mistakeTag || 'Saved' }}
                      </span>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>

    <!-- Liquid Glass Question Inspector Sheet -->
    <UiSheet v-model:open="inspectorOpen">
      <UiSheetContent side="right" class="w-full sm:max-w-2xl overflow-y-auto">
        <template v-if="inspectedQuestion">
          <UiSheetHeader class="p-4 border-b border-white/10">
            <UiSheetTitle class="text-lg font-bold flex items-center justify-between gap-2 pr-8">
              <span>Q{{ inspectedQuestion.queId }} · {{ inspectedQuestion.section }} (#{{ inspectedQuestion.secQueId }})</span>
              <span
                class="rounded-full px-2.5 py-0.5 text-xs font-bold"
                :class="statusBadgeClass(inspectedQuestion.result.status)"
              >
                {{ inspectedQuestion.result.status }} ({{ inspectedQuestion.result.marks >= 0 ? `+${inspectedQuestion.result.marks}` : inspectedQuestion.result.marks }})
              </span>
            </UiSheetTitle>
          </UiSheetHeader>

          <div class="p-4 space-y-5">
            <!-- Stacked Question PNGs via private /api/asset -->
            <div class="rounded-2xl bg-white p-3.5 space-y-2 border border-white/40 max-h-[42dvh] overflow-y-auto">
              <img
                v-for="fname in getAssetFilenames(inspectedQuestion)"
                :key="fname"
                :src="`/api/asset/${attempt!.testId}/${encodeURIComponent(fname)}`"
                alt="Question image"
                class="max-w-full h-auto object-contain"
              >
            </div>

            <!-- Answer & Peer Ghost Telemetry -->
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
              <div class="rounded-xl bg-white/5 border border-white/10 p-3">
                <div class="lg-text-muted">Your Answer</div>
                <div class="mt-0.5 font-bold text-sm lg-text-primary">{{ formatAnswer(inspectedQuestion.answer) }}</div>
              </div>
              <div class="rounded-xl bg-white/5 border border-white/10 p-3">
                <div class="lg-text-muted">Correct Answer</div>
                <div class="mt-0.5 font-bold text-sm text-emerald-400">{{ formatAnswer(inspectedQuestion.result.correctAnswer) }}</div>
              </div>
              <div class="rounded-xl bg-white/5 border border-white/10 p-3">
                <div class="lg-text-muted">Your Time / Peer Avg</div>
                <div class="mt-0.5 font-bold text-sm lg-text-primary">
                  {{ formatDuration(inspectedQuestion.timeSpent) }} / {{ formatDuration(getPeerStat(inspectedQuestion.queId).avgTimeSec) }}
                </div>
              </div>
              <div class="rounded-xl bg-white/5 border border-white/10 p-3">
                <div class="lg-text-muted">Peer Correct %</div>
                <div class="mt-0.5 font-bold text-sm text-cyan-400">
                  {{ getPeerStat(inspectedQuestion.queId).correctPct }}% ({{ getVisitCount(inspectedQuestion.queId) }}× visits)
                </div>
              </div>
            </div>

            <!-- Visit & Answer Log for this Question -->
            <div
              v-if="inspectedJourneyItem && inspectedJourneyItem.answerHistory.length > 0"
              class="rounded-xl bg-white/5 border border-white/10 p-3 space-y-1.5"
            >
              <div class="text-xs font-bold lg-text-primary">Answer &amp; Visit Log</div>
              <div class="flex flex-wrap gap-1.5 text-[11px]">
                <span
                  v-for="(h, i) in inspectedJourneyItem.answerHistory"
                  :key="i"
                  class="rounded-full bg-white/10 px-2.5 py-0.5 lg-text-secondary"
                >
                  {{ Math.round(h.elapsedSec / 60) }}m: {{ h.eventType }} → {{ formatAnswer(h.answer) }}
                </span>
              </div>
            </div>

            <!-- Mistake Tag + Save to Revision Notebook + Google Lens Image Search -->
            <div class="rounded-2xl bg-white/5 border border-white/15 p-4 space-y-3">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="text-sm font-bold lg-text-primary">Save &amp; Search Solutions</span>
                <button
                  type="button"
                  :disabled="copyingLens || getAssetFilenames(inspectedQuestion).length === 0"
                  class="lg-pill px-3.5 py-1.5 text-xs font-bold text-cyan-200 bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/35 disabled:opacity-45 flex items-center gap-1.5 cursor-pointer"
                  @click="copyQuestionAndOpenLens(attempt!.testId, getAssetFilenames(inspectedQuestion))"
                >
                  <Icon
                    :name="copyingLens ? 'mdi:loading' : 'mdi:image-search-outline'"
                    size="0.95rem"
                    :class="copyingLens ? 'animate-spin' : ''"
                  />
                  <span>{{ copyingLens ? 'Preparing PNG...' : 'Copy Q Image & Google Lens' }}</span>
                </button>
              </div>

              <div
                v-if="lensNotice"
                class="rounded-xl border border-cyan-400/35 bg-cyan-500/15 px-3 py-2 text-xs text-cyan-100 leading-relaxed flex flex-wrap items-center justify-between gap-2"
              >
                <span>{{ lensNotice }}</span>
                <a
                  v-if="lensNeedsManualOpen"
                  href="https://lens.google.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="lg-pill px-2.5 py-1 text-[11px] font-bold bg-cyan-400 text-slate-950"
                >
                  Open Google Lens
                </a>
              </div>

              <div class="flex flex-col sm:flex-row gap-2">
                <input
                  v-model="lensKeywordQuery"
                  type="text"
                  placeholder="Optional keywords from question (e.g. 'block on wedge friction' or formula)..."
                  class="flex-1 rounded-xl border border-white/15 bg-slate-900/70 px-3 py-1.5 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-cyan-400"
                >
                <a
                  :href="buildCleanGoogleSearchUrl(inspectedQuestion.subject, lensKeywordQuery || inspectorNote)"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="lg-pill px-3 py-1.5 text-xs font-semibold lg-text-secondary hover:bg-white/15 flex items-center justify-center gap-1.5 shrink-0"
                >
                  <Icon name="mdi:google" size="0.9rem" />
                  <span>Web Search</span>
                </a>
              </div>

              <div>
                <label class="block text-xs lg-text-muted mb-1.5">Mistake Tag</label>
                <div class="flex flex-wrap gap-1.5">
                  <button
                    v-for="tag in MISTAKE_TAGS"
                    :key="tag"
                    type="button"
                    class="lg-pill px-3 py-1 text-xs font-semibold cursor-pointer"
                    :class="inspectorTag === tag
                      ? 'bg-amber-400 text-slate-950 font-bold'
                      : 'bg-white/10 lg-text-secondary hover:bg-white/15'"
                    @click="inspectorTag = tag"
                  >
                    {{ tag }}
                  </button>
                </div>
              </div>

              <div>
                <label class="block text-xs lg-text-muted mb-1">Revision Note</label>
                <textarea
                  v-model="inspectorNote"
                  rows="3"
                  placeholder="Write why this error happened or the key trick to remember..."
                  class="w-full rounded-xl border border-white/15 bg-slate-900/70 px-3 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-cyan-400"
                />
              </div>

              <button
                type="button"
                :disabled="savingInspectorBookmark"
                class="w-full rounded-full py-2.5 text-xs sm:text-sm font-bold bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 shadow-md hover:brightness-105 cursor-pointer"
                @click="saveInspectorToNotebook()"
              >
                {{ savingInspectorBookmark ? 'Saving...' : inspectorSavedMsg || 'Save to Revision Notebook' }}
              </button>
            </div>
          </div>
        </template>
      </UiSheetContent>
    </UiSheet>
  </div>
</template>

<script setup lang="ts">
import { toPng } from 'html-to-image'
import type { LineSeriesOption, PieSeriesOption } from 'echarts/types/dist/shared'
import type { DeepAnalyticsPayload } from '../../../server/utils/grading'

interface AttemptDetailResponse {
  id: string
  testId: string
  testTitle: string
  score: number
  maxMarks: number
  accuracy: number
  attemptJson: TestResultJsonOutput
  analyticsJson: DeepAnalyticsPayload
  assetManifest: Record<string, string[]>
  createdAt: string
  peerBenchmarks: {
    rank: number
    totalAttempts: number
    percentile: number
    avgPeerScore: number
    topPeerScore: number
    peerScores: number[]
    questionStats: Record<number, { correctPct: number, avgTimeSec: number, sampleSize: number }>
    subjectBenchmarks?: Record<string, {
      rank: number
      total: number
      percentile: number
      avgScore: number
      topScore: number
      avgTimeSec: number
    }>
  }
  attemptHistory?: Array<{
    id: string
    score: number
    maxMarks: number
    accuracy: number
    totalTimeSec: number
    createdAt: string
  }>
  existingBookmarks: Record<number, { id: string, mistakeTag: string, note: string }>
}

const TABS = [
  { id: 'overview', label: 'Overview & Rank Predictor', icon: 'material-symbols:bar-chart-4-bars-rounded' },
  { id: 'potential', label: 'Score Potential & What-If', icon: 'mdi:trending-up' },
  { id: 'attempts', label: 'Attempt & Difficulty Matrix', icon: 'mdi:quadrant-chart' },
  { id: 'time', label: 'Time & Stamina', icon: 'mdi:timer-outline' },
  { id: 'journey', label: 'Question Journey', icon: 'mdi:map-marker-path' },
  { id: 'questions', label: 'Qs-by-Qs & Painful Qs', icon: 'mdi:table-large' },
] as const

const QUESTION_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'correct', label: 'Correct' },
  { id: 'wrong', label: 'Wrong' },
  { id: 'unattempted', label: 'Unattempted' },
  { id: 'painful', label: 'Painful Qs' },
  { id: 'missed_easy', label: 'Missed Easy' },
  { id: 'marked', label: 'Marked' },
] as const

const MISTAKE_TAGS = [
  'Conceptual',
  'Silly/Calc',
  'Misread',
  'Time Pressure',
  'Wild Guess',
]

const route = useRoute()
const attemptId = computed(() => String(route.params.attemptId))
const { session } = useMockingbirdSession()
const { glassMode } = useLiquidGlassTheme()
const { idealTimes, loadIdealTimes } = useIdealTimePreferences()
const { copyingLens, lensNotice, lensNeedsManualOpen, copyQuestionAndOpenLens, buildCleanGoogleSearchUrl } = useQuestionLensSearch()

const loading = ref(true)
const loadError = ref('')
const attempt = ref<AttemptDetailResponse | null>(null)
const activeTab = ref<(typeof TABS)[number]['id']>('overview')
const showChart = ref(false)
const exportingScorecard = ref(false)
const scorecardExportRef = useTemplateRef<HTMLElement>('scorecardExportRef')

// What-If Simulator
const whatIfMode = ref<'correct' | 'skip'>('correct')
const toggledWhatIfQueIds = reactive(new Set<number>())

// Ideal time sliders
const idealTimeSliders = reactive({
  Chemistry: 90,
  Physics: 150,
  Mathematics: 180,
})

// Qs-by-Qs filters
const qFilter = ref<(typeof QUESTION_FILTERS)[number]['id']>('all')
const qSubjectFilter = ref('')
const qTypeFilter = ref('')
const qSortBy = ref<'queId' | 'timeDesc' | 'marksAsc' | 'visitsDesc' | 'peerAsc'>('queId')

// Inspector Sheet
const inspectorOpen = ref(false)
const inspectedQueId = ref<number | null>(null)
const inspectorTag = ref('Conceptual')
const inspectorNote = ref('')
const savingInspectorBookmark = ref(false)
const inspectorSavedMsg = ref('')
const lensKeywordQuery = ref('')
const savedBookmarksMap = reactive<Record<number, { mistakeTag: string, note: string }>>({})

const targetScore = computed(() => session.value?.user?.targetScore ?? 200)
const analytics = computed(() => attempt.value!.analyticsJson)
const testResultJsonData = computed(() => attempt.value?.attemptJson || null)
const testResultQuestionsData = shallowRef<Record<number | string, TestResultQuestionData>>({})
const scoreCardsData = shallowRef<ScoreCardData[]>([])

const chartTextColor = computed(() => (glassMode.value === 'light' ? '#334155' : '#cbd5e1'))

const chartColors: {
  qStatus: Record<QuestionStatus, string>
  resultStatus: Record<QuestionResult['status'], string>
} = {
  qStatus: {
    answered: '#BFFF00',
    notAnswered: '#FF5252',
    marked: '#e879f9',
    markedAnswered: '#00ffff',
    notVisited: '#eee',
  },
  resultStatus: {
    correct: '#BFFF00',
    incorrect: '#FF5252',
    partial: '#ffff00',
    dropped: '#e879f9',
    bonus: '#00ffff',
    notAnswered: '#eee',
    notConsidered: '#eee',
  },
}

const chartDataState = reactive<{
  testQuestionsSummary: PieSeriesOption['data']
  timeSpentPerSection: PieSeriesOption['data']
  testJourney: {
    legendData: string[]
    yAxisData: string[]
    series: LineSeriesOption[]
  }
  testResultSummary: PieSeriesOption['data']
}>({
  testQuestionsSummary: [],
  timeSpentPerSection: [],
  testJourney: { legendData: [], yAxisData: [], series: [] },
  testResultSummary: [],
})

const allQuestionsList = computed(() => Object.values(testResultQuestionsData.value))

const availableSubjects = computed(() => {
  return [...new Set(allQuestionsList.value.map(q => q.subject))]
})

const incorrectQuestionsList = computed(() =>
  allQuestionsList.value.filter(q => q.result.status === 'incorrect'),
)

const painfulQueIdsSet = computed(() => {
  return new Set((analytics.value?.painfulQuestions || []).map(p => p.queId))
})

function isPainfulQuestion(queId: number): boolean {
  return painfulQueIdsSet.value.has(queId)
}

function getVisitCount(queId: number): number {
  const found = analytics.value?.questionJourney?.perQuestion?.find(p => p.queId === queId)
  return found?.visitCount ?? 0
}

function getPeerStat(queId: number) {
  return attempt.value?.peerBenchmarks?.questionStats?.[queId] ?? {
    correctPct: 0,
    avgTimeSec: 0,
    sampleSize: 0,
  }
}

const whatIfStats = computed(() => {
  if (!attempt.value) return { score: 0, deltaScore: 0, accuracy: 0, rank: 1, percentile: 100 }
  const baseScore = analytics.value.score
  let delta = 0
  let fixedCount = 0

  for (const q of incorrectQuestionsList.value) {
    if (!toggledWhatIfQueIds.has(q.queId)) continue
    fixedCount++
    if (whatIfMode.value === 'correct') {
      delta += Math.abs(q.marks?.cm ?? 4) + Math.abs(q.marks?.im ?? 1)
    }
    else {
      delta += Math.abs(q.marks?.im ?? 1)
    }
  }

  const simScore = Math.round((baseScore + delta) * 100) / 100
  const baseCorrect = analytics.value.correctCount
  const baseWrong = analytics.value.incorrectCount
  const simCorrect = whatIfMode.value === 'correct' ? baseCorrect + fixedCount : baseCorrect
  const simDen = whatIfMode.value === 'correct' ? (baseCorrect + baseWrong) : Math.max(0, baseCorrect + baseWrong - fixedCount)
  const simAccuracy = simDen > 0 ? Math.round((simCorrect / simDen) * 1000) / 10 : 100

  const peerScores = attempt.value.peerBenchmarks.peerScores || []
  const otherScores = [...peerScores]
  const selfIdx = otherScores.indexOf(baseScore)
  if (selfIdx >= 0) otherScores.splice(selfIdx, 1)
  otherScores.push(simScore)
  const rank = otherScores.filter(s => s > simScore).length + 1
  const belowOrEqual = otherScores.filter(s => s <= simScore).length
  const percentile = otherScores.length <= 1 ? 100 : Math.round((belowOrEqual / otherScores.length) * 1000) / 10

  return {
    score: simScore,
    deltaScore: Math.round(delta * 100) / 100,
    accuracy: simAccuracy,
    rank,
    percentile,
  }
})

function toggleWhatIfQuestion(queId: number) {
  if (toggledWhatIfQueIds.has(queId)) toggledWhatIfQueIds.delete(queId)
  else toggledWhatIfQueIds.add(queId)
}

function selectWhatIfPreset(preset: 'all' | 'painful' | 'flipped') {
  toggledWhatIfQueIds.clear()
  const flippedSet = new Set(analytics.value?.questionJourney?.previouslyCorrectWrongQueIds || [])
  for (const q of incorrectQuestionsList.value) {
    if (preset === 'all') toggledWhatIfQueIds.add(q.queId)
    else if (preset === 'painful' && isPainfulQuestion(q.queId)) toggledWhatIfQueIds.add(q.queId)
    else if (preset === 'flipped' && flippedSet.has(q.queId)) toggledWhatIfQueIds.add(q.queId)
  }
}

function getSubjectBenchmark(subject: string) {
  return attempt.value?.peerBenchmarks?.subjectBenchmarks?.[subject] || null
}

function getQuestionDifficulty(q: TestResultQuestionData): 'Easy' | 'Med' | 'Hard' {
  const peer = getPeerStat(q.queId)
  if (peer.sampleSize >= 2) {
    if (peer.correctPct >= 65) return 'Easy'
    if (peer.correctPct >= 30) return 'Med'
    return 'Hard'
  }
  const ideal = getSliderIdealTime(q.subject)
  if ((q.result.status === 'correct' || q.result.status === 'bonus') && (q.timeSpent || 0) <= ideal) return 'Easy'
  if (q.result.status === 'incorrect' && (q.timeSpent || 0) > ideal) return 'Hard'
  return 'Med'
}

function difficultyBadgeClass(diff: 'Easy' | 'Med' | 'Hard') {
  if (diff === 'Easy') return 'bg-emerald-500/20 text-emerald-300'
  if (diff === 'Hard') return 'bg-rose-500/20 text-rose-300'
  return 'bg-amber-500/20 text-amber-300'
}

// Empirical JEE Main 300-Mark Curve Predictor
const ntaPrediction = computed(() => {
  if (!attempt.value) return { normalized300: 0, percentile: 0, estimatedAir: 1400000 }
  const maxM = Math.max(1, analytics.value.maxMarks || 300)
  const norm = Math.max(0, Math.min(300, Math.round((analytics.value.score / maxM) * 300 * 10) / 10))
  const curve: Array<[number, number]> = [
    [0, 10.0], [20, 42.0], [40, 66.0], [60, 80.5], [80, 88.5],
    [100, 93.1], [120, 95.6], [140, 97.3], [160, 98.4], [180, 99.1],
    [200, 99.5], [220, 99.75], [250, 99.92], [280, 99.99], [300, 100.0],
  ]
  let pct = 100.0
  for (let i = 0; i < curve.length - 1; i++) {
    const [m1, p1] = curve[i]!
    const [m2, p2] = curve[i + 1]!
    if (norm >= m1 && norm <= m2) {
      pct = p1 + ((norm - m1) / (m2 - m1)) * (p2 - p1)
      break
    }
  }
  const roundedPct = Math.round(pct * 100) / 100
  const estimatedAir = Math.max(1, Math.round(((100 - roundedPct) / 100) * 1400000))
  return { normalized300: norm, percentile: roundedPct, estimatedAir }
})

const marksAnatomy = computed(() => {
  const bySubject: Record<string, { positive: number, negative: number }> = {}
  let overallPositive = 0
  let overallNegative = 0

  for (const q of allQuestionsList.value) {
    if (q.result.status === 'notConsidered') continue
    bySubject[q.subject] ??= { positive: 0, negative: 0 }
    if (q.result.marks > 0) {
      overallPositive += q.result.marks
      bySubject[q.subject]!.positive += q.result.marks
    }
    else if (q.result.marks < 0) {
      const neg = Math.abs(q.result.marks)
      overallNegative += neg
      bySubject[q.subject]!.negative += neg
    }
  }

  for (const v of Object.values(bySubject)) {
    v.positive = Math.round(v.positive * 10) / 10
    v.negative = Math.round(v.negative * 10) / 10
  }

  const lossPct = overallPositive > 0 ? Math.round((overallNegative / overallPositive) * 1000) / 10 : 0
  return {
    overallPositive: Math.round(overallPositive * 10) / 10,
    overallNegative: Math.round(overallNegative * 10) / 10,
    lossPct,
    bySubject,
  }
})

const difficultyBreakdown = computed(() => {
  const acc: Record<'Easy' | 'Med' | 'Hard', { total: number, correct: number, incorrect: number, unattempted: number }> = {
    Easy: { total: 0, correct: 0, incorrect: 0, unattempted: 0 },
    Med: { total: 0, correct: 0, incorrect: 0, unattempted: 0 },
    Hard: { total: 0, correct: 0, incorrect: 0, unattempted: 0 },
  }
  const missedEasy: TestResultQuestionData[] = []

  for (const q of allQuestionsList.value) {
    if (q.result.status === 'notConsidered') continue
    const lvl = getQuestionDifficulty(q)
    const row = acc[lvl]
    row.total++
    if (q.result.status === 'correct' || q.result.status === 'bonus' || q.result.status === 'dropped' || q.result.status === 'partial') {
      row.correct++
    }
    else if (q.result.status === 'incorrect') {
      row.incorrect++
      if (lvl === 'Easy') missedEasy.push(q)
    }
    else {
      row.unattempted++
      if (lvl === 'Easy') missedEasy.push(q)
    }
  }

  const levels = [
    { level: 'Easy', colorClass: 'text-emerald-400', ...acc.Easy },
    { level: 'Medium', colorClass: 'text-amber-400', ...acc.Med },
    { level: 'Hard', colorClass: 'text-rose-400', ...acc.Hard },
  ].map((row) => {
    const den = row.correct + row.incorrect
    return {
      ...row,
      accuracy: den > 0 ? Math.round((row.correct / den) * 1000) / 10 : 0,
    }
  })

  return { levels, missedEasy }
})

const sectionPerformanceRows = computed(() => {
  const map = new Map<string, {
    subject: string
    section: string
    total: number
    attempted: number
    correct: number
    incorrect: number
    unattempted: number
    score: number
    maxMarks: number
    timeSpentSec: number
  }>()

  for (const q of allQuestionsList.value) {
    if (q.result.status === 'notConsidered') continue
    const key = `${q.subject}::${q.section}`
    const row = map.get(key) ?? {
      subject: q.subject,
      section: q.section,
      total: 0,
      attempted: 0,
      correct: 0,
      incorrect: 0,
      unattempted: 0,
      score: 0,
      maxMarks: 0,
      timeSpentSec: 0,
    }
    row.total++
    row.maxMarks += q.marks?.max ?? q.marks?.cm ?? 4
    row.score += q.result.marks
    row.timeSpentSec += Math.round(q.timeSpent || 0)
    if (q.status === 'answered' || q.status === 'markedAnswered') row.attempted++
    if (q.result.status === 'correct' || q.result.status === 'bonus' || q.result.status === 'dropped' || q.result.status === 'partial') {
      row.correct++
    }
    else if (q.result.status === 'incorrect') {
      row.incorrect++
    }
    else {
      row.unattempted++
    }
    map.set(key, row)
  }

  return [...map.values()].map((r) => {
    const den = r.correct + r.incorrect
    return {
      ...r,
      score: Math.round(r.score * 10) / 10,
      accuracy: den > 0 ? Math.round((r.correct / den) * 1000) / 10 : 0,
      avgTimeSec: r.total > 0 ? Math.round(r.timeSpentSec / r.total) : 0,
    }
  })
})

const revisitImpact = computed(() => {
  let firstCorrect = 0
  let firstWrong = 0
  let firstMarks = 0
  let firstCount = 0
  let revCorrect = 0
  let revWrong = 0
  let revMarks = 0
  let revCount = 0

  for (const q of allQuestionsList.value) {
    if (q.result.status === 'notConsidered') continue
    if (q.status !== 'answered' && q.status !== 'markedAnswered') continue
    const visits = getVisitCount(q.queId)
    const isRight = q.result.status === 'correct' || q.result.status === 'bonus' || q.result.status === 'dropped' || q.result.status === 'partial'
    const isWrong = q.result.status === 'incorrect'

    if (visits >= 2) {
      revCount++
      revMarks += q.result.marks
      if (isRight) revCorrect++
      if (isWrong) revWrong++
    }
    else {
      firstCount++
      firstMarks += q.result.marks
      if (isRight) firstCorrect++
      if (isWrong) firstWrong++
    }
  }

  const firstDen = firstCorrect + firstWrong
  const revDen = revCorrect + revWrong
  return {
    firstPassCount: firstCount,
    firstPassMarks: Math.round(firstMarks * 10) / 10,
    firstPassAcc: firstDen > 0 ? Math.round((firstCorrect / firstDen) * 1000) / 10 : 0,
    revisitCount: revCount,
    revisitMarks: Math.round(revMarks * 10) / 10,
    revisitAcc: revDen > 0 ? Math.round((revCorrect / revDen) * 1000) / 10 : 0,
  }
})

const slowest5Questions = computed(() => {
  return [...allQuestionsList.value]
    .filter(q => q.result.status !== 'notConsidered' && (q.timeSpent || 0) > 0)
    .sort((a, b) => (b.timeSpent || 0) - (a.timeSpent || 0))
    .slice(0, 5)
})

const fastest5SolvedQuestions = computed(() => {
  return [...allQuestionsList.value]
    .filter(q => (q.result.status === 'correct' || q.result.status === 'partial') && (q.timeSpent || 0) > 0)
    .sort((a, b) => (a.timeSpent || 0) - (b.timeSpent || 0))
    .slice(0, 5)
})

function getSliderIdealTime(subject: string): number {
  const s = subject.toLowerCase()
  if (s.includes('chem')) return idealTimeSliders.Chemistry
  if (s.includes('phy')) return idealTimeSliders.Physics
  if (s.includes('math')) return idealTimeSliders.Mathematics
  return 120
}

const dynamicAttemptBuckets = computed(() => {
  const perfect: TestResultQuestionData[] = []
  const overtime: TestResultQuestionData[] = []
  const wasted: TestResultQuestionData[] = []
  const confused: TestResultQuestionData[] = []

  for (const q of allQuestionsList.value) {
    if (q.result.status === 'notConsidered') continue
    const ideal = getSliderIdealTime(q.subject)
    const t = q.timeSpent || 0
    if (q.result.status === 'correct' || q.result.status === 'partial' || q.result.status === 'bonus' || q.result.status === 'dropped') {
      if (t <= ideal) perfect.push(q)
      else overtime.push(q)
    }
    else if (q.result.status === 'incorrect') {
      wasted.push(q)
    }
    else if (t > 0) {
      confused.push(q)
    }
  }

  const sumTime = (list: TestResultQuestionData[]) => list.reduce((a, q) => a + (q.timeSpent || 0), 0)

  return [
    {
      key: 'perfect',
      title: 'Perfect Attempts',
      subtitle: 'Correct within your ideal subject time threshold',
      colorClass: 'text-emerald-400',
      items: perfect,
      totalTimeSec: sumTime(perfect),
    },
    {
      key: 'overtime',
      title: 'Overtime Attempts',
      subtitle: 'Correct, but took longer than ideal time',
      colorClass: 'text-amber-400',
      items: overtime,
      totalTimeSec: sumTime(overtime),
    },
    {
      key: 'wasted',
      title: 'Wasted Attempts',
      subtitle: 'Incorrect answers costing negative marks & time',
      colorClass: 'text-rose-400',
      items: wasted,
      totalTimeSec: sumTime(wasted),
    },
    {
      key: 'confused',
      title: 'Confused Attempts',
      subtitle: 'Spent time reading/working but left unattempted',
      colorClass: 'text-violet-400',
      items: confused,
      totalTimeSec: sumTime(confused),
    },
  ]
})

const previouslyCorrectWrongItems = computed(() => {
  return (analytics.value?.questionJourney?.perQuestion || []).filter(p => p.wrongAttemptPreviouslyCorrect)
})

const filteredSortedQuestions = computed(() => {
  let list = allQuestionsList.value.filter((q) => {
    if (qSubjectFilter.value && q.subject !== qSubjectFilter.value) return false
    if (qTypeFilter.value && q.type !== qTypeFilter.value) return false

    if (qFilter.value === 'correct') {
      return q.result.status === 'correct' || q.result.status === 'bonus' || q.result.status === 'dropped'
    }
    if (qFilter.value === 'wrong') return q.result.status === 'incorrect'
    if (qFilter.value === 'unattempted') return q.result.status === 'notAnswered'
    if (qFilter.value === 'painful') return isPainfulQuestion(q.queId)
    if (qFilter.value === 'missed_easy') return getQuestionDifficulty(q) === 'Easy' && (q.result.status === 'incorrect' || q.result.status === 'notAnswered')
    if (qFilter.value === 'marked') return q.status === 'marked' || q.status === 'markedAnswered'
    return true
  })

  list = [...list].sort((a, b) => {
    if (qSortBy.value === 'timeDesc') return (b.timeSpent || 0) - (a.timeSpent || 0)
    if (qSortBy.value === 'marksAsc') return a.result.marks - b.result.marks
    if (qSortBy.value === 'visitsDesc') return getVisitCount(b.queId) - getVisitCount(a.queId)
    if (qSortBy.value === 'peerAsc') return getPeerStat(a.queId).correctPct - getPeerStat(b.queId).correctPct
    return a.queId - b.queId
  })

  return list
})

const inspectedQuestion = computed(() => {
  if (inspectedQueId.value === null) return null
  return testResultQuestionsData.value[inspectedQueId.value] || null
})

const inspectedJourneyItem = computed(() => {
  if (inspectedQueId.value === null) return null
  return analytics.value?.questionJourney?.perQuestion?.find(p => p.queId === inspectedQueId.value) || null
})

function openInspector(queId: number) {
  inspectedQueId.value = queId
  const existing = savedBookmarksMap[queId]
  inspectorTag.value = existing?.mistakeTag || 'Conceptual'
  inspectorNote.value = existing?.note || ''
  inspectorSavedMsg.value = ''
  lensKeywordQuery.value = ''
  lensNotice.value = ''
  lensNeedsManualOpen.value = false
  inspectorOpen.value = true
}

async function saveInspectorToNotebook() {
  if (!attempt.value || !inspectedQuestion.value) return
  savingInspectorBookmark.value = true
  inspectorSavedMsg.value = ''
  try {
    const q = inspectedQuestion.value
    await $fetch('/api/notebook', {
      method: 'POST',
      body: {
        testId: attempt.value.testId,
        queId: q.queId,
        section: q.section,
        secQueId: q.secQueId,
        assetKeys: getAssetFilenames(q),
        mistakeTag: inspectorTag.value,
        note: inspectorNote.value,
      },
    })
    savedBookmarksMap[q.queId] = {
      mistakeTag: inspectorTag.value,
      note: inspectorNote.value,
    }
    inspectorSavedMsg.value = 'Saved to Revision Notebook ✓'
  }
  finally {
    savingInspectorBookmark.value = false
  }
}

async function exportGlassScorecard() {
  if (!scorecardExportRef.value) return
  exportingScorecard.value = true
  try {
    const dataUrl = await toPng(scorecardExportRef.value, {
      cacheBust: true,
      pixelRatio: 2,
      backgroundColor: glassMode.value === 'light' ? '#eef4fb' : '#060913',
    })
    const link = document.createElement('a')
    link.download = `mockingbird-scorecard-${attempt.value?.id.slice(0, 8) || 'export'}.png`
    link.href = dataUrl
    link.click()
  }
  finally {
    exportingScorecard.value = false
  }
}

const scorePotentialChartOption = computed(() => {
  const currentAnalytics = analytics.value
  const pots = currentAnalytics?.scorePotential || []
  const currentScore = Number.isFinite(currentAnalytics?.score) ? currentAnalytics.score : 0
  return {
    backgroundColor: 'transparent',
    tooltip: { trigger: 'axis' },
    legend: { top: 0, textStyle: { color: chartTextColor.value } },
    grid: { left: 42, right: 20, top: 36, bottom: 28 },
    xAxis: {
      type: 'category',
      data: ['Current', ...pots.map(p => `-${p.reductionPercent}% Errors`)],
      axisLabel: { color: chartTextColor.value },
    },
    yAxis: {
      type: 'value',
      axisLabel: { color: chartTextColor.value },
      splitLine: { lineStyle: { color: 'rgba(148,163,184,0.16)' } },
    },
    series: [
      {
        name: 'Fix to Correct',
        type: 'bar',
        data: [currentScore, ...pots.map(p => p.potentialScore)],
        itemStyle: { color: '#34d399', borderRadius: [8, 8, 0, 0] },
      },
      {
        name: 'Avoid Negative Only',
        type: 'bar',
        data: [currentScore, ...pots.map(p => p.noNegativeScore)],
        itemStyle: { color: '#38bdf8', borderRadius: [8, 8, 0, 0] },
      },
    ],
  }
})

const timeQualityChartOption = computed(() => {
  const tq = analytics.value?.timeQuality
  if (!tq) return {}
  return {
    backgroundColor: 'transparent',
    tooltip: { trigger: 'item' },
    legend: { bottom: 0, textStyle: { color: chartTextColor.value } },
    series: [
      {
        name: 'Time Quality (sec)',
        type: 'pie',
        radius: ['42%', '70%'],
        center: ['50%', '45%'],
        label: { show: false },
        data: [
          { name: 'Correct Qs', value: tq.correctTimeSec, itemStyle: { color: '#34d399' } },
          { name: 'Incorrect Qs', value: tq.incorrectTimeSec, itemStyle: { color: '#f43f5e' } },
          { name: 'Unattempted Qs', value: tq.unattemptedTimeSec, itemStyle: { color: '#94a3b8' } },
        ],
      },
    ],
  }
})

const phaseBreakdownChartOption = computed(() => {
  const phases = analytics.value?.phaseBreakdown || []
  return {
    backgroundColor: 'transparent',
    tooltip: { trigger: 'axis' },
    legend: { top: 0, textStyle: { color: chartTextColor.value } },
    grid: { left: 42, right: 42, top: 36, bottom: 28 },
    xAxis: {
      type: 'category',
      data: phases.map(p => p.label),
      axisLabel: { color: chartTextColor.value, fontSize: 11 },
    },
    yAxis: [
      {
        type: 'value',
        name: 'Mins',
        axisLabel: { color: chartTextColor.value },
        splitLine: { lineStyle: { color: 'rgba(148,163,184,0.16)' } },
      },
      {
        type: 'value',
        name: 'Acc %',
        min: 0,
        max: 100,
        axisLabel: { color: chartTextColor.value },
        splitLine: { show: false },
      },
    ],
    series: [
      {
        name: 'Time (mins)',
        type: 'bar',
        data: phases.map(p => Math.round((p.timeSpentSec / 60) * 10) / 10),
        itemStyle: { color: '#818cf8', borderRadius: [6, 6, 0, 0] },
      },
      {
        name: 'Accuracy %',
        type: 'line',
        yAxisIndex: 1,
        smooth: true,
        data: phases.map(p => p.accuracy),
        itemStyle: { color: '#34d399' },
        lineStyle: { width: 3 },
      },
    ],
  }
})

const peerDistributionChartOption = computed(() => {
  const rawScores = attempt.value?.peerBenchmarks?.peerScores || []
  const maxM = Math.max(100, analytics.value?.maxMarks || 300)
  const step = maxM > 200 ? 50 : 25
  const bins: Array<{ label: string, count: number, isOwn: boolean }> = []
  const userScore = Number.isFinite(analytics.value?.score) ? analytics.value.score : 0
  const effectiveScores = rawScores.length > 0 ? rawScores : (analytics.value ? [userScore] : [])

  if (userScore < 0 || effectiveScores.some(s => s < 0)) {
    bins.push({
      label: '< 0',
      count: effectiveScores.filter(s => s < 0).length,
      isOwn: userScore < 0,
    })
  }

  for (let start = 0; start < maxM; start += step) {
    const end = Math.min(maxM, start + step)
    const count = effectiveScores.filter(s => s >= start && (end === maxM ? s <= end : s < end)).length
    const isOwn = userScore >= start && (end === maxM ? userScore <= end : userScore < end)
    bins.push({ label: `${start}-${end}`, count, isOwn })
  }

  return {
    backgroundColor: 'transparent',
    tooltip: { trigger: 'axis' },
    grid: { left: 36, right: 16, top: 20, bottom: 32 },
    xAxis: { type: 'category', data: bins.map(b => b.label), axisLabel: { color: chartTextColor.value, fontSize: 11, interval: 0, rotate: bins.length > 7 ? 20 : 0 } },
    yAxis: { type: 'value', minInterval: 1, axisLabel: { color: chartTextColor.value }, splitLine: { lineStyle: { color: 'rgba(148,163,184,0.16)' } } },
    series: [{
      name: 'Attempts',
      type: 'bar',
      data: bins.map(b => ({
        value: b.count,
        itemStyle: {
          color: b.isOwn ? '#34d399' : '#64748b',
          borderRadius: [6, 6, 0, 0],
        },
      })),
    }],
  }
})

const subjectBucketChartOption = computed(() => {
  const subjects = availableSubjects.value
  const counts = subjects.map((sub) => {
    const ideal = getSliderIdealTime(sub)
    let perfect = 0
    let overtime = 0
    let wasted = 0
    let confused = 0
    for (const q of allQuestionsList.value) {
      if (q.subject !== sub || q.result.status === 'notConsidered') continue
      const t = q.timeSpent || 0
      if (q.result.status === 'correct' || q.result.status === 'partial' || q.result.status === 'bonus' || q.result.status === 'dropped') {
        if (t <= ideal) perfect++
        else overtime++
      }
      else if (q.result.status === 'incorrect') wasted++
      else if (t > 0) confused++
    }
    return { perfect, overtime, wasted, confused }
  })

  return {
    backgroundColor: 'transparent',
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    legend: { top: 0, textStyle: { color: chartTextColor.value } },
    grid: { left: 38, right: 16, top: 36, bottom: 28 },
    xAxis: { type: 'category', data: subjects, axisLabel: { color: chartTextColor.value } },
    yAxis: { type: 'value', axisLabel: { color: chartTextColor.value }, splitLine: { lineStyle: { color: 'rgba(148,163,184,0.16)' } } },
    series: [
      { name: 'Perfect', type: 'bar', stack: 'b', data: counts.map(c => c.perfect), itemStyle: { color: '#34d399' } },
      { name: 'Overtime', type: 'bar', stack: 'b', data: counts.map(c => c.overtime), itemStyle: { color: '#f59e0b' } },
      { name: 'Wasted', type: 'bar', stack: 'b', data: counts.map(c => c.wasted), itemStyle: { color: '#f43f5e' } },
      { name: 'Confused', type: 'bar', stack: 'b', data: counts.map(c => c.confused), itemStyle: { color: '#8b5cf6' } },
    ],
  }
})

const pacingTrajectoryChartOption = computed(() => {
  const logs = testResultJsonData.value?.testLogs || []
  const rawDur = testResultJsonData.value?.testConfig?.testDurationInSeconds
  const durSec = typeof rawDur === 'number' && Number.isFinite(rawDur) && rawDur > 0 ? rawDur : 10800
  const totalMins = Math.max(30, Math.round(durSec / 60))
  const rawStarted = logs.find(l => l.type === 'testStarted')?.testTime
  const startedRemaining = typeof rawStarted === 'number' && Number.isFinite(rawStarted) ? rawStarted : durSec

  // Determine final saved elapsed minute (or fallback last touch/visit) for each answered question
  const finalSavedMin = new Map<number, number>()
  const lastVisitedMin = new Map<number, number>()
  for (const log of logs) {
    const qId = Number(log.current?.queId)
    if (!Number.isFinite(qId) || qId <= 0 || typeof log.testTime !== 'number' || !Number.isFinite(log.testTime)) continue
    const elapsedMin = Math.max(0, Math.min(totalMins, Math.round((startedRemaining - log.testTime) / 60)))
    if (log.type === 'currentQuestion') {
      lastVisitedMin.set(qId, elapsedMin)
    }
    else if (log.type === 'answerSaved' || log.type === 'currentAnswer') {
      finalSavedMin.set(qId, elapsedMin)
    }
  }

  const events: Array<{ min: number, marks: number }> = []
  for (const q of allQuestionsList.value) {
    if (q.result.status === 'notConsidered') continue
    if (q.status === 'answered' || q.status === 'markedAnswered') {
      const qId = Number(q.queId)
      const min = finalSavedMin.get(qId) ?? lastVisitedMin.get(qId) ?? 0
      const marks = Number.isFinite(q.result.marks) ? q.result.marks : 0
      events.push({ min, marks })
    }
  }
  events.sort((a, b) => a.min - b.min)

  const checkpoints: number[] = []
  for (let m = 0; m <= totalMins; m += 15) checkpoints.push(m)
  if (checkpoints[checkpoints.length - 1] !== totalMins) checkpoints.push(totalMins)

  const scoreSeries: number[] = []
  const countSeries: number[] = []
  for (const cp of checkpoints) {
    let cumScore = 0
    let cumCount = 0
    for (const ev of events) {
      if (ev.min <= cp) {
        cumScore += ev.marks
        cumCount++
      }
    }
    scoreSeries.push(Math.round(cumScore * 10) / 10)
    countSeries.push(cumCount)
  }

  return {
    backgroundColor: 'transparent',
    tooltip: { trigger: 'axis' },
    legend: { top: 0, textStyle: { color: chartTextColor.value } },
    grid: { left: 42, right: 42, top: 36, bottom: 28 },
    xAxis: { type: 'category', data: checkpoints.map(m => `${m}m`), axisLabel: { color: chartTextColor.value, fontSize: 11 } },
    yAxis: [
      { type: 'value', name: 'Score', nameTextStyle: { color: chartTextColor.value }, axisLabel: { color: chartTextColor.value }, splitLine: { lineStyle: { color: 'rgba(148,163,184,0.16)' } } },
      { type: 'value', name: 'Qs', nameTextStyle: { color: chartTextColor.value }, minInterval: 1, axisLabel: { color: chartTextColor.value }, splitLine: { show: false } },
    ],
    series: [
      { name: 'Cumulative Score', type: 'line', smooth: true, data: scoreSeries, itemStyle: { color: '#34d399' }, lineStyle: { width: 3 } },
      { name: 'Solved Count', type: 'line', yAxisIndex: 1, smooth: true, data: countSeries, itemStyle: { color: '#38bdf8' }, lineStyle: { width: 2, type: 'dashed' } },
    ],
  }
})

const peerSubjectTimeChartOption = computed(() => {
  const subs = analytics.value?.subjectBreakdown || []
  return {
    backgroundColor: 'transparent',
    tooltip: { trigger: 'axis' },
    legend: { top: 0, textStyle: { color: chartTextColor.value } },
    grid: { left: 42, right: 16, top: 36, bottom: 28 },
    xAxis: { type: 'category', data: subs.map(s => s.subject), axisLabel: { color: chartTextColor.value } },
    yAxis: { type: 'value', name: 'Mins', axisLabel: { color: chartTextColor.value }, splitLine: { lineStyle: { color: 'rgba(148,163,184,0.16)' } } },
    series: [
      {
        name: 'Your Time',
        type: 'bar',
        data: subs.map(s => Math.round((s.timeSpentSec / 60) * 10) / 10),
        itemStyle: { color: '#38bdf8', borderRadius: [6, 6, 0, 0] },
      },
      {
        name: 'Peer Avg Time',
        type: 'bar',
        data: subs.map((s) => {
          const b = getSubjectBenchmark(s.subject)
          return b ? Math.round((b.avgTimeSec / 60) * 10) / 10 : Math.round((s.timeSpentSec / 60) * 10) / 10
        }),
        itemStyle: { color: '#94a3b8', borderRadius: [6, 6, 0, 0] },
      },
    ],
  }
})

function statusBadgeClass(status: string) {
  if (status === 'correct' || status === 'bonus' || status === 'dropped') return 'bg-emerald-500/20 text-emerald-300'
  if (status === 'incorrect') return 'bg-rose-500/20 text-rose-300'
  if (status === 'partial') return 'bg-amber-500/20 text-amber-300'
  return 'bg-slate-500/20 text-slate-300'
}

function formatAnswer(val: QuestionAnswer): string {
  if (val === null || val === undefined || val === '') return '—'
  if (Array.isArray(val)) return val.join(', ')
  if (typeof val === 'object') return JSON.stringify(val)
  return String(val)
}

function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds || 0))
  const m = Math.floor(s / 60)
  const rem = s % 60
  return m > 0 ? `${m}m ${rem}s` : `${rem}s`
}

function getAssetFilenames(q: TestResultQuestionData): string[] {
  const manifest = attempt.value?.assetManifest || {}
  return manifest[`${q.section}:${q.secQueId}`] || manifest[`${q.section}:${q.oriQueId}`] || []
}

function buildChartsAndScoreCards(data: TestResultJsonOutput, testId: string, manifest: Record<string, string[]>) {
  const questionsMap: Record<number | string, TestResultQuestionData> = {}
  const imgUrlsMap: QuestionsImageUrls = {}

  for (const subjectData of Object.values(data.testResultData)) {
    for (const sectionData of Object.values(subjectData)) {
      for (const q of Object.values(sectionData)) {
        questionsMap[q.queId] = q
        const files = manifest[`${q.section}:${q.secQueId}`] || manifest[`${q.section}:${q.oriQueId}`] || []
        imgUrlsMap[q.queId] = files.map(f => `/api/asset/${testId}/${encodeURIComponent(f)}`)
      }
    }
  }
  testResultQuestionsData.value = questionsMap

  const currentResultsID = useCbtResultsCurrentID()
  currentResultsID.value = 1
  const resultsImgUrls = useCbtResultsTestQuestionsImgUrls()
  resultsImgUrls.value[1] = imgUrlsMap

  const summary: TestSectionSummary = {
    answered: 0,
    notAnswered: 0,
    notVisited: 0,
    marked: 0,
    markedAnswered: 0,
  }
  for (const row of data.testSummary || []) {
    summary.answered += row.answered || 0
    summary.notAnswered += row.notAnswered || 0
    summary.notVisited += row.notVisited || 0
    summary.marked += row.marked || 0
    summary.markedAnswered += row.markedAnswered || 0
  }
  chartDataState.testQuestionsSummary = [
    { name: 'Answered', value: summary.answered, itemStyle: { color: '#00cc00' } },
    { name: 'Not Answered', value: summary.notAnswered, itemStyle: { color: '#FF0000' } },
    { name: 'Not Visited', value: summary.notVisited, itemStyle: { color: '#BDBDBD' } },
    { name: 'Marked for Review', value: summary.marked, itemStyle: { color: '#8F00FF' } },
    { name: 'Marked for Review & Answered', value: summary.markedAnswered, itemStyle: { color: '#00BABA' } },
  ]

  const timeBySection: Array<{ value: number, name: string }> = []
  for (const subjectData of Object.values(data.testResultData)) {
    for (const [section, sectionData] of Object.entries(subjectData)) {
      const secTime = Object.values(sectionData).reduce((acc, q) => acc + (q.timeSpent || 0), 0)
      timeBySection.push({ value: secTime, name: section })
    }
  }
  chartDataState.timeSpentPerSection = timeBySection

  const colors: Record<QuestionResult['status'], string> = {
    correct: '#00CC00',
    incorrect: '#FF0000',
    partial: '#FDDD60',
    dropped: '#FF8A45',
    bonus: '#58D9F9',
    notAnswered: '#BDBDBD',
    notConsidered: '#BDBDBD',
  }
  const byStatus: Record<string, { count: number, marks: number, sections: Record<string, { count: number, marks: number }> }> = {}
  for (const subjectData of Object.values(data.testResultData)) {
    for (const [section, sectionData] of Object.entries(subjectData)) {
      for (const q of Object.values(sectionData)) {
        if (!q.result || q.result.status === 'notConsidered') continue
        byStatus[q.result.status] ??= { count: 0, marks: 0, sections: {} }
        const bucket = byStatus[q.result.status]!
        bucket.count++
        bucket.marks += q.result.marks
        bucket.sections[section] ??= { count: 0, marks: 0 }
        bucket.sections[section]!.count++
        bucket.sections[section]!.marks += q.result.marks
      }
    }
  }
  chartDataState.testResultSummary = Object.entries(byStatus).map(([status, val]) => ({
    name: utilKeyToLabel(status),
    value: val.count,
    marks: val.marks,
    sections: val.sections,
    itemStyle: { color: colors[status as QuestionResult['status']] },
  }))

  const testLogs = data.testLogs || []
  const rawStart = testLogs.find(l => l.type === 'testStarted')?.testTime
  const startTime = typeof rawStart === 'number' && Number.isFinite(rawStart)
    ? rawStart
    : (data.testConfig.testDurationInSeconds || 10800)
  const rawFinish = [...testLogs].reverse().find(l => l.type === 'testFinished')?.testTime
  const finishTime = typeof rawFinish === 'number' && Number.isFinite(rawFinish) ? rawFinish : 0
  const currentLogs = testLogs
    .filter(l =>
      l.type === 'currentQuestion'
      && l.current?.queId != null
      && typeof l.testTime === 'number'
      && Number.isFinite(l.testTime)
      && Boolean(questionsMap[l.current.queId]),
    )
    .map(l => ({
      queId: l.current.queId,
      startTime: Math.max(0, Math.round((Math.abs(startTime - l.testTime) / 60) * 100) / 100),
    }))

  const seriesByStatus: Record<QuestionResult['status'], Array<{ value: [Numberish, string], symbol?: 'roundRect', itemStyle?: { color: string } }>> = {
    correct: [],
    incorrect: [],
    partial: [],
    dropped: [],
    bonus: [],
    notAnswered: [],
    notConsidered: [],
  }

  let lastQueId = 0
  let lastStartTime = 0
  let lastStatus: QuestionResult['status'] | null = null
  let lastArr: typeof seriesByStatus.correct = []
  const symbolItemStyle = { color: '#0ff' }

  currentLogs.forEach((entry, idx) => {
    const q = questionsMap[entry.queId]
    if (!q) return
    const status = q.result.status
    const arr = seriesByStatus[status]

    if (idx === 0) {
      arr.push({ value: [lastStartTime, String(lastQueId)] })
      arr.push({ value: [entry.startTime, String(entry.queId)], symbol: 'roundRect', itemStyle: symbolItemStyle })
    }
    else if (lastStatus === status) {
      arr.push({ value: [entry.startTime, String(lastQueId)], symbol: 'roundRect', itemStyle: symbolItemStyle })
      arr.push({ value: [entry.startTime, String(entry.queId)], symbol: 'roundRect', itemStyle: symbolItemStyle })
    }
    else {
      lastArr.push({ value: [entry.startTime, String(lastQueId)], symbol: 'roundRect', itemStyle: symbolItemStyle })
      lastArr.push({ value: ['-', String(lastQueId)] })
      if (arr.length > 0) arr.push({ value: ['-', String(entry.queId)] })
      arr.push({ value: [entry.startTime, String(lastQueId)] })
      arr.push({ value: [entry.startTime, String(entry.queId)], symbol: 'roundRect', itemStyle: symbolItemStyle })
    }

    lastStatus = status
    lastQueId = entry.queId
    lastStartTime = entry.startTime
    lastArr = arr
  })

  if (lastArr.length > 0) {
    const endMin = Math.max(lastStartTime, Math.round((Math.abs(startTime - finishTime) / 60) * 100) / 100)
    lastArr.push({
      value: [endMin, String(lastQueId)],
      symbol: 'roundRect',
      itemStyle: symbolItemStyle,
    })
    lastArr.push({ value: ['-', String(lastQueId)] })
  }

  const legendData: string[] = []
  const series: LineSeriesOption[] = []
  for (const [status, sData] of Object.entries(seriesByStatus)) {
    if (sData.length === 0) continue
    const name = utilKeyToLabel(status)
    const color = chartColors.resultStatus[status as QuestionResult['status']]
    series.push({
      name,
      type: 'line',
      step: 'start',
      symbol: 'none',
      symbolSize: 5,
      itemStyle: { color },
      lineStyle: { color, width: 3 },
      data: sData,
    })
    legendData.push(name)
  }

  chartDataState.testJourney = {
    legendData,
    yAxisData: ['0'].concat(Object.keys(questionsMap)),
    series,
  }

  const cards: ScoreCardData[] = []
  for (const [subject, subjectData] of Object.entries(data.testResultData)) {
    const card: ScoreCardData = {
      title: subject,
      marks: { correct: 0, partial: 0, incorrect: 0, bonus: 0, dropped: 0 },
      marksObtained: 0,
      maxMarks: 0,
      accuracy: { count: 0, denominator: 0 },
      timeSpent: 0,
      testDuration: data.testConfig.testDurationInSeconds,
      questionsAttempted: 0,
      totalQuestions: 0,
    }
    for (const sectionData of Object.values(subjectData)) {
      for (const q of Object.values(sectionData)) {
        if (q.result.status === 'notConsidered') continue
        card.timeSpent += q.timeSpent || 0
        card.maxMarks += q.marks.max ?? q.marks.cm
        card.totalQuestions++
        if (q.status === 'answered' || q.status === 'markedAnswered') card.questionsAttempted++
        if (q.result.status !== 'notAnswered') {
          card.marks[q.result.status] += q.result.marks
          if (q.result.status === 'correct' || q.result.status === 'partial') {
            card.accuracy.count += q.result.accuracyNumerator
            card.accuracy.denominator++
          }
          else if (q.result.status === 'incorrect') {
            card.accuracy.denominator++
          }
        }
      }
    }
    card.marksObtained = Object.values(card.marks).reduce((a, b) => a + b, 0)
    cards.push(card)
  }

  const overall: ScoreCardData = {
    title: 'Test Overall',
    marks: { correct: 0, partial: 0, incorrect: 0, bonus: 0, dropped: 0 },
    marksObtained: 0,
    maxMarks: 0,
    accuracy: { count: 0, denominator: 0 },
    timeSpent: 0,
    testDuration: data.testConfig.testDurationInSeconds,
    questionsAttempted: 0,
    totalQuestions: 0,
  }
  for (const c of cards) {
    overall.maxMarks += c.maxMarks
    overall.marksObtained += c.marksObtained
    overall.questionsAttempted += c.questionsAttempted
    overall.totalQuestions += c.totalQuestions
    overall.timeSpent += c.timeSpent
    overall.accuracy.count += c.accuracy.count
    overall.accuracy.denominator += c.accuracy.denominator
    overall.marks.correct += c.marks.correct
    overall.marks.partial += c.marks.partial
    overall.marks.incorrect += c.marks.incorrect
    overall.marks.bonus += c.marks.bonus
    overall.marks.dropped += c.marks.dropped
  }

  scoreCardsData.value = [overall, ...cards]
  showChart.value = true
}

onMounted(async () => {
  loadIdealTimes()
  idealTimeSliders.Chemistry = idealTimes.value.Chemistry
  idealTimeSliders.Physics = idealTimes.value.Physics
  idealTimeSliders.Mathematics = idealTimes.value.Mathematics

  loading.value = true
  try {
    const res = await $fetch<AttemptDetailResponse>(`/api/attempts/${attemptId.value}`)
    attempt.value = res
    for (const [k, v] of Object.entries(res.existingBookmarks || {})) {
      savedBookmarksMap[Number(k)] = { mistakeTag: v.mistakeTag, note: v.note }
    }
    buildChartsAndScoreCards(res.attemptJson, res.testId, res.assetManifest)
  }
  catch (err: unknown) {
    const fetchErr = err as { data?: { statusMessage?: string, message?: string }, statusMessage?: string }
    loadError.value = fetchErr?.data?.statusMessage || fetchErr?.data?.message || fetchErr?.statusMessage || 'Failed to load analysis.'
  }
  finally {
    loading.value = false
  }
})
</script>
