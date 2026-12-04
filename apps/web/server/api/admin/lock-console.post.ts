import { requireAuthenticatedUser } from '../../utils/auth'

export default defineEventHandler(async (event) => {
  await requireAuthenticatedUser(event)
  const existingSession = await getUserSession(event)
  await setUserSession(event, {
    ...existingSession,
    user: {
      ...(existingSession?.user || {}),
      adminUnlocked: false,
      adminUnlockedAt: null,
    },
  })
  return { ok: true, adminUnlocked: false }
})
