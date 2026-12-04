import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { z } from 'zod'
import { requireAdminUser } from '../../utils/auth'
import { getSupabaseAdmin } from '../../utils/supabase'
import { parsePngFilename } from '../../utils/testPackage'

const initUploadSchema = z.object({
  filenames: z.array(z.string().min(1).max(240)).min(1).max(1200),
})

export default defineEventHandler(async (event) => {
  await requireAdminUser(event)

  const body = await readBody(event)
  const parsed = initUploadSchema.safeParse(body)
  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: parsed.error.issues[0]?.message || 'Invalid init-upload payload.',
    })
  }

  const sanitizedFilenames: string[] = []
  for (const raw of parsed.data.filenames) {
    const base = path.posix.basename(raw.replace(/\\/g, '/'))
    if (!parsePngFilename(base)) {
      throw createError({
        statusCode: 400,
        statusMessage: `Invalid question asset filename: ${base}`,
      })
    }
    sanitizedFilenames.push(base)
  }

  const testId = randomUUID()
  const supabase = getSupabaseAdmin()
  const uploads: Array<{ filename: string, signedUrl: string, token: string }> = []

  const CHUNK_SIZE = 20
  for (let i = 0; i < sanitizedFilenames.length; i += CHUNK_SIZE) {
    const slice = sanitizedFilenames.slice(i, i + CHUNK_SIZE)
    const batch = await Promise.all(
      slice.map(async (filename) => {
        const storagePath = `${testId}/${filename}`
        const { data, error } = await supabase.storage
          .from('test-assets')
          .createSignedUploadUrl(storagePath, { upsert: true })

        if (error || !data?.signedUrl) {
          throw createError({
            statusCode: 500,
            statusMessage: `Failed creating signed upload URL for ${filename}: ${error?.message || 'Unknown error'}`,
          })
        }

        return {
          filename,
          signedUrl: data.signedUrl,
          token: data.token,
        }
      }),
    )
    uploads.push(...batch)
  }

  return {
    testId,
    uploads,
  }
})
