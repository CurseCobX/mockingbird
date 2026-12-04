import { z } from 'zod'
import { requirePaidUserForAsset } from '../../../utils/auth'
import { getSupabaseAdmin } from '../../../utils/supabase'

const uuidSchema = z.string().uuid()

export default defineEventHandler(async (event) => {
  await requirePaidUserForAsset(event)

  const rawTestId = getRouterParam(event, 'testId')
  const rawFilename = getRouterParam(event, 'filename')

  const parsedTestId = uuidSchema.safeParse(rawTestId)
  if (!parsedTestId.success) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid test ID.' })
  }

  const filename = rawFilename ? decodeURIComponent(rawFilename) : ''
  if (
    !filename
    || filename.includes('..')
    || filename.includes('/')
    || filename.includes('\\')
    || !filename.toLowerCase().endsWith('.png')
  ) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid asset filename.' })
  }

  const supabase = getSupabaseAdmin()
  const storagePath = `${parsedTestId.data}/${filename}`

  const { data, error } = await supabase.storage
    .from('test-assets')
    .download(storagePath)

  if (error || !data) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Test asset not found.',
    })
  }

  const arrayBuffer = await data.arrayBuffer()
  setResponseHeader(event, 'Content-Type', 'image/png')
  setResponseHeader(event, 'Cache-Control', 'private, max-age=86400, immutable')
  return Buffer.from(arrayBuffer)
})
