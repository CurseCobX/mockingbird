const DISABLED_PREFIXES = [
  '/cbt/maker',
  '/pdf-cropper',
  '/cbt/generate-answer-key',
  '/donate',
  '/updates',
]

const PROTECTED_PREFIXES = [
  '/dashboard',
  '/test',
  '/analysis',
  '/notebook',
  '/leaderboard',
  '/cbt',
  '/admin',
]

function matchesPrefix(path: string, prefix: string): boolean {
  return path === prefix || path.startsWith(`${prefix}/`)
}

export default defineNuxtRouteMiddleware(async (to) => {
  if (DISABLED_PREFIXES.some(p => matchesPrefix(to.path, p))) {
    return navigateTo('/dashboard')
  }

  const { session, refreshSession } = useMockingbirdSession()
  if (!session.value || import.meta.server) {
    await refreshSession()
  }

  const state = session.value
  const isProtected = PROTECTED_PREFIXES.some(p => matchesPrefix(to.path, p))

  if (isProtected) {
    if (!state?.authenticated || !state?.hasAccess) {
      return navigateTo('/unlock')
    }
    if (matchesPrefix(to.path, '/admin') && !state.isAdmin) {
      return navigateTo('/dashboard')
    }
  }

  if (to.path === '/unlock' && state?.authenticated && state?.hasAccess) {
    return navigateTo('/dashboard')
  }
})
