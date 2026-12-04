import { getAuthContext } from '../utils/auth'

const DISABLED_ROUTES = [
  '/cbt/maker',
  '/pdf-cropper',
  '/cbt/generate-answer-key',
  '/donate',
  '/updates',
]

const PROTECTED_PAGE_PREFIXES = [
  '/dashboard',
  '/test',
  '/analysis',
  '/notebook',
  '/leaderboard',
  '/settings',
  '/cbt',
  '/admin',
]

const PROTECTED_API_PREFIXES = [
  '/api/tests',
  '/api/asset',
  '/api/attempts',
  '/api/notebook',
  '/api/leaderboard',
  '/api/user',
  '/api/admin',
]

function matchesPrefix(path: string, prefix: string): boolean {
  return path === prefix || path.startsWith(`${prefix}/`)
}

export default defineEventHandler(async (event) => {
  const path = getRequestURL(event).pathname

  // Block disabled pdf2cbt authoring/public routes
  if (DISABLED_ROUTES.some(route => matchesPrefix(path, route))) {
    const ctx = await getAuthContext(event)
    if (!ctx.authenticated || !ctx.hasAccess) {
      return sendRedirect(event, '/unlock', 302)
    }
    return sendRedirect(event, '/dashboard', 302)
  }

  // Protected API routes (return strict 401/403 JSON errors)
  if (PROTECTED_API_PREFIXES.some(prefix => matchesPrefix(path, prefix))) {
    const ctx = await getAuthContext(event)
    if (!ctx.authenticated) {
      throw createError({
        statusCode: 401,
        statusMessage: 'Unauthorized: Google sign-in required.',
      })
    }
    // Passcode unlock endpoint checks passcode inside handler (no pre-existing access required)
    if (path === '/api/admin/unlock-console' || path === '/api/admin/lock-console') {
      return
    }
    if (!ctx.hasAccess) {
      throw createError({
        statusCode: 403,
        statusMessage: 'Forbidden: Paid access required.',
      })
    }
    if (matchesPrefix(path, '/api/admin') && !ctx.adminUnlocked) {
      throw createError({
        statusCode: 403,
        statusMessage: 'Forbidden: Admin passcode verification required.',
      })
    }
    return
  }

  // Protected page routes (server-redirect to /unlock if unpaid/unauthenticated)
  if (PROTECTED_PAGE_PREFIXES.some(prefix => matchesPrefix(path, prefix))) {
    const ctx = await getAuthContext(event)
    if (matchesPrefix(path, '/admin')) {
      if (!ctx.authenticated) {
        return sendRedirect(event, '/unlock', 302)
      }
      if (!ctx.adminUnlocked) {
        return sendRedirect(event, ctx.hasAccess ? '/dashboard' : '/unlock', 302)
      }
      return
    }
    if (!ctx.authenticated || !ctx.hasAccess) {
      return sendRedirect(event, '/unlock', 302)
    }
  }
})
