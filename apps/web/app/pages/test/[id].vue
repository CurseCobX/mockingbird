<template>
  <div
    class="flex flex-col box-border light"
    style="padding-top: env(safe-area-inset-top);
      padding-right: env(safe-area-inset-right);
      padding-bottom: env(safe-area-inset-bottom);
      padding-left: env(safe-area-inset-left);"
    :style="pageCssVars"
    @contextmenu.prevent
  >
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
      v-else-if="isLoadingTest"
      class="flex flex-col items-center justify-center min-h-dvh bg-slate-950 text-white p-6 gap-3"
    >
      <Icon name="mdi:loading" size="2.5rem" class="animate-spin text-emerald-400" />
      <p class="text-base font-medium text-slate-300">Loading CBT test environment...</p>
    </div>

    <template v-else>
      <div
        v-show="!submitState.isSubmitBtnClicked
          && testState.currentProcess === 'test-started'
          && !submitState.isSubmitting
          && !submitState.isSubmitted
          && !submitState.unableToSave"
        class="flex flex-col max-w-full max-h-dvh min-h-dvh select-none"
      >
        <div class="flex shrink-0">
          <div
            class="flex flex-col shrink-0"
            :style="{ width: `${100 - (uiSettings.questionPalette.width || 15)}%` }"
          >
            <div
              v-if="uiSettings.mainLayout.testTotalHeaderHeight"
              class="flex py-1 bg-gray-100 shrink-0"
              :style="{ height: `${uiSettings.mainLayout.testTotalHeaderHeight}rem` }"
            >
              <div
                class="flex ml-8 gap-2 items-center primary-theme"
                data-id="test_total_summary"
              >
                <span class="pl-3 py-0.5">{{ testSettings.testName }}</span>
                <CbtInterfaceSectionSummaryTooltip
                  :section-name="testSettings.testName"
                  :question-status-list="questionStatusList"
                  :ques-icons="uiSettings.questionPalette.quesIcons"
                  :total-summary="testTotalSummary"
                  data-id-selector="test_total_summary"
                  icon-class="cursor-pointer text-xl!"
                />
              </div>
              <div class="flex gap-2 items-center ml-auto">
                <BaseButton
                  label="Test Instructions"
                  variant="link"
                  size="sm"
                  class="mr-1 text-black!"
                  icon-name="material-symbols:text-snippet-outline-rounded"
                  icon-size="1.3rem"
                  :disabled="isTestPaused || testState.currentProcess !== 'test-started'"
                  @click="showTestInstructionsDialog = true"
                />
                <BaseButton
                  v-if="uiSettings.mainLayout.showQuestionPaperBtn"
                  label="Question Paper"
                  variant="link"
                  size="sm"
                  class="mr-1 text-black!"
                  icon-name="prime:file"
                  icon-size="1.3rem"
                  :disabled="isTestPaused || testState.currentProcess !== 'test-started'"
                  @click="questionPaperDialogState.openDialog = true"
                />
              </div>
            </div>
            <div class="flex justify-between px-3 py-0.5 shrink-0">
              <span class="flex ml-auto items-center">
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
              :question-status-list="questionStatusList"
              :test-sections-summary="testSectionsSummary"
              :current-section="currentTestState.section"
              @section-change="changeCurrentQuestion('sectionBtn', null, $event)"
            />
          </div>
          <CbtInterfaceProfileDetails
            v-model:show-hidden-settings="hiddenSettingsVisibility"
            :profile-settings="uiSettings.profile"
          />
        </div>

        <div class="flex grow overflow-auto">
          <div
            class="flex flex-col relative grow"
            :style="{
              width: `${100 - (isQuestionPalleteCollapsed ? 0 : uiSettings.questionPalette.width)}%`,
            }"
          >
            <div
              v-if="uiSettings.mainLayout.showQuestionType || uiSettings.mainLayout.showMarkingScheme"
              class="flex px-2"
            >
              <span
                v-if="uiSettings.mainLayout.showQuestionType"
                class="flex items-center"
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
                  <span class="text-green-700">
                    +{{ cropperSectionsData?.[currentTestState.section]?.[currentTestState.question]?.marks?.cm }}
                  </span>
                </span>
                <span
                  v-if="cropperSectionsData?.[currentTestState.section]?.[currentTestState.question]?.type === 'msq'"
                  class="px-2"
                >
                  Partial:&nbsp;
                  <span class="text-orange-700">
                    +{{ cropperSectionsData?.[currentTestState.section]?.[currentTestState.question]?.marks?.pm }}
                  </span>
                </span>
                <span class="px-2">
                  Incorrect:&nbsp;
                  <span class="text-red-700">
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
            <div class="flex px-2 mt-px border-y-2 gap-3 border-gray-300">
              <span
                class="flex items-center"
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

            <CbtInterfaceQuestionPanel
              v-if="testState.currentProcess === 'test-started'"
              :is-question-pallete-collapsed="isQuestionPalleteCollapsed"
              :cropper-sections-data="cropperSectionsData"
              :sections-instructions-data="sectionsInstructionsData"
            />

            <div
              class="flex absolute py-3 cursor-pointer right-0 top-1/2 z-10 bg-black"
              @click="isQuestionPalleteCollapsed = !isQuestionPalleteCollapsed"
            >
              <Icon
                name="material-symbols:arrow-back-ios-new-rounded"
                class="text-xl text-white"
                :class="{ '-scale-x-100': !isQuestionPalleteCollapsed }"
              />
            </div>
          </div>

          <div
            class="flex flex-col shrink-0 border-black border-y-2 border-l-2"
            :class="{ hidden: isQuestionPalleteCollapsed }"
            :style="{ width: `${uiSettings.questionPalette.width}%` }"
          >
            <div class="grid grid-cols-2 gap-2 p-2.5">
              <div
                v-for="item in questionStatusList"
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
                  class="block content-center text-wrap"
                  :style="{ fontSize: `${uiSettings.questionPalette.quesIcons[item.key].summaryLabelFontSize}rem` }"
                >
                  {{ item.label }}
                </span>
              </div>
            </div>
            <div
              v-if="uiSettings.questionPalette.sectionTextFontSize"
              class="block shrink-0 py-2 pl-3 primary-theme"
              :style="{ fontSize: `${uiSettings.questionPalette.sectionTextFontSize}rem` }"
            >
              {{ currentTestState.section }}
            </div>
            <div class="flex flex-col grow overflow-y-auto overflow-x-hidden w-full py-3 pl-4 pr-2 secondary-theme">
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
                  class="flex shrink-0 cursor-pointer bg-image bg-size"
                  :class="question.status"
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

        <div class="flex w-full border-y-2 border-slate-400">
          <div class="flex pb-4 pt-3 grow justify-between px-3">
            <div class="flex gap-2">
              <BaseButton
                label="Mark for Review & Next"
                class="mx-auto h-10.5 px-5 rounded-none primary-theme-btn-hover bg-white border border-slate-400 transition delay-30 duration-100 ease-in-out"
                @click="changeCurrentQuestion('mfr')"
              />
              <BaseButton
                label="Clear Response"
                class="mx-auto h-10.5 px-5 rounded-none primary-theme-btn-hover bg-white border border-slate-400 transition delay-30 duration-100 ease-in-out"
                @click="saveCurrentAnswer('clear')"
              />
            </div>
            <div class="flex gap-2">
              <BaseButton
                class="mx-auto h-10.5 px-5 rounded-none primary-theme-btn-hover bg-white border border-slate-400 transition delay-30 duration-100 ease-in-out"
                :class="{ hidden: currentTestState.queId === 1 }"
                label="Previous"
                @click="changeCurrentQuestion('previous')"
              />
              <BaseButton
                class="mx-auto h-10.5 px-5 rounded-none primary-theme-btn border border-slate-400 transition delay-30 duration-100 ease-in-out"
                label="Save & Next"
                @click="changeCurrentQuestion('save&next')"
              />
            </div>
          </div>
          <div
            class="flex shrink-0 items-center justify-center secondary-theme pb-4 pt-3 border-l-2 border-slate-400"
            :style="{ width: `${uiSettings.questionPalette.width}%` }"
          >
            <BaseButton
              class="mx-auto h-10.5 px-5 rounded-none primary-theme-btn border border-slate-400 transition delay-30 duration-100 ease-in-out"
              label="Submit"
              @click="submitState.isSubmitBtnClicked = true"
            />
          </div>
        </div>
      </div>

      <!-- Instructions Panel before starting -->
      <div
        v-if="testState.currentProcess !== 'test-started'"
        class="flex max-w-full max-h-dvh min-h-dvh select-none"
      >
        <CbtTestInstructionsPanel
          v-if="testState.parsedTestInstructions"
          class="grow"
          :parsed-test-instructions="testState.parsedTestInstructions"
          :disable-btn="!testState.isTestReady"
          @start-test="startTest"
        />
        <div v-else class="grow" />
        <div
          class="flex flex-col gap-10 flex-none border-l-2 border-black"
          :style="{ width: `${uiSettings.questionPalette.width || 15}%` }"
        >
          <CbtInterfaceProfileDetails
            v-model:show-hidden-settings="hiddenSettingsVisibility"
            class="flex-initial"
            :profile-settings="uiSettings.profile"
            :is-for-instructions-panel="true"
          />
        </div>
      </div>

      <CbtInterfaceHiddenSettings
        v-model="hiddenSettingsVisibility"
        :test-status="currentTestState.testStatus"
        @pause-test="pauseTestHandler"
      />

      <!-- Submit Confirmation / Submitting Overlay -->
      <div
        v-show="submitState.isSubmitBtnClicked
          || submitState.isSubmitting
          || submitState.isSubmitted
          || submitState.unableToSave"
        class="flex flex-col max-w-full max-h-dvh min-h-dvh light"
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
                <th class="p-2 font-semibold">Marked for Review & Answered</th>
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
                :disabled="testState.currentProcess !== 'test-started'"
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
        <div v-if="submitState.isSubmitting" class="flex m-auto">
          <p class="text-xl font-semibold text-center">
            Submitting and grading your attempt on Mockingbird server...
          </p>
        </div>
        <div v-if="submitState.isSubmitted && !submitState.unableToSave" class="flex m-auto">
          <p class="text-2xl font-semibold text-center">
            Your test has been graded!<br><br>
            Redirecting to Quizrr-grade analysis...
          </p>
        </div>
        <div v-if="submitState.unableToSave" class="flex flex-col m-auto gap-4 p-6 text-center">
          <p class="text-xl font-semibold text-red-600">
            {{ submitError || 'Failed to submit attempt to server.' }}
          </p>
          <BaseButton label="Retry Submit" @click="submitTest(false)" />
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
    </template>
  </div>
</template>

<script lang="ts" setup>
import '#layers/shared/app/assets/css/cbt-interface.css'
import { CbtUseState } from '#layers/shared/shared/enums'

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
const testId = computed(() => String(route.params.id))
const { session } = useMockingbirdSession()

const isLoadingTest = ref(true)
const loadError = ref('')
const submitError = ref('')

const testSummaryDataTableKeys: (keyof TestSummaryDataTableRow)[] = [
  'section', 'totalQuestions',
  'answered', 'notAnswered', 'marked', 'markedAnswered', 'notVisited',
]

const questionStatusList: {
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

const questionPaperDialogState = shallowReactive({
  openDialog: false,
  imgWidthSize: 100,
})
const showTestInstructionsDialog = shallowRef(false)
const hiddenSettingsVisibility = shallowRef(false)
const isQuestionPalleteCollapsed = shallowRef(false)
const isTestPaused = shallowRef(false)

const submitState = shallowReactive({
  isSubmitBtnClicked: false,
  isSubmitting: false,
  isSubmitted: false,
  unableToSave: false,
})

const { uiSettings, testSettings } = useCbtSettings()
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
  currentProcess: 'preparing-data',
  preparingTestCurrentQuestion: 0,
  continueLastTest: false,
  instructionsData: null,
  instructionsTemplateData: null,
  parsedTestInstructions: null,
  isQImgBlobUrlsLoaded: false,
  isTestReady: false,
})

const THEME_PRESETS: Record<string, CbtUiSettings['themes']> = {
  nta: {
    base: { bgColor: '#ffffff', textColor: '#000000' },
    primary: { bgColor: '#7d00b3', textColor: '#ffffff' },
    secondary: { bgColor: '#bbe7f7', textColor: '#000000' },
  },
  allen: {
    base: { bgColor: '#ffffff', textColor: '#000000' },
    primary: { bgColor: '#0f766e', textColor: '#ffffff' },
    secondary: { bgColor: '#ccfbf1', textColor: '#000000' },
  },
  fiitjee: {
    base: { bgColor: '#ffffff', textColor: '#000000' },
    primary: { bgColor: '#1d4ed8', textColor: '#ffffff' },
    secondary: { bgColor: '#dbeafe', textColor: '#000000' },
  },
}

const pageCssVars = computed(() => {
  const themes = uiSettings.value.themes
  const icons = uiSettings.value.questionPalette.quesIcons

  return {
    'color': themes.base.textColor,
    'background-color': themes.base.bgColor,
    '--bg-primary-theme-color': themes.primary.bgColor,
    '--text-primary-theme-color': themes.primary.textColor,
    '--bg-secondary-theme-color': themes.secondary.bgColor,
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
  return utilSecondsToTime(seconds + offset, timeFormat)
})

const questionTimeSpentString = computed(() => {
  let quesTimeSpentSeconds = 0
  if (currentTestState.value.testStatus === 'ongoing') {
    const remainingSeconds = currentTestState.value.remainingSeconds ?? 0
    const questionStartTime = currentTestState.value.currentQuestionStartTime
    const existingTimeSpent = testQuestionsData.value.get(currentTestState.value.queId)?.timeSpent || 0
    quesTimeSpentSeconds = existingTimeSpent + (questionStartTime - remainingSeconds)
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

function changeCurrentQuestion(
  via: AnswerSavedViaType,
  newQueId: number | null = null,
  newSection: string | null = null,
) {
  const { section: currentSection, queId: currentQueId } = currentTestState.value
  if (via === 'palette' && currentQueId === newQueId) return
  if (via === 'sectionBtn' && currentSection === newSection) return

  let answerSavedDetails: { prevStatus: QuestionStatus, prevAnswer: QuestionAnswer } | null = null

  if (testState.currentProcess === 'test-started') {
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
        const timeSpent = currentTestState.value.currentQuestionStartTime - currentRemainingTime!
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
    }
    else {
      return { prevAnswer, prevStatus }
    }
  }
  return null
}

function startTest() {
  const testDuration = currentTestState.value.remainingSeconds ?? testSettings.value.durationInSeconds
  currentTestState.value.testStatus = 'ongoing'

  const currentSection = currentTestState.value.section!
  const currentQuestion = currentTestState.value.question!
  testSectionsData.value[currentSection]![currentQuestion]!.status = 'notAnswered'
  testLogger.logTestState('testStarted')

  if (uiSettings.value.mainLayout.disableMouseWheel) {
    window.addEventListener('wheel', preventDefaultCallback, { passive: false })
  }

  testState.currentProcess = 'test-started'
  startCountdown(testDuration)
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

const testStatusWatchHandle = watch(
  () => currentTestState.value.testStatus,
  (newStatus) => {
    if (newStatus === 'finished') {
      submitTest(true)
    }
  },
)

function buildSubmissionPayload() {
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
    testId: testId.value,
    testConfig,
    testData,
    testSummary: testSummaryDataTable.value,
    testLogs: testLogger.getLogs(),
  }
}

async function submitTest(isAuto: boolean) {
  testStatusWatchHandle.stop()
  submitState.isSubmitting = true
  submitState.isSubmitBtnClicked = false
  submitState.unableToSave = false
  submitError.value = ''
  stopCountdown()

  const currentQueId = currentTestState.value.queId
  const currentQuestionData = testQuestionsData.value.get(currentQueId)
  if (currentQuestionData) {
    const currentRemainingTime = currentTestState.value.remainingSeconds
    const timeSpent = currentTestState.value.currentQuestionStartTime - (currentRemainingTime ?? 0)
    currentQuestionData.timeSpent += Math.max(0, timeSpent)
  }

  try {
    await testLogger.logTestState('testFinished', isAuto ? 'Auto' : 'Manual')
  }
  catch {}

  window.removeEventListener('wheel', preventDefaultCallback)

  try {
    const payload = buildSubmissionPayload()
    const res = await $fetch<{ id: string }>('/api/attempts', {
      method: 'POST',
      body: payload,
    })

    submitState.isSubmitted = true
    submitState.isSubmitting = false
    window.removeEventListener('beforeunload', onBeforeUnloadCallback)
    await navigateTo(`/analysis/${res.id}`)
  }
  catch (err: unknown) {
    const fetchErr = err as { data?: { statusMessage?: string, message?: string }, statusMessage?: string }
    submitError.value = fetchErr?.data?.statusMessage || fetchErr?.data?.message || fetchErr?.statusMessage || 'Failed to grade test.'
    submitState.isSubmitting = false
    submitState.unableToSave = true
  }
}

function onBeforeUnloadCallback(e: Event) {
  if (testState.currentProcess === 'test-started' && !submitState.isSubmitted) {
    e.preventDefault()
  }
}

async function hydrateTestFromServer() {
  isLoadingTest.value = true
  loadError.value = ''

  try {
    const res = await $fetch<ServerTestResponse>(`/api/tests/${testId.value}`)

    // Apply user profile & preferred CBT theme
    const themeKey = session.value?.user?.preferredCbtTheme || 'nta'
    if (THEME_PRESETS[themeKey]) {
      uiSettings.value.themes = utilCloneJson(THEME_PRESETS[themeKey])
    }
    uiSettings.value.profile.username = session.value?.user?.name || session.value?.user?.email || 'Candidate'

    testSettings.value.testName = res.title
    testSettings.value.durationInSeconds = res.durationSec
    testSettings.value.saveTestData = false

    const testConfig = res.metadataJson.testConfig || {
      testName: res.title,
      testDurationInSeconds: res.durationSec,
      pdfFileHash: res.pdfFileHash,
      additionalData: {},
    }
    const rawTestData = res.metadataJson.testData
    testState.testConfig = {
      ...testConfig,
      testName: res.title,
      testDurationInSeconds: res.durationSec,
      pdfFileHash: res.pdfFileHash || testConfig.pdfFileHash || '',
      additionalData: testConfig.additionalData || {},
    }
    testState.pdfCropperData = rawTestData

    const newCropperSectionsData: CropperSectionsData = {}
    const newTestSectionsData: TestSessionSectionsData = {}
    const sectionsArray: TestSectionListItem[] = []
    const sectionsPrevQuestion: Record<string, number> = {}
    const newUrls: QuestionsImageUrls = {}

    let totalQuestions = 0
    let queIdCounter = 1
    let firstSection: string | null = null
    let firstQuestion: number | null = null

    for (const [subject, subjectData] of Object.entries(rawTestData)) {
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

          // Hydrate protected asset proxy URLs from asset_manifest
          const filenames = res.assetManifest?.[`${section}:${secQueId}`]
            || res.assetManifest?.[`${section}:${qKey}`]
            || []
          newUrls[queIdCounter] = filenames.map(
            fname => `/api/asset/${testId.value}/${encodeURIComponent(fname)}`,
          )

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
    currentTestState.value.testName = res.title
    currentTestState.value.testDuration = res.durationSec
    currentTestState.value.remainingSeconds = res.durationSec
    currentTestState.value.currentQuestionStartTime = res.durationSec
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
      rawTestData,
      instructionsData,
      res.title,
      Math.floor(res.durationSec / 60),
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

    window.addEventListener('beforeunload', onBeforeUnloadCallback)
  }
  catch (err: unknown) {
    const fetchErr = err as { data?: { statusMessage?: string, message?: string }, statusMessage?: string }
    loadError.value = fetchErr?.data?.statusMessage || fetchErr?.data?.message || fetchErr?.statusMessage || 'Failed to load test.'
  }
  finally {
    isLoadingTest.value = false
  }
}

onMounted(hydrateTestFromServer)

onBeforeUnmount(() => {
  window.removeEventListener('beforeunload', onBeforeUnloadCallback)
  window.removeEventListener('wheel', preventDefaultCallback)
  stopCountdown(true)
})

onUnmounted(() => {
  const keys = Object.values(CbtUseState)
  clearNuxtState(key => keys.includes(key as CbtUseState))
})
</script>
