import { z } from 'zod'
import { requireAdminUser } from '../../../utils/auth'
import { getSupabaseAdmin } from '../../../utils/supabase'

const uuidSchema = z.string().uuid()

export default defineEventHandler(async (event) => {
  await requireAdminUser(event)

  const id = getRouterParam(event, 'id')
  const parsed = uuidSchema.safeParse(id)
  if (!parsed.success) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid test ID.' })
  }

  const testId = parsed.data
  const supabase = getSupabaseAdmin()

  const { data: testRow } = await supabase
    .from('tests')
    .select('asset_manifest')
    .eq('id', testId)
    .maybeSingle()

  if (testRow?.asset_manifest && typeof testRow.asset_manifest === 'object') {
    const filenames = new Set<string>()
    for (const files of Object.values(testRow.asset_manifest as Record<string, string[]>)) {
      if (Array.isArray(files)) {
        for (const f of files) {
          if (typeof f === 'string') filenames.add(`${testId}/${f}`)
        }
      }
    }
    const paths = [...filenames]
    if (paths.length > 0) {
      await supabase.storage.from('test-assets').remove(paths)
    }
  }

  const { error } = await supabase
    .from('tests')
    .delete()
    .eq('id', testId)

  if (error) {
    throw createError({
      statusCode: 500,
      statusMessage: `Failed to delete test: ${error.message}`,
    })
  }

  return { ok: true, id: testId }
})
