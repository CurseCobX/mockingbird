import { getSupabaseAdmin } from '../../utils/supabase'
import { isAdminEmail } from '../../utils/auth'

export default defineOAuthGoogleEventHandler({
  async onSuccess(event, { user }) {
    const email = typeof user?.email === 'string' ? user.email.trim().toLowerCase() : ''
    if (!email) {
      return sendRedirect(event, '/unlock?error=missing_email')
    }

    const name = typeof user.name === 'string' ? user.name.trim() : email.split('@')[0]
    const avatarUrl = typeof user.picture === 'string' ? user.picture : null

    const supabase = getSupabaseAdmin()

    // Check existing user first so we never overwrite is_paid / submitted_utr / preferences
    const { data: existing, error: fetchError } = await supabase
      .from('users')
      .select('email, is_paid')
      .eq('email', email)
      .maybeSingle()

    if (fetchError) {
      console.error('Failed to look up user during Google OAuth:', fetchError)
      return sendRedirect(event, '/unlock?error=db_error')
    }

    if (existing) {
      await supabase
        .from('users')
        .update({ name, avatar_url: avatarUrl })
        .eq('email', email)
    }
    else {
      const { error: insertError } = await supabase
        .from('users')
        .insert({
          email,
          name,
          avatar_url: avatarUrl,
          is_paid: false,
        })

      if (insertError) {
        console.error('Failed to create user during Google OAuth:', insertError)
        return sendRedirect(event, '/unlock?error=db_error')
      }
    }

    await setUserSession(event, {
      user: {
        email,
        name,
        avatarUrl,
      },
      loggedInAt: Date.now(),
    })

    const hasAccess = Boolean(existing?.is_paid) || isAdminEmail(email)
    return sendRedirect(event, hasAccess ? '/dashboard' : '/unlock')
  },
  onError(event, error) {
    console.error('Google OAuth error:', error)
    return sendRedirect(event, '/unlock?error=oauth_failed')
  },
})
