import path from 'node:path'
import { z } from 'zod'
import { requireAdminUser } from '../../utils/auth'
import { finalizeAndSaveTestPackage, parsePngFilename } from '../../utils/testPackage'

const finalizeSchema = z.object({
  testId: z.string().uuid(),
  title: z.string().max(200).optional(),
  durationSec: z.number().int().positive().max(86400).nullable().optional(),
  filenames: z.array(z.string().min(1)).min(1),
  zipDataJson: z.record(z.string(), z.unknown()).nullable(),
  answerKeyJson: z.record(z.string(), z.unknown()),
})

export default defineEventHandler(async (event) => {
  await requireAdminUser(event)

  const body = await readBody(event)
  const parsed = finalizeSchema.safeParse(body)
  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: parsed.error.issues[0]?.message || 'Invalid finalize-upload payload.',
    })
  }

  const pngEntries = parsed.data.filenames
    .map(raw => parsePngFilename(path.posix.basename(raw.replace(/\\/g, '/'))))
    .filter((item): item is NonNullable<typeof item> => Boolean(item))

  return finalizeAndSaveTestPackage({
    testId: parsed.data.testId,
    titleOverride: parsed.data.title,
    durationOverride: parsed.data.durationSec,
    zipDataJson: parsed.data.zipDataJson,
    answerKeyJson: parsed.data.answerKeyJson,
    pngEntries,
  })
})
