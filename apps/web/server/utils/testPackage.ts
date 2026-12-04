import { sanitizeTestMetadata } from './grading'
import { getSupabaseAdmin } from './supabase'

export const PNG_NAME_REGEX = /^(.*)__--__(\d+)__--__(\d+)\.png$/i

export interface PngManifestEntry {
  section: string
  rawQuestionId: string
  partIndex: number
  filename: string
}

export function parsePngFilename(rawName: string): PngManifestEntry | null {
  const match = rawName.match(PNG_NAME_REGEX)
  if (!match) return null
  return {
    section: match[1]!,
    rawQuestionId: match[2]!,
    partIndex: parseInt(match[3]!, 10),
    filename: rawName,
  }
}

export async function finalizeAndSaveTestPackage(params: {
  testId: string
  titleOverride?: string
  durationOverride?: number | null
  zipDataJson: Record<string, unknown> | null
  answerKeyJson: Record<string, unknown>
  pngEntries: PngManifestEntry[]
}) {
  const { testId, titleOverride, durationOverride, zipDataJson, answerKeyJson, pngEntries } = params

  const testAnswerKey = answerKeyJson.testAnswerKey
  if (!testAnswerKey || typeof testAnswerKey !== 'object') {
    throw createError({ statusCode: 400, statusMessage: 'answerKeyFile must contain testAnswerKey.' })
  }

  if (pngEntries.length === 0) {
    throw createError({
      statusCode: 400,
      statusMessage: 'No question PNGs matching {Section}__--__{secQueId}__--__{partIndex}.png found.',
    })
  }

  const rawTestConfig = (
    (answerKeyJson.testConfig as Record<string, unknown> | undefined)
    || (zipDataJson?.testConfig as Record<string, unknown> | undefined)
    || {}
  )

  const title = titleOverride?.trim()
    || (typeof rawTestConfig.testName === 'string' && rawTestConfig.testName.trim())
    || 'Untitled Mock Test'

  const durationSec = (durationOverride && Number.isFinite(durationOverride) && durationOverride > 0)
    ? Math.round(durationOverride)
    : (typeof rawTestConfig.testDurationInSeconds === 'number' && rawTestConfig.testDurationInSeconds > 0
        ? Math.round(rawTestConfig.testDurationInSeconds)
        : 10800)

  const pdfFileHash = typeof rawTestConfig.pdfFileHash === 'string' ? rawTestConfig.pdfFileHash : ''

  const rawStructure = (
    zipDataJson?.pdfCropperData
    || answerKeyJson.pdfCropperData
    || answerKeyJson.testData
    || zipDataJson?.testData
  ) as Record<string, Record<string, Record<string, Record<string, unknown>>>> | undefined

  if (!rawStructure || typeof rawStructure !== 'object') {
    throw createError({
      statusCode: 400,
      statusMessage: 'Missing question structure (pdfCropperData / testData).',
    })
  }

  const groupedBySectionAndRawId = new Map<string, PngManifestEntry[]>()
  for (const item of pngEntries) {
    const key = `${item.section}:${item.rawQuestionId}`
    const list = groupedBySectionAndRawId.get(key) ?? []
    list.push(item)
    groupedBySectionAndRawId.set(key, list)
  }

  for (const list of groupedBySectionAndRawId.values()) {
    list.sort((a, b) => a.partIndex - b.partIndex)
  }

  const assetManifest: Record<string, string[]> = {}
  let totalQuestions = 0

  for (const subjectData of Object.values(rawStructure)) {
    if (!subjectData || typeof subjectData !== 'object') continue
    for (const [section, sectionData] of Object.entries(subjectData)) {
      if (!sectionData || typeof sectionData !== 'object') continue
      let secQueIndex = 1
      for (const [questionKey, questionObj] of Object.entries(sectionData)) {
        totalQuestions++
        const explicitSecQueId = typeof questionObj?.secQueId === 'number' ? questionObj.secQueId : secQueIndex
        const explicitQue = typeof questionObj?.que === 'number' ? String(questionObj.que) : questionKey

        const matchedEntries = (
          groupedBySectionAndRawId.get(`${section}:${explicitSecQueId}`)
          || groupedBySectionAndRawId.get(`${section}:${questionKey}`)
          || groupedBySectionAndRawId.get(`${section}:${explicitQue}`)
          || []
        )

        assetManifest[`${section}:${explicitSecQueId}`] = matchedEntries.map(e => e.filename)
        secQueIndex++
      }
    }
  }

  for (const [key, list] of groupedBySectionAndRawId.entries()) {
    if (!assetManifest[key]) {
      assetManifest[key] = list.map(e => e.filename)
    }
  }

  const sanitizedTestConfig = sanitizeTestMetadata({
    ...rawTestConfig,
    testName: title,
    testDurationInSeconds: durationSec,
    pdfFileHash,
  })
  const sanitizedTestData = sanitizeTestMetadata(rawStructure)

  const metadataJson = {
    appVersion: typeof answerKeyJson.appVersion === 'string'
      ? answerKeyJson.appVersion
      : (typeof zipDataJson?.appVersion === 'string' ? zipDataJson.appVersion : '2.6.0'),
    testConfig: sanitizedTestConfig,
    testData: sanitizedTestData,
  }

  const supabase = getSupabaseAdmin()
  const { error: insertError } = await supabase
    .from('tests')
    .insert({
      id: testId,
      title,
      duration_sec: durationSec,
      pdf_file_hash: pdfFileHash,
      metadata_json: metadataJson,
      answer_key_json: testAnswerKey,
      asset_manifest: assetManifest,
    })

  if (insertError) {
    throw createError({
      statusCode: 500,
      statusMessage: `Failed to save test record: ${insertError.message}`,
    })
  }

  return {
    ok: true,
    id: testId,
    title,
    durationSec,
    totalQuestions,
    uploadedPngCount: pngEntries.length,
    manifestKeysCount: Object.keys(assetManifest).length,
  }
}
