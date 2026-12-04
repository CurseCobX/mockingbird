import { z } from 'zod'
import { requireAdminUser } from '../../../utils/auth'
import { getSupabaseAdmin } from '../../../utils/supabase'

const uuidSchema = z.string().uuid()
const updateTestSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  durationSec: z.number().int().min(60).max(86400).optional(),
})

export default defineEventHandler(async (event) => {
  await requireAdminUser(event)

  const id = getRouterParam(event, 'id')
  const parsedId = uuidSchema.safeParse(id)
  if (!parsedId.success) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid test ID.' })
  }

  const body = await readBody(event)
  const parsedBody = updateTestSchema.safeParse(body)
  if (!parsedBody.success) {
    throw createError({
      statusCode: 400,
      statusMessage: parsedBody.error.issues[0]?.message || 'Invalid test update payload.',
    })
  }

  const supabase = getSupabaseAdmin()
  const { data: existing, error: fetchError } = await supabase
    .from('tests')
    .select('id, title, duration_sec, metadata_json')
    .eq('id', parsedId.data)
    .maybeSingle()

  if (fetchError) {
    throw createError({ statusCode: 500, statusMessage: `Failed loading test: ${fetchError.message}` })
  }
  if (!existing) {
    throw createError({ statusCode: 404, statusMessage: 'Test not found.' })
  }

  const nextTitle = parsedBody.data.title ?? existing.title
  const nextDuration = parsedBody.data.durationSec ?? existing.duration_sec
  const metadataJson = structuredClone((existing.metadata_json || {}) as Record<string, unknown>)
  const existingConfig = (metadataJson.testConfig || {}) as Record<string, unknown>

  metadataJson.testConfig = {
    ...existingConfig,
    testName: nextTitle,
    testDurationInSeconds: nextDuration,
  }

  const { error: updateError } = await supabase
    .from('tests')
    .update({
      title: nextTitle,
      duration_sec: nextDuration,
      metadata_json: metadataJson,
    })
    .eq('id', parsedId.data)

  if (updateError) {
    throw createError({ statusCode: 500, statusMessage: `Failed updating test: ${updateError.message}` })
  }

  return {
    ok: true,
    id: parsedId.data,
    title: nextTitle,
    durationSec: nextDuration,
  }
})
