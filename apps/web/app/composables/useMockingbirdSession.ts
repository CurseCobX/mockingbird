export interface MockingbirdUser {
  email: string
  name: string | null
  avatarUrl: string | null
  submittedUtr: string | null
  paidAt: string | null
  targetScore: number
  preferredCbtTheme: string
  leaderboardOptIn: boolean
}

export interface MockingbirdSessionState {
  authenticated: boolean
  isPaid: boolean
  isAdmin: boolean
  adminUnlocked?: boolean
  hasAccess: boolean
  minPrice: number
  user: MockingbirdUser | null
}

export function useMockingbirdSession() {
  const session = useState<MockingbirdSessionState | null>('mockingbird-session', () => null)

  async function refreshSession() {
    const requestFetch = useRequestFetch()
    try {
      const data = await requestFetch<MockingbirdSessionState>('/api/auth/session')
      session.value = data
      return data
    }
    catch {
      session.value = {
        authenticated: false,
        isPaid: false,
        isAdmin: false,
        hasAccess: false,
        minPrice: 250,
        user: null,
      }
      return session.value
    }
  }

  async function logout() {
    await $fetch('/api/auth/logout', { method: 'POST' })
    session.value = {
      authenticated: false,
      isPaid: false,
      isAdmin: false,
      hasAccess: false,
      minPrice: session.value?.minPrice ?? 250,
      user: null,
    }
    await navigateTo('/unlock')
  }

  return {
    session,
    refreshSession,
    logout,
  }
}
