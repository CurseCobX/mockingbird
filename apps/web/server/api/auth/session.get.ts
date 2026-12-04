import { getAuthContext } from '../../utils/auth'

export default defineEventHandler(async (event) => {
  const ctx = await getAuthContext(event)
  const config = useRuntimeConfig()

  return {
    authenticated: ctx.authenticated,
    isPaid: ctx.isPaid,
    isAdmin: ctx.isAdmin,
    adminUnlocked: ctx.adminUnlocked,
    hasAccess: ctx.hasAccess,
    minPrice: Math.max(250, Number(config.minPrice || 250)),
    user: ctx.user
      ? {
          email: ctx.user.email,
          name: ctx.user.name,
          avatarUrl: ctx.user.avatar_url,
          submittedUtr: ctx.user.submitted_utr,
          paidAt: ctx.user.paid_at,
          targetScore: ctx.user.target_score,
          preferredCbtTheme: ctx.user.preferred_cbt_theme,
          leaderboardOptIn: ctx.user.leaderboard_opt_in,
        }
      : null,
  }
})
