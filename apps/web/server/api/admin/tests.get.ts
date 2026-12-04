import { requireAdminUser } from '../../utils/auth'
import { getSupabaseAdmin } from '../../utils/supabase'

export default defineEventHandler(async (event) => {
  await requireAdminUser(event)
  const supabase = getSupabaseAdmin()

  const { data, error } = await supabase
    .from('tests')
    .select('id, title, duration_sec, pdf_file_hash, asset_manifest, created_at')
    .order('created_at', { ascending: false })

  if (error) {
    throw createError({
      statusCode: 500,
      statusMessage: `Failed to fetch tests: ${error.message}`,
    })
  }

  return (data || []).map(row => ({
    id: row.id,
    title: row.title,
    durationSec: row.duration_sec,
    pdfFileHash: row.pdf_file_hash,
    questionCount: row.asset_manifest ? Object.keys(row.asset_manifest).length : 0,
    createdAt: row.created_at,
  }))
})
