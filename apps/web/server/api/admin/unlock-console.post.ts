import { timingSafeEqual } from 'node:crypto'
import { z } from 'zod'
import { requireAuthenticatedUser } from '../../utils/auth'

const unlockSchema = z.object({
  passcode: z.string().min(1),
})

function verifyPasscode(provided: string, expected: string): boolean {
  const a = Buffer.from(provided, 'utf8')
  const b = Buffer.from(expected, 'utf8')
  if (a.length !== b.length) return false
  return timingSafeEqual(a, b)
}

export default defineEventHandler(async (event) => {
  await requireAuthenticatedUser(event)

  const body = await readBody(event)
  const parsed = unlockSchema.safeParse(body)
  if (!parsed.success) {
    throw createError({ statusCode: 400, statusMessage: 'Passcode is required.' })
  }

  const config = useRuntimeConfig()
  const expectedPasscode = (config.adminPasscode || '11jan2009').trim()

  if (!verifyPasscode(parsed.data.passcode.trim(), expectedPasscode)) {
    throw createError({ statusCode: 403, statusMessage: 'Invalid passcode.' })
  }

  const existingSession = await getUserSession(event)
  await setUserSession(event, {
    ...existingSession,
    user: {
      ...(existingSession?.user || {}),
      adminUnlocked: true,
      adminUnlockedAt: Date.now(),
    },
  })

  return { ok: true, adminUnlocked: true }
})
