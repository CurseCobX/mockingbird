import { z } from 'zod'
import { requirePaidUser } from '../../utils/auth'
import { getSupabaseAdmin } from '../../utils/supabase'
import { sanitizeTestMetadata } from '../../utils/grading'

const uuidSchema = z.string().uuid()

export default defineEventHandler(async (event) => {
  await requirePaidUser(event)

  const testId = getRouterParam(event, 'testId')
  const parsed = uuidSchema.safeParse(testId)
  if (!parsed.success) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid test ID.' })
  }

  const supabase = getSupabaseAdmin()

  // NEVER select answer_key_json
  const { data: testRow, error } = await supabase
    .from('tests')
    .select('id, title, duration_sec, pdf_file_hash, metadata_json, asset_manifest, created_at')
    .eq('id', parsed.data)
    .maybeSingle()

  if (error) {
    throw createError({
      statusCode: 500,
      statusMessage: `Failed to fetch test: ${error.message}`,
    })
  }

  if (!testRow) {
    throw createError({ statusCode: 404, statusMessage: 'Test not found.' })
  }

  return {
    id: testRow.id,
    title: testRow.title,
    durationSec: testRow.duration_sec,
    pdfFileHash: testRow.pdf_file_hash,
    metadataJson: sanitizeTestMetadata(testRow.metadata_json),
    assetManifest: testRow.asset_manifest,
    createdAt: testRow.created_at,
  }
})
