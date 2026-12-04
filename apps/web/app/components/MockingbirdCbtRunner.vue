<template>
  <div
    class="mockingbird-cbt-root flex flex-col box-border light min-h-dvh max-h-dvh overflow-hidden"
    :class="[
      `theme-${activeTheme}`,
      { 'pride-bg-animated': activeTheme === 'gay_ui' },
      { 'apple-glass-backdrop': activeTheme === 'apple_glass' },
    ]"
    style="padding-top: env(safe-area-inset-top);
      padding-right: env(safe-area-inset-right);
      padding-bottom: env(safe-area-inset-bottom);
      padding-left: env(safe-area-inset-left);"
    :style="pageCssVars"
    @contextmenu.prevent
  >
    <!-- Pride Mode Save & Next Sparkle/Confetti Burst -->
    <div
      v-if="activeTheme === 'gay_ui' && showPrideSparkle"
      class="pointer-events-none fixed inset-0 z-50 overflow-hidden"
    >
      <span
        v-for="particle in PRIDE_PARTICLES"
        :key="particle.id"
        class="pride-sparkle"
        :style="{
          left: particle.x,
          top: particle.y,
          backgroundColor: particle.color,
          animationDelay: particle.delay,
          '--dx': particle.dx,
          '--dy': particle.dy,
        }"
      />
    </div>

    <!-- Pre-Test Apple iOS 26 Liquid Glass Lobby -->
    <div
      v-if="runnerPhase === 'lobby'"
      class="relative flex flex-col grow min-h-0 overflow-y-auto px-4 py-8 sm:py-12 lobby-ambient-bg text-slate-900"
    >
      <div class="pointer-events-none fixed inset-0 overflow-hidden">
        <div class="absolute -top-24 -left-20 size-[30rem] rounded-full bg-sky-300/35 blur-[100px]" />
        <div class="absolute top-1/3 -right-24 size-[28rem] rounded-full bg-indigo-300/30 blur-[100px]" />
        <div class="absolute -bottom-24 left-1/3 size-[26rem] rounded-full bg-emerald-300/25 blur-[100px]" />
      </div>

      <div class="relative z-10 mx-auto w-full max-w-4xl space-y-6">
        <div class="ios26-glass-card rounded-[2rem] p-6 sm:p-9 space-y-6">
          <!-- Header -->
          <div class="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 border-b border-slate-900/10 pb-5">
            <div>
              <div class="inline-flex items-center gap-2 rounded-full bg-white/60 border border-white/80 px-3 py-1 text-xs font-semibold text-slate-700 shadow-xs">
                <Icon :name="isRetest ? 'mdi:target' : 'line-md:computer'" size="0.95rem" class="text-indigo-600" />
                <span>{{ isRetest ? 'Mini Error Retest Lobby' : 'Pre-Test CBT Lobby' }}</span>
              </div>
              <h1 class="mt-3 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                {{ testTitle }}
              </h1>
              <p class="mt-1 text-sm text-slate-600">
                {{ totalQuestionsCount }} Questions · {{ Math.round(durationSec / 60) }} Minutes · Authenticated Server Session
              </p>
            </div>
            <div class="flex items-center gap-2">
              <NuxtLink :to="isRetest ? '/notebook' : '/dashboard'">
                <button
                  type="button"
                  class="rounded-full bg-white/70 hover:bg-white border border-white/90 px-4 py-2 text-xs font-semibold text-slate-800 shadow-xs transition"
                >
                  ← Back
                </button>
              </NuxtLink>
            </div>
          </div>

          <!-- Resume Draft Banner if localStorage draft exists -->
          <div
            v-if="savedDraft"
            class="rounded-[1.35rem] bg-amber-500/15 border border-amber-500/35 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
          >
            <div>
              <div class="text-sm font-bold text-amber-950 flex items-center gap-1.5">
                <Icon name="mdi:history" size="1.1rem" />
                <span>In-Progress Attempt Found ({{ utilSecondsToTime(savedDraft.remainingSeconds, 'mmm:ss') }} left)</span>
              </div>
              <p class="text-xs text-amber-900/80 mt-0.5">
                Auto-saved {{ new Date(savedDraft.savedAt).toLocaleString() }}. Resume right where you left off.
              </p>
            </div>
            <div class="flex gap-2 shrink-0">
              <button
                type="button"
                class="rounded-full bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 text-xs font-bold shadow-sm transition"
                @click="resumeSavedDraft()"
              >
                Resume Attempt
              </button>
              <button
                type="button"
                class="rounded-full bg-white/70 hover:bg-white text-slate-800 border border-slate-300 px-3 py-2 text-xs font-semibold transition"
                @click="discardSavedDraft()"
              >
                Discard
              </button>
            </div>
          </div>

          <!-- Test Specs Grid -->
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div class="ios26-subpill rounded-[1.25rem] p-3.5">
              <div class="text-[11px] uppercase tracking-wider text-slate-500 font-semibold">Candidate</div>
              <div class="mt-0.5 text-sm font-bold text-slate-900 truncate">{{ candidateName }}</div>
            </div>
            <div class="ios26-subpill rounded-[1.25rem] p-3.5">
              <div class="text-[11px] uppercase tracking-wider text-slate-500 font-semibold">Duration</div>
              <div class="mt-0.5 text-sm font-bold text-slate-900">{{ Math.round(durationSec / 60) }} mins</div>
            </div>
            <div class="ios26-subpill rounded-[1.25rem] p-3.5">
              <div class="text-[11px] uppercase tracking-wider text-slate-500 font-semibold">Questions</div>
              <div class="mt-0.5 text-sm font-bold text-slate-900">{{ totalQuestionsCount }} Qs</div>
            </div>
            <div class="ios26-subpill rounded-[1.25rem] p-3.5">
              <div class="text-[11px] uppercase tracking-wider text-slate-500 font-semibold">Sections</div>
              <div class="mt-0.5 text-sm font-bold text-slate-900">{{ testSectionsList.length }}</div>
            </div>
          </div>

          <!-- 3-Theme Picker (Defaults to NTA Classic) -->
          <div class="space-y-3">
            <div class="flex items-center justify-between">
              <h2 class="text-sm font-bold uppercase tracking-wider text-slate-700">
                Choose CBT Interface Theme (Switchable Mid-Test)
              </h2>
              <span class="text-xs text-slate-500">Saved to profile</span>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                v-for="opt in THEME_OPTIONS"
                :key="opt.id"
                type="button"
                class="text-left rounded-[1.35rem] p-4 border transition-all cursor-pointer"
                :class="activeTheme === opt.id
                  ? 'bg-white/90 border-indigo-500 ring-2 ring-indigo-500/35 shadow-lg scale-[1.01]'
                  : 'bg-white/45 border-white/70 hover:bg-white/70'"
                @click="selectTheme(opt.id)"
              >
                <div class="flex items-center justify-between">
                  <span class="font-bold text-sm text-slate-900">{{ opt.label }}</span>
                  <span
                    class="size-4 rounded-full border border-slate-300 shrink-0"
                    :style="{ background: opt.swatch }"
                  />
                </div>
                <p class="mt-1.5 text-xs text-slate-600 leading-relaxed">{{ opt.description }}</p>
              </button>
            </div>
          </div>

          <!-- Quick Settings & Layout JSON Import -->
          <div class="ios26-subpill rounded-[1.35rem] p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div class="text-xs text-slate-700">
              <span class="font-bold">Layout &amp; Timer Controls:</span>
              Zoom {{ appSettings.pages.testInterface.size }}% ·
              Offset {{ uiSettings.mainLayout.offsetTestDurationInSeconds }}s ·
              Numbering: {{ currentTestState.questionsNumberingOrderType }}
            </div>
            <div class="flex flex-wrap gap-2">
              <button
                type="button"
                class="rounded-full bg-white/80 hover:bg-white border border-slate-300 px-3.5 py-1.5 text-xs font-semibold text-slate-800 transition"
                @click="hiddenSettingsVisibility = true"
              >
                Configure Layout / Import JSON
              </button>
              <button
                v-if="!isRetest && testState.parsedTestInstructions"
                type="button"
                class="rounded-full bg-white/80 hover:bg-white border border-slate-300 px-3.5 py-1.5 text-xs font-semibold text-slate-800 transition"
                @click="runnerPhase = 'instructions'"
              >
                Read NTA Instructions
              </button>
            </div>
          </div>

          <!-- Launch CTA -->
          <div class="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
            <div class="space-y-1">
              <p class="text-xs text-slate-600">
                Your answers, navigation events, and time spent are auto-saved locally every 15 seconds and graded strictly server-side on submit.
              </p>
              <p
                v-if="assetPreloadStats.total > 0"
                class="text-[11px] font-semibold"
                :class="assetPreloadStats.loaded >= assetPreloadStats.total ? 'text-emerald-700' : 'text-sky-700'"
              >
                <span v-if="assetPreloadStats.loaded >= assetPreloadStats.total">
                  All {{ assetPreloadStats.total }} question images preloaded in memory (instant switching ready).
                </span>
                <span v-else>
                  Preloading question images in background: {{ assetPreloadStats.loaded }} / {{ assetPreloadStats.total }} ready...
                </span>
              </p>
            </div>
            <button
              type="button"
              class="w-full sm:w-auto shrink-0 rounded-full bg-slate-900 hover:bg-slate-800 text-white font-bold px-8 py-3.5 text-sm shadow-xl transition cursor-pointer"
              @click="launchFreshTest()"
            >
              {{ savedDraft ? 'Start Fresh Attempt' : 'Start Test Now →' }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Instructions Panel (Optional Pre-Test Step) -->
    <div
      v-else-if="runnerPhase === 'instructions'"
      class="flex max-w-full max-h-dvh min-h-dvh select-none bg-white text-black"
    >
      <CbtTestInstructionsPanel
        v-if="testState.parsedTestInstructions"
        class="grow"
        :parsed-test-instructions="testState.parsedTestInstructions"
        :disable-btn="false"
        @start-test="startTest()"
      />
      <div
        class="flex flex-col gap-6 flex-none border-l-2 border-black p-4"
        :style="{ width: `${uiSettings.questionPalette.width || 15}%` }"
      >
        <CbtInterfaceProfileDetails
          v-model:show-hidden-settings="hiddenSettingsVisibility"
          class="flex-initial"
          :profile-settings="uiSettings.profile"
          :is-for-instructions-panel="true"
        />
        <BaseButton
          variant="outline"
          label="← Back to Lobby"
          @click="runnerPhase = 'lobby'"
        />
      </div>
    </div>

    <!-- Active CBT Interface (3 Switchable Themes Without Losing State) -->
    <div
      v-else-if="runnerPhase === 'test'"
      v-show="!submitState.isSubmitBtnClicked
        && !submitState.isSubmitting
        && !submitState.isSubmitted
        && !submitState.unableToSave"
      class="flex flex-col max-w-full max-h-dvh min-h-dvh select-none relative"
      :class="activeTheme === 'apple_glass' ? 'p-2 sm:p-3 gap-2' : activeTheme === 'gay_ui' ? 'p-2 sm:p-3 gap-2' : ''"
    >
      <!-- Pride Mode Rainbow Countdown Progress Bar -->
      <div
        v-if="activeTheme === 'gay_ui'"
        class="w-full h-2 rounded-full overflow-hidden bg-white/30 border border-white/60 shrink-0 shadow-sm"
      >
        <div
          class="h-full pride-progress-fill transition-all duration-500"
          :style="{ width: `${countdownProgressPercent}%` }"
        />
      </div>

      <!-- Top Header + Profile -->
      <div
        class="flex shrink-0"
        :class="activeTheme === 'apple_glass'
          ? 'ios26-glass-surface rounded-[1.35rem] overflow-hidden'
          : activeTheme === 'gay_ui'
            ? 'pride-glass-surface rounded-[1.35rem] overflow-hidden'
            : ''"
      >
        <div
          class="flex flex-col shrink-0"
          :style="{ width: `${100 - (isQuestionPalleteCollapsed ? 0 : (uiSettings.questionPalette.width || 24))}%` }"
        >
          <div
            v-if="uiSettings.mainLayout.testTotalHeaderHeight"
            class="flex py-1 shrink-0 items-center gap-2 pr-2"
            :class="activeTheme === 'nta' ? 'bg-gray-100' : 'bg-white/55 backdrop-blur-md'"
            :style="{ minHeight: `${uiSettings.mainLayout.testTotalHeaderHeight}rem` }"
          >
            <div
              class="flex ml-3 sm:ml-6 gap-2 items-center primary-theme rounded-md"
              data-id="test_total_summary"
            >
              <span class="px-3 py-0.5 font-semibold truncate max-w-48 sm:max-w-xs">{{ testSettings.testName }}</span>
              <CbtInterfaceSectionSummaryTooltip
                :section-name="testSettings.testName"
                :question-status-list="activeQuestionStatusList"
                :ques-icons="uiSettings.questionPalette.quesIcons"
                :total-summary="testTotalSummary"
                data-id-selector="test_total_summary"
                icon-class="cursor-pointer text-xl!"
              />
            </div>

            <!-- Compact Mid-Test 3-Theme Switcher -->
            <div
              class="flex items-center gap-1 rounded-full px-1.5 py-0.5 border border-black/15 bg-white/80 shadow-xs ml-2"
              title="Switch CBT Theme Mid-Test"
            >
              <button
                v-for="opt in THEME_OPTIONS"
                :key="opt.id"
                type="button"
                class="px-2 py-0.5 rounded-full text-[11px] font-bold transition cursor-pointer"
                :class="activeTheme === opt.id
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-700 hover:bg-slate-200/70'"
                @click="selectTheme(opt.id)"
              >
                {{ opt.shortLabel }}
              </button>
            </div>

            <div class="flex gap-1.5 items-center ml-auto">
              <BaseButton
                v-if="!isRetest && testState.parsedTestInstructions"
                label="Instructions"
                variant="link"
                size="sm"
                class="text-black!"
                icon-name="material-symbols:text-snippet-outline-rounded"
                icon-size="1.2rem"
                :disabled="isTestPaused"
                @click="showTestInstructionsDialog = true"
              />
              <BaseButton
                v-if="uiSettings.mainLayout.showQuestionPaperBtn"
                label="Question Paper"
                variant="link"
                size="sm"
                class="text-black!"
                icon-name="prime:file"
                icon-size="1.2rem"
                :disabled="isTestPaused"
                @click="questionPaperDialogState.openDialog = true"
              />
              <BaseButton
                label="Layout"
                variant="link"
                size="sm"
                class="text-black!"
                icon-name="material-symbols:settings"
                icon-size="1.2rem"
                @click="hiddenSettingsVisibility = true"
              />
            </div>
          </div>

          <div
            class="flex justify-between items-center px-3 py-1 shrink-0"
            :class="activeTheme === 'nta' ? '' : 'bg-white/40'"
          >
            <span class="text-[11px] text-slate-600 font-medium">
              {{ lastDraftSavedLabel }}
            </span>
            <span
              class="flex ml-auto items-center font-bold"
              :class="activeTheme === 'apple_glass'
                ? 'ios26-timer-pill px-3.5 py-1 rounded-full text-slate-900 text-sm'
                : activeTheme === 'gay_ui'
                  ? 'pride-timer-pill px-3.5 py-1 rounded-full text-slate-950 text-sm'
                  : ''"
            >
              Time Left:&nbsp;&nbsp;{{ testTimeLeftWithOffsetDurationString }}
            </span>
          </div>

          <CbtInterfaceQuestionPaperDialog
            v-if="questionPaperDialogState.openDialog"
            v-model="questionPaperDialogState.openDialog"
            v-model:img-width-size="questionPaperDialogState.imgWidthSize"
            :questions-numbering-order-type="currentTestState.questionsNumberingOrderType"
            :sections-instructions-data="sectionsInstructionsData"
          />
          <CbtInterfaceTestInstructionsDialog
            v-if="testState.parsedTestInstructions && showTestInstructionsDialog"
            v-model="showTestInstructionsDialog"
            :parsed-test-instructions="testState.parsedTestInstructions"
          />
          <CbtInterfaceSectionsContainer
            :test-sections-list="testSectionsList"
            :question-status-list="activeQuestionStatusList"
            :test-sections-summary="testSectionsSummary"
            :current-section="currentTestState.section"
            @section-change="changeCurrentQuestion('sectionBtn', null, $event)"
          />
        </div>
        <CbtInterfaceProfileDetails
          v-if="!isQuestionPalleteCollapsed"
          v-model:show-hidden-settings="hiddenSettingsVisibility"
          :profile-settings="uiSettings.profile"
        />
      </div>

      <!-- Main Body: Question Panel + Palette Drawer -->
      <div
        class="flex grow overflow-hidden min-h-0"
        :class="activeTheme === 'nta' ? '' : 'gap-2 sm:gap-3'"
      >
        <!-- Left: Question Panel -->
        <div
          class="flex flex-col relative grow min-h-0 overflow-hidden"
          :class="activeTheme === 'apple_glass'
            ? 'ios26-question-card rounded-[1.35rem]'
            : activeTheme === 'gay_ui'
              ? 'pride-question-card rounded-[1.35rem]'
              : ''"
          :style="{
            width: `${100 - (isQuestionPalleteCollapsed ? 0 : uiSettings.questionPalette.width)}%`,
          }"
        >
          <div
            v-if="uiSettings.mainLayout.showQuestionType || uiSettings.mainLayout.showMarkingScheme"
            class="flex px-3 py-1 bg-white text-black shrink-0"
          >
            <span
              v-if="uiSettings.mainLayout.showQuestionType"
              class="flex items-center font-medium"
              :style="{ fontSize: `${uiSettings.mainLayout.questionTypeFontSize}rem` }"
            >
              Question Type: {{ cropperSectionsData[currentTestState.section]?.[currentTestState.question]?.type?.toUpperCase() || '' }}
            </span>
            <div
              v-if="uiSettings.mainLayout.showMarkingScheme"
              class="flex items-center ml-auto divide-x-2 divide-slate-500"
              :style="{ fontSize: `${uiSettings.mainLayout.markingSchemeFontSize}rem` }"
            >
              <span class="px-2">
                Correct:&nbsp;
                <span class="text-green-700 font-semibold">
                  +{{ cropperSectionsData?.[currentTestState.section]?.[currentTestState.question]?.marks?.cm }}
                </span>
              </span>
              <span
                v-if="cropperSectionsData?.[currentTestState.section]?.[currentTestState.question]?.type === 'msq'"
                class="px-2"
              >
                Partial:&nbsp;
                <span class="text-orange-700 font-semibold">
                  +{{ cropperSectionsData?.[currentTestState.section]?.[currentTestState.question]?.marks?.pm }}
                </span>
              </span>
              <span class="px-2">
                Incorrect:&nbsp;
                <span class="text-red-700 font-semibold">
                  {{ cropperSectionsData?.[currentTestState.section]?.[currentTestState.question]?.marks?.im }}
                </span>
              </span>
            </div>
          </div>

          <div
            v-if="uiSettings.mainLayout.sectionHeaderAndQuesPanelDividerHeight"
            class="block shrink-0 primary-theme"
            :style="{ height: `${uiSettings.mainLayout.sectionHeaderAndQuesPanelDividerHeight}rem` }"
          />

          <div class="flex px-3 py-1 mt-px border-y-2 gap-3 border-gray-300 bg-white text-black shrink-0">
            <span
              class="flex items-center font-semibold"
              :style="{ fontSize: `${uiSettings.mainLayout.questionNumFontSize}rem` }"
            >
              Question No.
              {{
                currentTestState.questionsNumberingOrderType === 'cumulative'
                  ? currentTestState.queId
                  : currentTestState.questionsNumberingOrderType === 'section-wise'
                    ? testQuestionsData.get(currentTestState.queId)?.secQueId
                    : currentTestState.question
              }}
            </span>
            <span
              v-if="uiSettings.mainLayout.showQuestionTimeSpent"
              class="pl-3 border-l-[1.5px] border-black"
              :style="{ fontSize: `${uiSettings.mainLayout.questionTimeSpentFontSize}rem` }"
            >
              {{ questionTimeSpentString }}
            </span>
          </div>

          <!-- Keep PNG question container pure white & high-contrast across all 3 themes -->
          <div class="flex flex-col grow min-h-0 bg-white text-black">
            <CbtInterfaceQuestionPanel
              :is-question-pallete-collapsed="isQuestionPalleteCollapsed"
              :cropper-sections-data="cropperSectionsData"
              :sections-instructions-data="sectionsInstructionsData"
            />
          </div>

          <div
            class="flex absolute py-3 cursor-pointer right-0 top-1/2 z-10 bg-black rounded-l-md"
            @click="isQuestionPalleteCollapsed = !isQuestionPalleteCollapsed"
          >
            <Icon
              name="material-symbols:arrow-back-ios-new-rounded"
              class="text-xl text-white"
              :class="{ '-scale-x-100': !isQuestionPalleteCollapsed }"
            />
          </div>
        </div>

        <!-- Right: Palette Drawer -->
        <div
          class="flex flex-col shrink-0 overflow-hidden"
          :class="[
            { hidden: isQuestionPalleteCollapsed },
            activeTheme === 'apple_glass'
              ? 'ios26-glass-surface rounded-[1.35rem]'
              : activeTheme === 'gay_ui'
                ? 'pride-glass-surface rounded-[1.35rem]'
                : 'border-black border-y-2 border-l-2 bg-white',
          ]"
          :style="{ width: `${uiSettings.questionPalette.width}%` }"
        >
          <div class="grid grid-cols-2 gap-2 p-2.5">
            <div
              v-for="item in activeQuestionStatusList"
              :key="item.key"
              class="flex gap-2 items-center"
              :class="{ 'col-span-2': item.colSpan2 }"
            >
              <span
                class="flex shrink-0 bg-image"
                :class="item.key"
                :style="{ fontSize: `${uiSettings.questionPalette.quesIcons[item.key].summaryIconSize}rem` }"
              >
                <span
                  class="flex justify-center items-center text-base w-full h-full"
                  :style="{ fontSize: `${uiSettings.questionPalette.quesIcons[item.key].summaryNumberTextFontSize}rem` }"
                >
                  {{ testSectionsSummary.get(currentTestState.section)?.value?.[item.key] }}
                </span>
              </span>
              <span
                class="block content-center text-wrap text-xs sm:text-sm font-medium"
                :style="{ fontSize: `${uiSettings.questionPalette.quesIcons[item.key].summaryLabelFontSize}rem` }"
              >
                {{ item.label }}
              </span>
            </div>
          </div>

          <div
            v-if="uiSettings.questionPalette.sectionTextFontSize"
            class="block shrink-0 py-2 pl-3 primary-theme font-semibold"
            :style="{ fontSize: `${uiSettings.questionPalette.sectionTextFontSize}rem` }"
          >
            {{ currentTestState.section }}
          </div>

          <div
            class="flex flex-col grow overflow-y-auto overflow-x-hidden w-full py-3 pl-4 pr-2"
            :class="activeTheme === 'nta' ? 'secondary-theme' : 'bg-white/35'"
          >
            <div
              class="flex flex-wrap content-start"
              :style="{
                columnGap: uiSettings.questionPalette.columnsGap + 'rem',
                rowGap: uiSettings.questionPalette.rowsGap + 'rem',
              }"
            >
              <span
                v-for="question in testSectionsData[currentTestState.section]"
                :key="question.secQueId"
                class="flex shrink-0 cursor-pointer bg-image bg-size transition-transform hover:scale-105"
                :class="[
                  question.status,
                  question.queId === currentTestState.queId ? 'ring-2 ring-slate-900 ring-offset-1 rounded-sm' : '',
                ]"
                @click="changeCurrentQuestion('palette', question.queId)"
              >
                <span class="flex justify-center items-center w-full h-full">
                  {{
                    currentTestState.questionsNumberingOrderType === 'cumulative'
                      ? question.queId
                      : currentTestState.questionsNumberingOrderType === 'section-wise'
                        ? question.secQueId
                        : question.que
                  }}
                </span>
              </span>
            </div>
            <div class="h-1 w-full" />
          </div>
        </div>
      </div>

      <!-- Bottom Action Bar -->
      <div
        class="flex w-full shrink-0"
        :class="activeTheme === 'apple_glass'
          ? 'ios26-glass-surface rounded-[1.35rem] overflow-hidden'
          : activeTheme === 'gay_ui'
            ? 'pride-glass-surface rounded-[1.35rem] overflow-hidden'
            : 'border-y-2 border-slate-400 bg-white'"
      >
        <div class="flex pb-3 pt-2.5 grow justify-between px-3 flex-wrap gap-2">
          <div class="flex gap-2">
            <BaseButton
              label="Mark for Review & Next"
              class="h-10 px-4 rounded-md primary-theme-btn-hover bg-white border border-slate-400 transition"
              @click="changeCurrentQuestion('mfr')"
            />
            <BaseButton
              label="Clear Response"
              class="h-10 px-4 rounded-md primary-theme-btn-hover bg-white border border-slate-400 transition"
              @click="saveCurrentAnswer('clear')"
            />
          </div>
          <div class="flex gap-2">
            <BaseButton
              class="h-10 px-4 rounded-md primary-theme-btn-hover bg-white border border-slate-400 transition"
              :class="{ hidden: currentTestState.queId === 1 }"
              label="Previous"
              @click="changeCurrentQuestion('previous')"
            />
            <BaseButton
              class="h-10 px-5 rounded-md primary-theme-btn border border-slate-400 transition"
              label="Save & Next"
              @click="onSaveAndNext()"
            />
          </div>
        </div>
        <div
          class="flex shrink-0 items-center justify-center pb-3 pt-2.5 border-l-2 border-slate-400/50"
          :class="activeTheme === 'nta' ? 'secondary-theme' : 'bg-white/40'"
          :style="{ width: `${uiSettings.questionPalette.width}%` }"
        >
          <BaseButton
            class="mx-auto h-10 px-6 rounded-md primary-theme-btn border border-slate-400 transition"
            label="Submit"
            @click="submitState.isSubmitBtnClicked = true"
          />
        </div>
      </div>
    </div>

    <!-- Enhanced Layout, Zoom, Timer Offset & pdf2cbt.settings.json Drawer -->
    <UiSheet v-model:open="hiddenSettingsVisibility">
      <UiSheetContent side="right" class="w-full sm:max-w-md">
        <UiSheetHeader class="p-3 pb-1">
          <UiSheetTitle class="mx-auto text-xl">
            CBT Layout &amp; Settings
          </UiSheetTitle>
        </UiSheetHeader>
        <UiScrollArea class="h-[calc(100dvh-5rem)] w-full px-3">
          <div class="space-y-4 pb-8">
            <UiCard class="py-3">
              <UiCardHeader>
                <UiCardTitle class="text-sm">Layout Settings JSON Import / Export</UiCardTitle>
              </UiCardHeader>
              <UiCardContent class="flex gap-2 flex-wrap">
                <label class="inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-semibold cursor-pointer hover:bg-white/5">
                  <Icon name="prime:download" size="1rem" />
                  <span>Import JSON</span>
                  <input type="file" accept="application/json,.json" class="hidden" @change="importSettingsJson">
                </label>
                <BaseButton
                  size="sm"
                  variant="outline"
                  label="Export Settings"
                  icon-name="prime:upload"
                  @click="exportSettingsJson()"
                />
                <BaseButton
                  size="sm"
                  variant="destructive"
                  label="Reset"
                  @click="resetSettings()"
                />
              </UiCardContent>
            </UiCard>

            <UiCard class="py-3">
              <UiCardHeader>
                <UiCardTitle class="text-sm">Question Zoom &amp; Max Width</UiCardTitle>
              </UiCardHeader>
              <UiCardContent class="space-y-3">
                <div>
                  <UiLabel class="text-xs">Page Zoom Size (%)</UiLabel>
                  <BaseInputNumber
                    v-model="appSettings.pages.testInterface.size"
                    :min="50"
                    :max="250"
                    :step="5"
                  />
                </div>
                <div>
                  <UiLabel class="text-xs">Image Max Width (Palette Open %)</UiLabel>
                  <BaseInputNumber
                    v-model="uiSettings.questionPanel.questionImgMaxWidth.maxWidthWhenQuestionPaletteOpened"
                    :min="10"
                    :max="100"
                    :step="5"
                  />
                </div>
                <div>
                  <UiLabel class="text-xs">Image Max Width (Palette Closed %)</UiLabel>
                  <BaseInputNumber
                    v-model="uiSettings.questionPanel.questionImgMaxWidth.maxWidthWhenQuestionPaletteClosed"
                    :min="10"
                    :max="100"
                    :step="5"
                  />
                </div>
              </UiCardContent>
            </UiCard>

            <UiCard class="py-3">
              <UiCardHeader>
                <UiCardTitle class="text-sm">Timer &amp; Layout Controls</UiCardTitle>
              </UiCardHeader>
              <UiCardContent class="space-y-3 text-xs">
                <div>
                  <UiLabel class="text-xs">Timer Offset (seconds)</UiLabel>
                  <BaseInputNumber
                    v-model="uiSettings.mainLayout.offsetTestDurationInSeconds"
                    :min="-3600"
                    :max="3600"
                    :step="30"
                  />
                </div>
                <div>
                  <UiLabel class="text-xs">Time Format</UiLabel>
                  <select
                    v-model="testSettings.timeFormat"
                    class="mt-1 w-full rounded-md border bg-background px-2.5 py-1.5 text-xs"
                  >
                    <option value="mmm:ss">mmm:ss</option>
                    <option value="hh:mm:ss">hh:mm:ss</option>
                  </select>
                </div>
                <div>
                  <UiLabel class="text-xs">Question Numbering</UiLabel>
                  <select
                    v-model="currentTestState.questionsNumberingOrderType"
                    class="mt-1 w-full rounded-md border bg-background px-2.5 py-1.5 text-xs"
                  >
                    <option value="original">Original</option>
                    <option value="cumulative">Cumulative</option>
                    <option value="section-wise">Section-wise</option>
                  </select>
                </div>
                <label class="flex items-center justify-between">
                  <span>Show Question Type</span>
                  <UiSwitch v-model="uiSettings.mainLayout.showQuestionType" />
                </label>
                <label class="flex items-center justify-between">
                  <span>Show Marking Scheme</span>
                  <UiSwitch v-model="uiSettings.mainLayout.showMarkingScheme" />
                </label>
                <label class="flex items-center justify-between">
                  <span>Show Question Time Spent</span>
                  <UiSwitch v-model="uiSettings.mainLayout.showQuestionTimeSpent" />
                </label>
                <label class="flex items-center justify-between">
                  <span>Show Question Paper Button</span>
                  <UiSwitch v-model="uiSettings.mainLayout.showQuestionPaperBtn" />
                </label>
                <label class="flex items-center justify-between">
                  <span>Save Questions Like Real Exams</span>
                  <UiSwitch v-model="testSettings.saveQuestionsLikeRealExams" />
                </label>
                <label class="flex items-center justify-between">
                  <span>Allow Pause Button</span>
                  <UiSwitch v-model="testSettings.showPauseBtn" />
                </label>
                <label class="flex items-center justify-between">
                  <span>Disable Mouse Wheel Scroll</span>
                  <UiSwitch v-model="uiSettings.mainLayout.disableMouseWheel" />
                </label>
              </UiCardContent>
            </UiCard>

            <div v-if="testSettings.showPauseBtn && runnerPhase === 'test'" class="flex justify-center">
              <BaseButton
                label="Pause Test"
                :disabled="currentTestState.testStatus !== 'ongoing'"
                variant="help"
                icon-name="mdi:stopwatch-pause-outline"
                @click="pauseTestHandler()"
              />
            </div>
          </div>
        </UiScrollArea>
      </UiSheetContent>
    </UiSheet>

    <!-- Submit Confirmation / Submitting Overlay -->
    <div
      v-show="submitState.isSubmitBtnClicked
        || submitState.isSubmitting
        || submitState.isSubmitted
        || submitState.unableToSave"
      class="flex flex-col max-w-full max-h-dvh min-h-dvh light bg-white text-black"
    >
      <div
        v-show="submitState.isSubmitBtnClicked"
        class="grow flex flex-col px-8 pt-8 pb-6 overflow-y-auto"
      >
        <p class="text-lg font-semibold text-center">Test Summary</p>
        <table class="mt-4 border border-gray-300 divide-y divide-gray-300">
          <thead class="bg-gray-100">
            <tr class="divide-x divide-gray-300">
              <th class="p-2 font-semibold">Section Name</th>
              <th class="p-2 font-semibold">No. of Questions</th>
              <th class="p-2 font-semibold">Answered</th>
              <th class="p-2 font-semibold">Not Answered</th>
              <th class="p-2 font-semibold">Marked for Review</th>
              <th class="p-2 font-semibold">Marked for Review &amp; Answered</th>
              <th class="p-2 font-semibold">Not Visited</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-300 text-center">
            <tr
              v-for="(row, rowIndex) in testSummaryDataTable"
              :key="rowIndex"
              class="divide-x divide-gray-300"
            >
              <td
                v-for="(rowKey, rowKeyIndex) in testSummaryDataTableKeys"
                :key="rowKeyIndex"
                class="p-2"
              >
                {{ row[rowKey] }}
              </td>
            </tr>
          </tbody>
        </table>
        <div class="flex flex-col items-center mt-15 gap-5">
          <p class="text-lg text-center">
            Are you sure you want to submit the test?<br>
            Click 'Yes' to evaluate your attempt on the server.
          </p>
          <div class="flex gap-10">
            <BaseButton
              label="Yes"
              class="h-10 rounded-none primary-theme-btn border border-slate-400"
              :disabled="currentTestState.testStatus !== 'ongoing' && submitState.isSubmitting"
              @click="submitTest(false)"
            />
            <BaseButton
              label="No"
              class="h-10 rounded-none primary-theme-btn border border-slate-400"
              @click="submitState.isSubmitBtnClicked = false"
            />
          </div>
        </div>
      </div>

      <div v-if="submitState.isSubmitting" class="flex m-auto p-6">
        <p class="text-xl font-semibold text-center">
          Evaluating answers &amp; computing deep performance telemetry on server...
        </p>
      </div>

      <div v-if="submitState.isSubmitted && !submitState.unableToSave" class="flex m-auto p-6">
        <p class="text-2xl font-semibold text-center">
          Submitted &amp; graded!<br><br>
          Redirecting to Dashboard...
        </p>
      </div>

      <div v-if="submitState.unableToSave" class="flex flex-col m-auto gap-4 p-6 text-center">
        <p class="text-xl font-semibold text-red-600">
          {{ submitError || 'Failed to submit attempt to server.' }}
        </p>
        <div class="flex gap-3 justify-center">
          <BaseButton label="Retry Submit" @click="submitTest(false)" />
          <BaseButton variant="outline" label="Back to Test" @click="submitState.unableToSave = false" />
        </div>
      </div>
    </div>

    <UiDialog :open="isTestPaused">
      <UiDialogContent non-closable>
        <UiDialogHeader>
          <UiDialogTitle>Test is Paused</UiDialogTitle>
        </UiDialogHeader>
        <span class="font-semibold mx-auto">You have paused the test.</span>
        <UiDialogFooter>
          <BaseButton
            class="mx-auto"
            label="Resume Test"
            icon-name="mdi:stopwatch-play-outline"
            @click="resumePausedTestHandler"
          />
        </UiDialogFooter>
      </UiDialogContent>
    </UiDialog>
  </div>
</template>

<script lang="ts" setup>
import '#layers/shared/app/assets/css/cbt-interface.css'
import { CbtUseState } from '#layers/shared/shared/enums'
import { MIME_TYPE } from '#layers/shared/shared/constants'

export type MockingbirdCbtTheme = 'nta' | 'apple_glass' | 'gay_ui'

export interface RunnerSubmissionData {
  testData: TestInterfaceJsonOutput['testData']
  testLogs: TestLog[]
  testSummary: TestSummaryDataTableRow[]
  startedAt: number
  finishedAt: number
  testConfig: TestInterfaceJsonOutput['testConfig']
}

const props = defineProps<{
  draftStorageKey: string
  testTitle: string
  durationSec: number
  pdfFileHash?: string
  rawTestData: CropperOutputData
  rawTestConfig?: Partial<TestInterfaceJsonOutput['testConfig']>
  assetManifest: Record<string, string[]>
  testIdForAssets?: string
  directAssetUrlsByQueId?: QuestionsImageUrls
  isRetest?: boolean
  onSubmitAttempt: (payload: RunnerSubmissionData) => Promise<void>
}>()

const { session, refreshSession } = useMockingbirdSession()
const appSettings = useAppSettings()
const { uiSettings, defaultUiSettings, testSettings, defaultTestSettings } = useCbtSettings()
const iconUrls = useCbtInterfaceIcons()
const testLogger = useCbtLogger(true)

const {
  testSectionsList,
  cropperSectionsData,
  testSectionsData,
  testQuestionsData,
  testSectionsSummary,
  currentTestState,
  testQuestionsUrls,
} = useCbtTestData()

useCreateSectionsSummary(testSectionsData, testSectionsSummary)

const {
  startCountdown,
  pauseCountdown,
  resumeCountdown,
  stopCountdown,
} = useCbtCountdownTimer()

const SETTINGS_STORAGE_KEY = 'mockingbird:cbt-settings'

const THEME_OPTIONS: Array<{
  id: MockingbirdCbtTheme
  label: string
  shortLabel: string
  description: string
  swatch: string
}> = [
  {
    id: 'nta',
    label: 'NTA Classic',
    shortLabel: 'NTA',
    description: 'Authentic JEE Main NTA CBT layout and 5-state palette.',
    swatch: '#7d00b3',
  },
  {
    id: 'apple_glass',
    label: 'Apple Glass (iOS 26)',
    shortLabel: 'Glass',
    description: 'Floating frosted Liquid Glass timer pill, specular edge bevels, and concentric squircle cards.',
    swatch: 'linear-gradient(135deg, #38bdf8, #818cf8)',
  },
  {
    id: 'gay_ui',
    label: 'Gay UI (Pride Mode 🏳️‍🌈)',
    shortLabel: '🏳️‍🌈 Pride',
    description: 'Animated 6-stripe rainbow backdrop, Pride palette labels, rainbow timer bar & Save sparkles.',
    swatch: 'linear-gradient(90deg, #E40303, #FF8C00, #FFED00, #008026, #24408E, #732982)',
  },
]

const PRIDE_PARTICLES = [
  { id: 1, x: '68%', y: '86%', color: '#E40303', dx: '-90px', dy: '-140px', delay: '0ms' },
  { id: 2, x: '72%', y: '88%', color: '#FF8C00', dx: '-30px', dy: '-170px', delay: '30ms' },
  { id: 3, x: '75%', y: '87%', color: '#FFED00', dx: '40px', dy: '-160px', delay: '50ms' },
  { id: 4, x: '78%', y: '86%', color: '#008026', dx: '95px', dy: '-135px', delay: '20ms' },
  { id: 5, x: '71%', y: '89%', color: '#24408E', dx: '-60px', dy: '-110px', delay: '40ms' },
  { id: 6, x: '76%', y: '89%', color: '#732982', dx: '70px', dy: '-115px', delay: '60ms' },
  { id: 7, x: '74%', y: '85%', color: '#FF8C00', dx: '10px', dy: '-190px', delay: '10ms' },
  { id: 8, x: '70%', y: '87%', color: '#FFED00', dx: '-110px', dy: '-90px', delay: '45ms' },
]

function normalizeTheme(raw?: string | null): MockingbirdCbtTheme {
  if (raw === 'apple_glass' || raw === 'gay_ui' || raw === 'nta') return raw
  return 'nta'
}

const activeTheme = ref<MockingbirdCbtTheme>(normalizeTheme(session.value?.user?.preferredCbtTheme))
const runnerPhase = ref<'lobby' | 'instructions' | 'test'>('lobby')
const startedAt = ref<number>(Date.now())
const lastDraftSavedAt = ref<number | null>(null)
const showPrideSparkle = ref(false)
let sparkleTimer: ReturnType<typeof setTimeout> | null = null

const hiddenSettingsVisibility = shallowRef(false)
const showTestInstructionsDialog = shallowRef(false)
const isQuestionPalleteCollapsed = shallowRef(false)
const isTestPaused = shallowRef(false)
const submitError = ref('')

const questionPaperDialogState = shallowReactive({
  openDialog: false,
  imgWidthSize: 100,
})

const submitState = shallowReactive({
  isSubmitBtnClicked: false,
  isSubmitting: false,
  isSubmitted: false,
  unableToSave: false,
})

const testState = reactive<TestState>({
  pdfFile: null,
  testImageBlobs: null,
  testConfig: {
    testName: '',
    testDurationInSeconds: 0,
    pdfFileHash: '',
    additionalData: {},
  },
  pdfCropperData: null,
  testAnswerKey: null,
  isSectionsDataLoaded: false,
  totalQuestions: 0,
  totalSections: 0,
  currentProcess: 'initial',
  preparingTestCurrentQuestion: 0,
  continueLastTest: false,
  instructionsData: null,
  instructionsTemplateData: null,
  parsedTestInstructions: null,
  isQImgBlobUrlsLoaded: false,
  isTestReady: false,
})

interface SavedDraftPayload {
  startedAt: number
  remainingSeconds: number
  savedAt: number
  currentTestState: CurrentTestState
  questions: Array<{
    queId: number
    section: string
    qKey: string
    status: QuestionStatus
    answer: QuestionAnswer
    timeSpent: number
  }>
  testLogs: TestLog[]
}

const savedDraft = ref<SavedDraftPayload | null>(null)

const candidateName = computed(() => session.value?.user?.name || session.value?.user?.email || 'Candidate')
const totalQuestionsCount = computed(() => testQuestionsData.value.size)

const testSummaryDataTableKeys: (keyof TestSummaryDataTableRow)[] = [
  'section', 'totalQuestions',
  'answered', 'notAnswered', 'marked', 'markedAnswered', 'notVisited',
]

const standardQuestionStatusList: {
  key: QuestionStatus
  label: string
  colSpan2?: boolean
}[] = [
  { key: 'answered', label: 'Answered' },
  { key: 'notAnswered', label: 'Not Answered' },
  { key: 'notVisited', label: 'Not Visited' },
  { key: 'marked', label: 'Marked for Review' },
  { key: 'markedAnswered', label: 'Answered & Marked for Review', colSpan2: true },
]

const prideQuestionStatusList: {
  key: QuestionStatus
  label: string
  colSpan2?: boolean
}[] = [
  { key: 'answered', label: 'Slayed ✨' },
  { key: 'notAnswered', label: 'Ghosting 👻' },
  { key: 'notVisited', label: 'Unbothered 🏳️‍🌈' },
  { key: 'marked', label: 'Questioning 🤔' },
  { key: 'markedAnswered', label: 'Serving & Reviewing 💅', colSpan2: true },
]

const activeQuestionStatusList = computed(() =>
  activeTheme.value === 'gay_ui' ? prideQuestionStatusList : standardQuestionStatusList,
)

const pageCssVars = computed(() => {
  const themes = uiSettings.value.themes
  const icons = uiSettings.value.questionPalette.quesIcons

  const primaryBg = activeTheme.value === 'apple_glass'
    ? '#0f172a'
    : activeTheme.value === 'gay_ui'
      ? '#6d28d9'
      : themes.primary.bgColor
  const primaryText = themes.primary.textColor
  const secondaryBg = activeTheme.value === 'apple_glass'
    ? 'rgba(255,255,255,0.5)'
    : activeTheme.value === 'gay_ui'
      ? 'rgba(255,255,255,0.45)'
      : themes.secondary.bgColor

  return {
    'color': themes.base.textColor,
    'background-color': activeTheme.value === 'nta' ? themes.base.bgColor : 'transparent',
    '--bg-primary-theme-color': primaryBg,
    '--text-primary-theme-color': primaryText,
    '--bg-secondary-theme-color': secondaryBg,
    '--text-secondary-theme-color': themes.secondary.textColor,
    '--bg-answered-image-url': `url("${iconUrls.value.answered}")`,
    '--bg-notAnswered-image-url': `url("${iconUrls.value.notAnswered}")`,
    '--bg-notVisited-image-url': `url("${iconUrls.value.notVisited}")`,
    '--bg-marked-image-url': `url("${iconUrls.value.marked}")`,
    '--bg-markedAnswered-image-url': `url("${iconUrls.value.markedAnswered}")`,
    '--text-answered-image-color': icons.answered.textColor,
    '--text-notAnswered-image-color': icons.notAnswered.textColor,
    '--text-notVisited-image-color': icons.notVisited.textColor,
    '--text-marked-image-color': icons.marked.textColor,
    '--text-markedAnswered-image-color': icons.markedAnswered.textColor,
    '--bg-answered-image-size': `${icons.answered.iconSize}rem`,
    '--bg-notAnswered-image-size': `${icons.notAnswered.iconSize}rem`,
    '--bg-notVisited-image-size': `${icons.notVisited.iconSize}rem`,
    '--bg-marked-image-size': `${icons.marked.iconSize}rem`,
    '--bg-markedAnswered-image-size': `${icons.markedAnswered.iconSize}rem`,
    '--text-answered-number-size': `${icons.answered.numberTextFontSize}rem`,
    '--text-notAnswered-number-size': `${icons.notAnswered.numberTextFontSize}rem`,
    '--text-notVisited-number-size': `${icons.notVisited.numberTextFontSize}rem`,
    '--text-marked-number-size': `${icons.marked.numberTextFontSize}rem`,
    '--text-markedAnswered-number-size': `${icons.markedAnswered.numberTextFontSize}rem`,
  }
})

const testTotalSummary = computed(() => {
  const total: TestSectionSummary = {
    answered: 0,
    notAnswered: 0,
    notVisited: 0,
    marked: 0,
    markedAnswered: 0,
  }
  for (const section of testSectionsSummary.value.values()) {
    total.answered += section.value.answered
    total.notAnswered += section.value.notAnswered
    total.notVisited += section.value.notVisited
    total.marked += section.value.marked
    total.markedAnswered += section.value.markedAnswered
  }
  return total
})

const testTimeLeftWithOffsetDurationString = computed(() => {
  const seconds = currentTestState.value.remainingSeconds ?? testSettings.value.durationInSeconds
  const timeFormat = testSettings.value.timeFormat
  const offset = uiSettings.value.mainLayout.offsetTestDurationInSeconds || 0
  return utilSecondsToTime(Math.max(0, seconds + offset), timeFormat)
})

const countdownProgressPercent = computed(() => {
  const dur = currentTestState.value.testDuration || props.durationSec || 1
  const rem = currentTestState.value.remainingSeconds ?? dur
  return Math.max(0, Math.min(100, Math.round((rem / dur) * 100)))
})

const lastDraftSavedLabel = computed(() => {
  if (!lastDraftSavedAt.value) return 'Auto-save active (15s)'
  return `Saved ${new Date(lastDraftSavedAt.value).toLocaleTimeString()}`
})

const questionTimeSpentString = computed(() => {
  let quesTimeSpentSeconds = 0
  if (currentTestState.value.testStatus === 'ongoing') {
    const remainingSeconds = currentTestState.value.remainingSeconds ?? 0
    const questionStartTime = currentTestState.value.currentQuestionStartTime
    const existingTimeSpent = testQuestionsData.value.get(currentTestState.value.queId)?.timeSpent || 0
    quesTimeSpentSeconds = existingTimeSpent + Math.max(0, questionStartTime - remainingSeconds)
  }
  return utilSecondsToTime(quesTimeSpentSeconds, 'mmm:ss')
})

const testSummaryDataTable = computed<TestSummaryDataTableRow[]>(() => {
  const data = []
  for (const sectionItem of testSectionsList.value) {
    const sectionName = sectionItem.name
    const totalQuestions = Object.keys(testSectionsData.value[sectionName] ?? {}).length
    const summary = testSectionsSummary.value.get(sectionName)?.value || {
      answered: 0,
      notAnswered: 0,
      marked: 0,
      markedAnswered: 0,
      notVisited: 0,
    }
    data.push({
      section: sectionName,
      totalQuestions,
      ...summary,
    })
  }
  return data
})

const sectionsInstructionsData = computed(() => {
  const data: Record<string, {
    instructions: CbtMakerInternalSectionInstructionsData['instructions']
    templateData: CbtInstructionsTemplateSectionData
  }> = {}

  const tplData = testState.instructionsTemplateData
  const instData = testState.instructionsData?.additionalData

  for (const subject of (tplData?.subjects || [])) {
    for (const section of subject.sections) {
      let instructions = instData?.[subject.name]?.sections?.[section.name]?.instructions
      if (!instructions?.type) instructions = { type: 'none' }
      data[section.name] = { instructions, templateData: section }
    }
  }
  return data
})

async function selectTheme(themeId: MockingbirdCbtTheme) {
  activeTheme.value = themeId
  try {
    await $fetch('/api/user/preferences', {
      method: 'PATCH',
      body: { preferredCbtTheme: themeId },
    })
    await refreshSession()
  }
  catch {}
}

function triggerPrideSparkle() {
  if (activeTheme.value !== 'gay_ui') return
  showPrideSparkle.value = false
  nextTick(() => {
    showPrideSparkle.value = true
    if (sparkleTimer) clearTimeout(sparkleTimer)
    sparkleTimer = setTimeout(() => {
      showPrideSparkle.value = false
    }, 750)
  })
}

function onSaveAndNext() {
  triggerPrideSparkle()
  changeCurrentQuestion('save&next')
}

function changeCurrentQuestion(
  via: AnswerSavedViaType,
  newQueId: number | null = null,
  newSection: string | null = null,
) {
  const { section: currentSection, queId: currentQueId } = currentTestState.value
  if (via === 'palette' && currentQueId === newQueId) return
  if (via === 'sectionBtn' && currentSection === newSection) return

  let answerSavedDetails: { prevStatus: QuestionStatus, prevAnswer: QuestionAnswer } | null = null

  if (runnerPhase.value === 'test') {
    if (via === 'save&next' || via === 'mfr' || via === 'previous') {
      const queIdDelta = via === 'previous' ? -1 : 1
      if (via !== 'previous') {
        answerSavedDetails = saveCurrentAnswer(via)
      }
      const newQuestionData = testQuestionsData.value.get(currentQueId + queIdDelta)
      if (newQuestionData) {
        newQueId = currentQueId + queIdDelta
        if (newQuestionData.section !== currentSection) {
          newSection = newQuestionData.section
        }
      }
    }
    else if (via === 'sectionBtn' && newSection !== null) {
      const newQuestionNum = currentTestState.value.sectionsPrevQuestion[newSection]!
      newQueId = testSectionsData.value[newSection]![newQuestionNum]!.queId
    }

    if (newQueId !== null) {
      if ((via === 'palette' || via === 'sectionBtn' || via === 'previous')
        && testSettings.value.saveQuestionsLikeRealExams) {
        answerSavedDetails = saveCurrentAnswer(via)
      }

      const currentQuestionData = testQuestionsData.value.get(currentQueId)
      const newQuestionData = testQuestionsData.value.get(newQueId)

      if (newQuestionData && currentQuestionData) {
        const currentRemainingTime = currentTestState.value.remainingSeconds
        const timeSpent = Math.max(0, currentTestState.value.currentQuestionStartTime - (currentRemainingTime ?? 0))
        currentQuestionData.timeSpent += timeSpent

        if (answerSavedDetails) {
          testLogger.answeredSaved(
            via as AnswerSavedViaType,
            answerSavedDetails.prevAnswer,
            answerSavedDetails.prevStatus,
          )
        }

        currentTestState.value.question = newQuestionData.que
        currentTestState.value.queId = newQueId
        currentTestState.value.currentQuestionStartTime = currentRemainingTime!
        currentTestState.value.currentAnswerBuffer = utilCloneJson(newQuestionData.answer)

        if (newQuestionData.status === 'notVisited') {
          newQuestionData.status = 'notAnswered'
        }
      }

      if (newSection !== null) {
        currentTestState.value.section = newSection
        const questionNum = testQuestionsData.value.get(currentQueId)?.que
        if (typeof questionNum === 'number') {
          currentTestState.value.sectionsPrevQuestion[currentSection] = questionNum
        }
      }

      testLogger.currentQuestion(via, currentQueId, newSection !== null ? currentSection : null)
      prioritizeNearbyQuestions(currentQueId)
      persistDraftToLocalStorage()
    }
  }
}

function saveCurrentAnswer(via: AnswerSavedViaType | 'clear') {
  const currentQueId = currentTestState.value.queId
  const currentQuestionData = testQuestionsData.value.get(currentQueId)
  const currentStatus = currentQuestionData?.status
  const saveQuestionsLikeRealExams = testSettings.value.saveQuestionsLikeRealExams
  let currentAnswer = currentTestState.value.currentAnswerBuffer
  const maybeClearedAnswer = currentAnswer

  let questionStatus: QuestionStatus
  if (via === 'clear') {
    questionStatus = 'notAnswered'
    currentAnswer = null
    currentTestState.value.currentAnswerBuffer = null
  }
  else if (via === 'mfr') {
    questionStatus = currentAnswer !== null ? 'markedAnswered' : 'marked'
  }
  else if (saveQuestionsLikeRealExams && currentStatus === 'marked') {
    questionStatus = currentAnswer !== null ? 'answered' : 'marked'
  }
  else if (saveQuestionsLikeRealExams && currentStatus === 'markedAnswered') {
    questionStatus = currentAnswer !== null ? 'markedAnswered' : 'notAnswered'
  }
  else {
    questionStatus = currentAnswer !== null ? 'answered' : 'notAnswered'
  }

  if (currentQuestionData) {
    const prevStatus = currentQuestionData.status
    const prevAnswer = currentQuestionData.answer
    currentQuestionData.answer = currentAnswer
    currentQuestionData.status = questionStatus

    if (via === 'clear') {
      testLogger.answerCleared(maybeClearedAnswer, prevStatus)
      persistDraftToLocalStorage()
    }
    else {
      return { prevAnswer, prevStatus }
    }
  }
  return null
}

function persistDraftToLocalStorage() {
  if (!import.meta.client || runnerPhase.value !== 'test' || submitState.isSubmitted) return

  try {
    const questions: SavedDraftPayload['questions'] = []
    for (const sectionItem of testSectionsList.value) {
      const secData = testSectionsData.value[sectionItem.name] || {}
      for (const [qKey, q] of Object.entries(secData)) {
        questions.push({
          queId: q.queId,
          section: sectionItem.name,
          qKey,
          status: q.status,
          answer: utilCloneJson(q.answer),
          timeSpent: q.timeSpent || 0,
        })
      }
    }

    const payload: SavedDraftPayload = {
      startedAt: startedAt.value,
      remainingSeconds: currentTestState.value.remainingSeconds ?? props.durationSec,
      savedAt: Date.now(),
      currentTestState: utilCloneJson(currentTestState.value),
      questions,
      testLogs: utilCloneJson(testLogger.getLogs()),
    }

    localStorage.setItem(props.draftStorageKey, JSON.stringify(payload))
    lastDraftSavedAt.value = payload.savedAt
  }
  catch {}
}

function loadDraftFromLocalStorage() {
  if (!import.meta.client) return
  try {
    const raw = localStorage.getItem(props.draftStorageKey)
    if (!raw) return
    const parsed = JSON.parse(raw) as SavedDraftPayload
    if (parsed && parsed.remainingSeconds > 0 && Array.isArray(parsed.questions) && parsed.questions.length > 0) {
      savedDraft.value = parsed
    }
  }
  catch {}
}

function clearDraftFromLocalStorage() {
  if (!import.meta.client) return
  try {
    localStorage.removeItem(props.draftStorageKey)
    savedDraft.value = null
  }
  catch {}
}

function resumeSavedDraft() {
  const draft = savedDraft.value
  if (!draft) return

  startedAt.value = draft.startedAt || Date.now()
  for (const item of draft.questions) {
    const q = testSectionsData.value[item.section]?.[item.qKey]
    if (q) {
      q.status = item.status
      q.answer = utilCloneJson(item.answer)
      q.timeSpent = item.timeSpent
    }
  }

  currentTestState.value = {
    ...currentTestState.value,
    ...draft.currentTestState,
    currentQuestionStartTime: draft.remainingSeconds,
    testStatus: 'ongoing',
  }

  testLogger.replaceLogsArray(draft.testLogs || [])
  testLogger.logTestState('testResumed')

  runnerPhase.value = 'test'
  testState.currentProcess = 'test-started'
  if (uiSettings.value.mainLayout.disableMouseWheel) {
    window.addEventListener('wheel', preventDefaultCallback, { passive: false })
  }
  startCountdown(draft.remainingSeconds)
}

function discardSavedDraft() {
  clearDraftFromLocalStorage()
}

function launchFreshTest() {
  clearDraftFromLocalStorage()
  startTest()
}

function startTest() {
  startedAt.value = Date.now()
  const testDuration = currentTestState.value.remainingSeconds ?? testSettings.value.durationInSeconds
  currentTestState.value.testStatus = 'ongoing'
  currentTestState.value.currentQuestionStartTime = testDuration

  const currentSection = currentTestState.value.section!
  const currentQuestion = currentTestState.value.question!
  if (testSectionsData.value[currentSection]?.[currentQuestion]) {
    testSectionsData.value[currentSection][currentQuestion].status = 'notAnswered'
  }
  testLogger.logTestState('testStarted')

  if (uiSettings.value.mainLayout.disableMouseWheel) {
    window.addEventListener('wheel', preventDefaultCallback, { passive: false })
  }

  runnerPhase.value = 'test'
  testState.currentProcess = 'test-started'
  startCountdown(testDuration)
  persistDraftToLocalStorage()
}

const pauseTestHandler = () => {
  pauseCountdown()
  isTestPaused.value = true
}

const resumePausedTestHandler = () => {
  resumeCountdown()
  isTestPaused.value = false
}

const preventDefaultCallback = (e: Event) => e.preventDefault()

watch(
  () => currentTestState.value.testStatus,
  (newStatus) => {
    if (newStatus === 'finished' && runnerPhase.value === 'test' && !submitState.isSubmitting && !submitState.isSubmitted) {
      submitTest(true)
    }
  },
)

function buildSubmissionPayload(): RunnerSubmissionData {
  const { testName, testDuration } = currentTestState.value
  const testConfig = utilCloneJson(testState.testConfig)
  testConfig.testName = testName
  testConfig.testDurationInSeconds = testDuration

  const testData: TestInterfaceJsonOutput['testData'] = {}
  for (const sectionItem of testSectionsList.value) {
    const { name: section, subject } = sectionItem
    testData[subject] ??= {}
    testData[subject][section] = {}

    for (const [question, testQuestionData] of Object.entries(testSectionsData.value[section] ?? {})) {
      const {
        marks,
        pdfData,
        answerOptionsCounterType: ogCounter,
      } = cropperSectionsData.value[section]![question]!

      const { queId, secQueId, type, status, answer, timeSpent, answerOptions } = testQuestionData
      const data: TestInterfaceQuestionData = {
        queId, secQueId, type, status, answer, timeSpent, answerOptions, marks, pdfData,
      }

      if (type === 'nat') delete data.answerOptions
      if (type !== 'msq') delete data.marks.pm
      if (ogCounter?.primary || ogCounter?.secondary) {
        data.answerOptionsCounterType = {
          ...(ogCounter.primary?.replace('default', '').trim() ? { primary: ogCounter.primary.replace('default', '').trim() } : {}),
          ...(type === 'msm' && ogCounter.secondary?.replace('default', '').trim() ? { secondary: ogCounter.secondary.replace('default', '').trim() } : {}),
        }
      }
      testData[subject][section][question] = data
    }
  }

  return {
    testConfig,
    testData,
    testSummary: testSummaryDataTable.value,
    testLogs: testLogger.getLogs(),
    startedAt: startedAt.value,
    finishedAt: Date.now(),
  }
}

async function submitTest(isAuto: boolean) {
  if (submitState.isSubmitting || submitState.isSubmitted) return
  submitState.isSubmitting = true
  submitState.isSubmitBtnClicked = false
  submitState.unableToSave = false
  submitError.value = ''
  stopCountdown(true)

  // Flush final pending answer if any
  const currentQueId = currentTestState.value.queId
  const currentQuestionData = testQuestionsData.value.get(currentQueId)
  if (currentQuestionData) {
    if (
      testSettings.value.saveQuestionsLikeRealExams
      && currentTestState.value.currentAnswerBuffer !== null
      && JSON.stringify(currentQuestionData.answer) !== JSON.stringify(currentTestState.value.currentAnswerBuffer)
    ) {
      const prevStatus = currentQuestionData.status
      const prevAnswer = currentQuestionData.answer
      currentQuestionData.answer = currentTestState.value.currentAnswerBuffer
      currentQuestionData.status = prevStatus === 'marked' || prevStatus === 'markedAnswered' ? 'markedAnswered' : 'answered'
      testLogger.answeredSaved('save&next', prevAnswer, prevStatus)
    }

    const currentRemainingTime = currentTestState.value.remainingSeconds
    const timeSpent = Math.max(0, currentTestState.value.currentQuestionStartTime - (currentRemainingTime ?? 0))
    currentQuestionData.timeSpent += timeSpent
  }

  try {
    await testLogger.logTestState('testFinished', isAuto ? 'Auto' : 'Manual')
  }
  catch {}

  window.removeEventListener('wheel', preventDefaultCallback)

  try {
    const payload = buildSubmissionPayload()
    await props.onSubmitAttempt(payload)
    clearDraftFromLocalStorage()
    submitState.isSubmitted = true
    submitState.isSubmitting = false
    window.removeEventListener('beforeunload', onBeforeUnloadCallback)
  }
  catch (err: unknown) {
    const fetchErr = err as { data?: { statusMessage?: string, message?: string }, statusMessage?: string }
    submitError.value = fetchErr?.data?.statusMessage || fetchErr?.data?.message || fetchErr?.statusMessage || 'Failed to submit test.'
    submitState.isSubmitting = false
    submitState.unableToSave = true
  }
}

function importSettingsJson(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  utilParseJsonFile(file)
    .then((data) => {
      if (data && typeof data === 'object') {
        const parsed = data as { testSettings?: Partial<CbtTestSettings>, uiSettings?: Partial<CbtUiSettings> }
        if (parsed.testSettings) utilSelectiveMergeObj(testSettings.value, parsed.testSettings)
        if (parsed.uiSettings) utilSelectiveMergeObj(uiSettings.value, parsed.uiSettings)
        persistSettingsToLocalStorage()
      }
    })
    .catch((err: unknown) => useErrorToast('Invalid settings JSON:', err))
}

function exportSettingsJson() {
  const data = {
    testSettings: utilCloneJson(testSettings.value),
    uiSettings: utilCloneJson(uiSettings.value),
  }
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: MIME_TYPE.json })
  utilSaveFile('mockingbird.settings.json', blob)
}

function resetSettings() {
  utilSelectiveMergeObj(uiSettings.value, structuredClone(defaultUiSettings))
  utilSelectiveMergeObj(testSettings.value, structuredClone(defaultTestSettings))
  testSettings.value.testName = props.testTitle
  testSettings.value.durationInSeconds = props.durationSec
  testSettings.value.saveTestData = false
  persistSettingsToLocalStorage()
}

function persistSettingsToLocalStorage() {
  if (!import.meta.client) return
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({
      uiSettings: utilCloneJson(uiSettings.value),
      testSettings: utilCloneJson(testSettings.value),
    }))
  }
  catch {}
}

function loadSavedSettingsFromLocalStorage() {
  if (!import.meta.client) return
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY)
    if (!raw) return
    const parsed = JSON.parse(raw) as { uiSettings?: Partial<CbtUiSettings>, testSettings?: Partial<CbtTestSettings> }
    if (parsed.uiSettings) utilSelectiveMergeObj(uiSettings.value, parsed.uiSettings)
    if (parsed.testSettings) utilSelectiveMergeObj(testSettings.value, parsed.testSettings)
  }
  catch {}
}

watch(
  [uiSettings, testSettings],
  () => {
    if (import.meta.client) persistSettingsToLocalStorage()
  },
  { deep: true },
)

function initializeRunnerState() {
  loadSavedSettingsFromLocalStorage()

  activeTheme.value = normalizeTheme(session.value?.user?.preferredCbtTheme)
  uiSettings.value.profile.username = candidateName.value
  testSettings.value.testName = props.testTitle
  testSettings.value.durationInSeconds = props.durationSec
  testSettings.value.saveTestData = false

  const baseConfig = props.rawTestConfig || {}
  testState.testConfig = {
    testName: props.testTitle,
    testDurationInSeconds: props.durationSec,
    pdfFileHash: props.pdfFileHash || baseConfig.pdfFileHash || '',
    additionalData: baseConfig.additionalData || {},
    ...(baseConfig.testInstructions ? { testInstructions: baseConfig.testInstructions } : {}),
  }
  testState.pdfCropperData = props.rawTestData

  const newCropperSectionsData: CropperSectionsData = {}
  const newTestSectionsData: TestSessionSectionsData = {}
  const sectionsArray: TestSectionListItem[] = []
  const sectionsPrevQuestion: Record<string, number> = {}
  const newUrls: QuestionsImageUrls = {}

  let totalQuestions = 0
  let queIdCounter = 1
  let firstSection: string | null = null
  let firstQuestion: number | null = null

  for (const [subject, subjectData] of Object.entries(props.rawTestData)) {
    for (const [section, sectionData] of Object.entries(subjectData)) {
      firstSection ??= section
      newCropperSectionsData[section] = sectionData
      newTestSectionsData[section] = {}
      sectionsArray.push({
        name: section,
        subject,
        id: sectionsArray.length + 1,
      })

      let secQueId = 1
      let sectionFirstQue: number | null = null

      for (const [qKey, qObj] of Object.entries(sectionData)) {
        const queNum = typeof qObj.que === 'number' ? qObj.que : parseInt(qKey, 10)
        sectionFirstQue ??= queNum
        firstQuestion ??= queNum

        const qSession: TestSessionQuestionData = {
          secQueId,
          queId: queIdCounter,
          que: queNum,
          section,
          type: qObj.type,
          answerOptions: qObj.type === 'nat' ? undefined : (qObj.answerOptions || '4'),
          answer: null,
          status: 'notVisited',
          timeSpent: 0,
        }

        newTestSectionsData[section][qKey] = qSession

        if (props.directAssetUrlsByQueId?.[queIdCounter]) {
          newUrls[queIdCounter] = props.directAssetUrlsByQueId[queIdCounter]!
        }
        else if (props.testIdForAssets) {
          const filenames = props.assetManifest?.[`${section}:${secQueId}`]
            || props.assetManifest?.[`${section}:${qKey}`]
            || []
          newUrls[queIdCounter] = filenames.map(
            fname => `/api/asset/${props.testIdForAssets}/${encodeURIComponent(fname)}`,
          )
        }
        else {
          newUrls[queIdCounter] = []
        }

        secQueId++
        queIdCounter++
        totalQuestions++
      }

      if (sectionFirstQue !== null) {
        sectionsPrevQuestion[section] = sectionFirstQue
      }
    }
  }

  testSectionsList.value.splice(0, testSectionsList.value.length, ...sectionsArray)
  cropperSectionsData.value = newCropperSectionsData
  testSectionsData.value = newTestSectionsData
  testQuestionsUrls.value = newUrls

  testQuestionsData.value.clear()
  for (const sectionItem of sectionsArray) {
    const secData = newTestSectionsData[sectionItem.name] || {}
    for (const q of Object.values(secData)) {
      testQuestionsData.value.set(q.queId, q)
    }
  }

  const activeFirstSection = firstSection || sectionsArray[0]?.name || ''
  const activeFirstQuestion = firstQuestion ?? 1
  currentTestState.value.section = activeFirstSection
  currentTestState.value.question = activeFirstQuestion
  currentTestState.value.queId = newTestSectionsData[activeFirstSection]?.[activeFirstQuestion]?.queId || 1
  currentTestState.value.testName = props.testTitle
  currentTestState.value.testDuration = props.durationSec
  currentTestState.value.remainingSeconds = props.durationSec
  currentTestState.value.currentQuestionStartTime = props.durationSec
  currentTestState.value.sectionsPrevQuestion = sectionsPrevQuestion
  currentTestState.value.testStatus = 'notStarted'
  currentTestState.value.saveTestData = false

  testState.totalQuestions = totalQuestions
  testState.totalSections = sectionsArray.length
  testState.isSectionsDataLoaded = true

  const instructionsData = utilTransformInstructionsDataToInternalFormat(testState.testConfig)
  instructionsData.testInstructions.imgLinksFootNotes = utilGetIconUrlFootNotesForInstructionsTemplate(iconUrls.value)
  testState.instructionsData = instructionsData

  useNuxtApp()?.$loadCbtLiquidEngine()
  const tplData = utilGetParsedInstructionsDataForTemplate(
    props.rawTestData,
    instructionsData,
    props.testTitle,
    Math.floor(props.durationSec / 60),
    uiSettings.value,
    iconUrls.value,
  )
  testState.instructionsTemplateData = tplData
  testState.parsedTestInstructions = useGetCbtTestInstructionsContent(
    instructionsData.testInstructions.type,
    tplData,
    instructionsData.testInstructions.imgLinksFootNotes || '',
  )
  testState.isQImgBlobUrlsLoaded = true
  testState.isTestReady = true

  startAssetPreloader(newUrls)
  loadDraftFromLocalStorage()
}

interface PreloadQueueItem {
  queId: number
  idx: number
  url: string
}

const assetPreloadStats = reactive({ loaded: 0, total: 0 })
const preloadQueue: PreloadQueueItem[] = []
const preloadedUrlCache = new Map<string, string>()
const createdBlobUrls: string[] = []
let preloaderAborted = false
let preloaderActive = false

function prioritizeNearbyQuestions(centerQueId: number) {
  if (preloadQueue.length <= 1) return
  const priorityIds = new Set([centerQueId, centerQueId + 1, centerQueId + 2, centerQueId + 3, centerQueId - 1])
  const front: PreloadQueueItem[] = []
  const rest: PreloadQueueItem[] = []
  for (const item of preloadQueue) {
    if (priorityIds.has(item.queId)) front.push(item)
    else rest.push(item)
  }
  preloadQueue.splice(0, preloadQueue.length, ...front, ...rest)
}

function applyPreloadedBlobUrl(queId: number, idx: number, expectedUrl: string, blobUrl: string) {
  const arr = testQuestionsUrls.value?.[queId]
  if (!arr || arr[idx] !== expectedUrl) return
  const updated = [...arr]
  updated[idx] = blobUrl
  testQuestionsUrls.value = {
    ...testQuestionsUrls.value,
    [queId]: updated,
  }
}

async function runPreloaderWorker() {
  while (!preloaderAborted) {
    const item = preloadQueue.shift()
    if (!item) break

    const existingBlob = preloadedUrlCache.get(item.url)
    if (existingBlob) {
      applyPreloadedBlobUrl(item.queId, item.idx, item.url, existingBlob)
      assetPreloadStats.loaded++
      continue
    }

    try {
      const res = await fetch(item.url, { credentials: 'include' })
      if (!res.ok || preloaderAborted) continue
      const blob = await res.blob()
      if (preloaderAborted) continue
      const objUrl = URL.createObjectURL(blob)
      preloadedUrlCache.set(item.url, objUrl)
      createdBlobUrls.push(objUrl)
      applyPreloadedBlobUrl(item.queId, item.idx, item.url, objUrl)
    }
    catch {}
    finally {
      assetPreloadStats.loaded++
    }
  }
}

function startAssetPreloader(urlsByQueId: QuestionsImageUrls) {
  if (!import.meta.client || preloaderActive) return
  preloaderActive = true
  preloaderAborted = false
  preloadQueue.length = 0

  const entries = Object.entries(urlsByQueId)
    .map(([idStr, list]) => ({ queId: Number(idStr), list }))
    .sort((a, b) => a.queId - b.queId)

  for (const entry of entries) {
    entry.list.forEach((url, idx) => {
      if (typeof url === 'string' && url.startsWith('/api/asset/')) {
        preloadQueue.push({ queId: entry.queId, idx, url })
      }
    })
  }

  assetPreloadStats.loaded = 0
  assetPreloadStats.total = preloadQueue.length
  if (preloadQueue.length === 0) return

  const workerCount = Math.min(8, preloadQueue.length)
  for (let i = 0; i < workerCount; i++) {
    void runPreloaderWorker()
  }
}

function onBeforeUnloadCallback(e: Event) {
  if (runnerPhase.value === 'test' && !submitState.isSubmitted) {
    persistDraftToLocalStorage()
    e.preventDefault()
  }
}

let autosaveTimer: ReturnType<typeof setInterval> | null = null

onMounted(() => {
  initializeRunnerState()
  window.addEventListener('beforeunload', onBeforeUnloadCallback)
  autosaveTimer = setInterval(() => {
    if (runnerPhase.value === 'test' && currentTestState.value.testStatus === 'ongoing') {
      persistDraftToLocalStorage()
    }
  }, 15000)
})

onBeforeUnmount(() => {
  preloaderAborted = true
  preloadQueue.length = 0
  for (const url of createdBlobUrls) {
    URL.revokeObjectURL(url)
  }
  createdBlobUrls.length = 0
  if (autosaveTimer) clearInterval(autosaveTimer)
  if (sparkleTimer) clearTimeout(sparkleTimer)
  window.removeEventListener('beforeunload', onBeforeUnloadCallback)
  window.removeEventListener('wheel', preventDefaultCallback)
  stopCountdown(true)
})

onUnmounted(() => {
  const keys = Object.values(CbtUseState)
  clearNuxtState(key => keys.includes(key as CbtUseState))
})
</script>

<style scoped>
.lobby-ambient-bg {
  background: linear-gradient(135deg, #e0f2fe 0%, #ede9fe 52%, #ecfeff 100%);
}

.ios26-glass-card {
  background: linear-gradient(145deg, rgba(255, 255, 255, 0.72), rgba(255, 255, 255, 0.42));
  backdrop-filter: blur(24px) saturate(180%);
  -webkit-backdrop-filter: blur(24px) saturate(180%);
  border: 1px solid rgba(255, 255, 255, 0.78);
  box-shadow:
    0 24px 60px rgba(15, 23, 42, 0.12),
    inset 0 1px 0 rgba(255, 255, 255, 0.65);
}

.ios26-subpill {
  background: rgba(255, 255, 255, 0.56);
  backdrop-filter: blur(16px) saturate(160%);
  border: 1px solid rgba(255, 255, 255, 0.78);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.65);
}

/* Theme 2: Apple Glass (iOS 26) */
.apple-glass-backdrop {
  background: linear-gradient(135deg, #dbeafe 0%, #ede9fe 48%, #cffafe 100%);
}

.ios26-glass-surface {
  background: rgba(255, 255, 255, 0.52);
  backdrop-filter: blur(24px) saturate(180%);
  -webkit-backdrop-filter: blur(24px) saturate(180%);
  border: 1px solid rgba(255, 255, 255, 0.75);
  box-shadow:
    0 12px 32px rgba(15, 23, 42, 0.08),
    inset 0 1px 0 rgba(255, 255, 255, 0.65);
  transition: all 0.25s ease;
}

.ios26-timer-pill {
  background: rgba(255, 255, 255, 0.78);
  backdrop-filter: blur(24px) saturate(180%);
  border: 1px solid rgba(255, 255, 255, 0.9);
  box-shadow:
    0 4px 14px rgba(15, 23, 42, 0.08),
    inset 0 1px 0 rgba(255, 255, 255, 0.65);
}

.ios26-question-card {
  background: rgba(255, 255, 255, 0.96);
  border: 1px solid rgba(255, 255, 255, 0.85);
  box-shadow:
    0 12px 30px rgba(15, 23, 42, 0.08),
    inset 0 1px 0 rgba(255, 255, 255, 0.65);
}

/* Theme 3: Gay UI (Pride Mode) */
.pride-bg-animated {
  background: linear-gradient(
    125deg,
    rgba(228, 3, 3, 0.26),
    rgba(255, 140, 0, 0.26),
    rgba(255, 237, 0, 0.26),
    rgba(0, 128, 38, 0.24),
    rgba(36, 64, 142, 0.26),
    rgba(115, 41, 130, 0.28)
  );
  background-size: 300% 300%;
  animation: prideShift 14s ease infinite;
}

@keyframes prideShift {
  0% { background-position: 0% 50%; }
  50% { background-position: 100% 50%; }
  100% { background-position: 0% 50%; }
}

.pride-glass-surface {
  background: rgba(255, 255, 255, 0.64);
  backdrop-filter: blur(22px) saturate(180%);
  -webkit-backdrop-filter: blur(22px) saturate(180%);
  border: 2px solid rgba(255, 255, 255, 0.85);
  box-shadow:
    0 0 0 1px rgba(168, 85, 247, 0.35),
    0 10px 28px rgba(115, 41, 130, 0.16),
    inset 0 1px 0 rgba(255, 255, 255, 0.75);
}

.pride-question-card {
  background: #ffffff;
  border: 2px solid rgba(168, 85, 247, 0.45);
  box-shadow: 0 10px 30px rgba(36, 64, 142, 0.12);
}

.pride-progress-fill {
  background: linear-gradient(90deg, #E40303, #FF8C00, #FFED00, #008026, #24408E, #732982);
}

.pride-timer-pill {
  background: rgba(255, 255, 255, 0.86);
  border: 1.5px solid rgba(168, 85, 247, 0.45);
  box-shadow: 0 4px 12px rgba(115, 41, 130, 0.15);
}

.pride-sparkle {
  position: fixed;
  width: 10px;
  height: 10px;
  border-radius: 9999px;
  animation: prideBurst 650ms cubic-bezier(0.2, 0.8, 0.2, 1) forwards;
}

@keyframes prideBurst {
  0% {
    opacity: 1;
    transform: translate(0, 0) scale(1);
  }
  100% {
    opacity: 0;
    transform: translate(var(--dx), var(--dy)) scale(0.25);
  }
}
</style>
