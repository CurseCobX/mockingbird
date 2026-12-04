import path from 'node:path'
import { requireAdminUser } from '../../utils/auth'
import { getSupabaseAdmin } from '../../utils/supabase'
import { parsePngFilename } from '../../utils/testPackage'

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export default defineEventHandler(async (event) => {
  await requireAdminUser(event)

  const parts = await readMultipartFormData(event)
  if (!parts || parts.length === 0) {
    throw createError({ statusCode: 400, statusMessage: 'Multipart form data is required.' })
  }

  let testId = ''
  let filename = ''
  let fileBuffer: Buffer | null = null

  for (const part of parts) {
    if (part.name === 'testId' && part.data?.length) {
      testId = Buffer.from(part.data).toString('utf8').trim()
    }
    else if (part.name === 'filename' && part.data?.length) {
      filename = path.posix.basename(Buffer.from(part.data).toString('utf8').trim().replace(/\\/g, '/'))
    }
    else if (part.name === 'file' && part.data?.length) {
      fileBuffer = Buffer.from(part.data)
    }
  }

  if (!UUID_REGEX.test(testId)) {
    throw createError({ statusCode: 400, statusMessage: 'Valid testId UUID is required.' })
  }
  if (!filename || !parsePngFilename(filename)) {
    throw createError({ statusCode: 400, statusMessage: 'Valid question PNG filename is required.' })
  }
  if (!fileBuffer) {
    throw createError({ statusCode: 400, statusMessage: 'PNG file data is missing.' })
  }

  const supabase = getSupabaseAdmin()
  const { error } = await supabase.storage
    .from('test-assets')
    .upload(`${testId}/${filename}`, fileBuffer, {
      contentType: 'image/png',
      upsert: true,
    })

  if (error) {
    throw createError({
      statusCode: 500,
      statusMessage: `Failed storing ${filename}: ${error.message}`,
    })
  }

  return { ok: true, filename }
})
