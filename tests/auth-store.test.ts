import type { AuthChangeEvent, Session } from '@supabase/supabase-js'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  onAuthStateChange: vi.fn(),
}))

vi.mock('../src/lib/supabase', () => ({
  isSupabaseConfigured: () => true,
  getSupabase: () => ({
    auth: {
      getSession: mocks.getSession,
      onAuthStateChange: mocks.onAuthStateChange,
    },
  }),
}))

import { useAuthStore } from '../src/stores/auth-store'

const session = (accessToken: string, userId = 'user-a'): Session => ({
  access_token: accessToken,
  refresh_token: 'refresh-token',
  expires_in: 3600,
  token_type: 'bearer',
  user: {
    id: userId,
    aud: 'authenticated',
    role: 'authenticated',
    email: 'user@example.com',
    created_at: '2026-12-05T00:00:00.000Z',
    app_metadata: {},
    user_metadata: {},
  },
})

describe('auth store session refresh', () => {
  beforeEach(() => {
    useAuthStore.setState({ session: null, status: 'idle', accountStatus: 'idle', error: '' })
    mocks.getSession.mockReset()
    mocks.onAuthStateChange.mockReset()
  })

  it('keeps same-user token refreshes seamless while loading a changed identity', async () => {
    let authListener: ((event: AuthChangeEvent, session: Session | null) => void) | undefined
    const initialSession = session('initial-access-token')
    const refreshedSession = session('refreshed-access-token')

    mocks.getSession.mockResolvedValue({ data: { session: initialSession }, error: null })
    mocks.onAuthStateChange.mockImplementation((listener) => {
      authListener = listener
      return { data: { subscription: { unsubscribe: vi.fn() } } }
    })

    await useAuthStore.getState().initialize()
    useAuthStore.getState().setAccountStatus('ready')
    authListener?.('TOKEN_REFRESHED', refreshedSession)

    expect(useAuthStore.getState().session?.access_token).toBe('refreshed-access-token')
    expect(useAuthStore.getState().accountStatus).toBe('ready')

    authListener?.('SIGNED_IN', session('other-access-token', 'user-b'))

    expect(useAuthStore.getState().accountStatus).toBe('loading')
  })
})
