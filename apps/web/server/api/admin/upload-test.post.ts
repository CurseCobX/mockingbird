import { randomUUID } from 'node:crypto'
import path from 'node:path'
import JSZip from 'jszip'
import { requireAdminUser } from '../../utils/auth'
import { getSupabaseAdmin } from '../../utils/supabase'
import { sanitizeTestMetadata } from '../../utils/grading'

interface ParsedPngEntry {
  section: string
  rawQuestionId: string
  partIndex: number
  filename: string
  buffer: Buffer
}

const PNG_NAME_REGEX = /^(.*)__--__(\d+)__--__(\d+)\.png$/i

export default defineEventHandler(async (event) => {
  await requireAdminUser(event)

  const parts = await readMultipartFormData(event)
  if (!parts || parts.length === 0) {
    throw createError({ statusCode: 400, statusMessage: 'Multipart form data is required.' })
  }

  let zipBuffer: Buffer | null = null
  let answerKeyRaw: string | null = null
  let titleOverride = ''
  let durationOverride: number | null = null

  for (const part of parts) {
    if (part.name === 'zipFile' && part.data?.length) {
      zipBuffer = Buffer.from(part.data)
    }
    else if (part.name === 'answerKeyFile' && part.data?.length) {
      answerKeyRaw = Buffer.from(part.data).toString('utf8')
    }
    else if (part.name === 'title' && part.data?.length) {
      titleOverride = Buffer.from(part.data).toString('utf8').trim()
    }
    else if (part.name === 'durationSec' && part.data?.length) {
      const parsed = Number(Buffer.from(part.data).toString('utf8').trim())
      if (Number.isFinite(parsed) && parsed > 0) {
        durationOverride = Math.round(parsed)
      }
    }
  }

  if (!zipBuffer) {
    throw createError({ statusCode: 400, statusMessage: 'Missing pdf2cbt Test .zip file (zipFile).' })
  }
  if (!answerKeyRaw) {
    throw createError({ statusCode: 400, statusMessage: 'Missing pdf2cbt_answer_key.json file (answerKeyFile).' })
  }

  let answerKeyJson: Record<string, unknown>
  try {
    answerKeyJson = JSON.parse(answerKeyRaw) as Record<string, unknown>
  }
  catch {
    throw createError({ statusCode: 400, statusMessage: 'answerKeyFile is not valid JSON.' })
  }

  const testAnswerKey = answerKeyJson.testAnswerKey
  if (!testAnswerKey || typeof testAnswerKey !== 'object') {
    throw createError({ statusCode: 400, statusMessage: 'answerKeyFile must contain testAnswerKey.' })
  }

  const zip = await JSZip.loadAsync(zipBuffer)

  // Locate data.json inside ZIP (root or nested folder)
  let zipDataJson: Record<string, unknown> | null = null
  const pngEntries: ParsedPngEntry[] = []

  for (const [entryPath, zipObj] of Object.entries(zip.files)) {
    if (zipObj.dir) continue
    const baseName = path.posix.basename(entryPath.replace(/\\/g, '/'))

    if (baseName === 'data.json') {
      const text = await zipObj.async('string')
      try {
        zipDataJson = JSON.parse(text) as Record<string, unknown>
      }
      catch {
        throw createError({ statusCode: 400, statusMessage: 'data.json inside ZIP is not valid JSON.' })
      }
      continue
    }

    const match = baseName.match(PNG_NAME_REGEX)
    if (match) {
      const section = match[1]!
      const rawQuestionId = match[2]!
      const partIndex = parseInt(match[3]!, 10)
      const buffer = await zipObj.async('nodebuffer')
      pngEntries.push({
        section,
        rawQuestionId,
        partIndex,
        filename: baseName,
        buffer,
      })
    }
  }

  if (!zipDataJson && !answerKeyJson.testData && !answerKeyJson.pdfCropperData) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Neither data.json in ZIP nor testData/pdfCropperData in answerKeyFile was found.',
    })
  }

  if (pngEntries.length === 0) {
    throw createError({
      statusCode: 400,
      statusMessage: 'No question PNGs matching {Section}__--__{secQueId}__--__{partIndex}.png found in ZIP.',
    })
  }

  const rawTestConfig = (
    (answerKeyJson.testConfig as Record<string, unknown> | undefined)
    || (zipDataJson?.testConfig as Record<string, unknown> | undefined)
    || {}
  )

  const title = titleOverride
    || (typeof rawTestConfig.testName === 'string' && rawTestConfig.testName.trim())
    || 'Untitled Mock Test'

  const durationSec = durationOverride
    || (typeof rawTestConfig.testDurationInSeconds === 'number' && rawTestConfig.testDurationInSeconds > 0
      ? Math.round(rawTestConfig.testDurationInSeconds)
      : 10800)

  const pdfFileHash = typeof rawTestConfig.pdfFileHash === 'string' ? rawTestConfig.pdfFileHash : ''

  // Build normalized, sanitized structure from pdfCropperData or testData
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

  // Group uploaded PNGs by section + rawQuestionId
  const groupedBySectionAndRawId = new Map<string, ParsedPngEntry[]>()
  for (const item of pngEntries) {
    const key = `${item.section}:${item.rawQuestionId}`
    const list = groupedBySectionAndRawId.get(key) ?? []
    list.push(item)
    groupedBySectionAndRawId.set(key, list)
  }

  for (const list of groupedBySectionAndRawId.values()) {
    list.sort((a, b) => a.partIndex - b.partIndex)
  }

  const testId = randomUUID()
  const supabase = getSupabaseAdmin()

  // Upload all PNGs to private bucket `test-assets/{testId}/{filename}` in chunks of 10
  const CONCURRENCY = 10
  for (let i = 0; i < pngEntries.length; i += CONCURRENCY) {
    const batch = pngEntries.slice(i, i + CONCURRENCY)
    await Promise.all(
      batch.map(async (entry) => {
        const storagePath = `${testId}/${entry.filename}`
        const { error: uploadError } = await supabase.storage
          .from('test-assets')
          .upload(storagePath, entry.buffer, {
            contentType: 'image/png',
            upsert: true,
          })

        if (uploadError) {
          throw createError({
            statusCode: 500,
            statusMessage: `Failed uploading ${entry.filename} to storage: ${uploadError.message}`,
          })
        }
      }),
    )
  }

  // Build canonical asset_manifest mapping `{section}:{secQueId}` -> ordered array of PNG filenames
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

  // Also ensure any remaining PNG groups not matched above are preserved in manifest
  for (const [key, list] of groupedBySectionAndRawId.entries()) {
    if (!assetManifest[key]) {
      assetManifest[key] = list.map(e => e.filename)
    }
  }

  // CRITICAL ANTI-CHEAT: strip all answer, status, correctAnswer, result, testAnswerKey, testLogs, timeSpent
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
})
