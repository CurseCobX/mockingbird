<template>
  <div class="flex flex-col grow min-h-0 overflow-y-auto px-3 sm:px-6 pb-12 pt-2">
    <div v-if="loading" class="m-auto flex flex-col items-center gap-3 py-16">
      <Icon name="mdi:loading" size="2.4rem" class="animate-spin text-emerald-400" />
      <span class="text-sm lg-text-muted">Loading Quizrr+ analysis &amp; peer benchmarks...</span>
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
      <div v-show="activeTab === 'overview'" class="space-y-5">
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
              <div class="flex items-center justify-between">
                <span class="font-bold text-base lg-text-primary">{{ sub.subject }}</span>
                <span class="text-sm font-extrabold text-emerald-400">{{ sub.score }} / {{ sub.maxMarks }}</span>
              </div>
              <div class="flex justify-between text-xs lg-text-secondary">
                <span>Accuracy: <strong class="text-cyan-400">{{ sub.accuracy }}%</strong></span>
                <span>Attempted: {{ sub.attemptRate }}%</span>
                <span>{{ formatDuration(sub.timeSpentSec) }}</span>
              </div>
              <div class="text-xs lg-text-muted">
                ✓ {{ sub.correct }} Correct · ✗ {{ sub.incorrect }} Wrong · ○ {{ sub.unattempted }} Unattempted
              </div>
            </div>
          </div>
        </div>

        <!-- Reused pdf2cbt ScoreCards & ECharts Panels -->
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
            />
          </div>
        </div>
      </div>

      <!-- TAB 2: Score Potential & Interactive What-If Simulator -->
      <div v-show="activeTab === 'potential'" class="space-y-5">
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

      <!-- TAB 3: Attempt Analysis (4 Quizrr Buckets + Ideal-Time Sliders) -->
      <div v-show="activeTab === 'attempts'" class="space-y-5">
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
      </div>

      <!-- TAB 4: Time & Stamina Analysis -->
      <div v-show="activeTab === 'time'" class="space-y-5">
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
      <div v-show="activeTab === 'journey'" class="space-y-5">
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
      <div v-show="activeTab === 'questions'" class="space-y-4">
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

            <!-- Mistake Tag + Save to Revision Notebook + 1-Click Search on Google -->
            <div class="rounded-2xl bg-white/5 border border-white/15 p-4 space-y-3">
              <div class="flex items-center justify-between">
                <span class="text-sm font-bold lg-text-primary">Save to Revision Notebook</span>
                <a
                  :href="googleSearchUrlForQuestion(inspectedQuestion)"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="lg-pill px-3 py-1.5 text-xs font-bold text-cyan-300 bg-cyan-500/15 hover:bg-cyan-500/25 flex items-center gap-1.5"
                >
                  <Icon name="mdi:google" size="0.95rem" />
                  <span>Search on Google</span>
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
import type { QuizrrAnalyticsPayload } from '../../../server/utils/grading'

interface AttemptDetailResponse {
  id: string
  testId: string
  testTitle: string
  score: number
  maxMarks: number
  accuracy: number
  attemptJson: TestResultJsonOutput
  analyticsJson: QuizrrAnalyticsPayload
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
  }
  existingBookmarks: Record<number, { id: string, mistakeTag: string, note: string }>
}

const TABS = [
  { id: 'overview', label: 'Overview & Peer Benchmarks', icon: 'material-symbols:bar-chart-4-bars-rounded' },
  { id: 'potential', label: 'Score Potential & What-If', icon: 'mdi:trending-up' },
  { id: 'attempts', label: 'Attempt Analysis', icon: 'mdi:quadrant-chart' },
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

function googleSearchUrlForQuestion(q: TestResultQuestionData): string {
  const query = `JEE ${q.subject} ${q.section} ${inspectorNote.value ? inspectorNote.value.slice(0, 70) : attempt.value?.testTitle || ''}`
  return `https://www.google.com/search?q=${encodeURIComponent(query)}`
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
  const pots = analytics.value?.scorePotential || []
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
        data: [analytics.value.score, ...pots.map(p => p.potentialScore)],
        itemStyle: { color: '#34d399', borderRadius: [8, 8, 0, 0] },
      },
      {
        name: 'Avoid Negative Only',
        type: 'bar',
        data: [analytics.value.score, ...pots.map(p => p.noNegativeScore)],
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
  const startTime = testLogs.find(l => l.type === 'testStarted')?.testTime ?? data.testConfig.testDurationInSeconds
  const finishTime = [...testLogs].reverse().find(l => l.type === 'testFinished')?.testTime ?? 0
  const currentLogs = testLogs
    .filter(l => l.type === 'currentQuestion')
    .map(l => ({
      queId: l.current.queId,
      startTime: Math.round((Math.abs(startTime - l.testTime) / 60) * 100) / 100,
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
    lastArr.push({
      value: [Math.round((Math.abs(startTime - finishTime) / 60) * 100) / 100, String(lastQueId)],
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
