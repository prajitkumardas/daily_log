import type { Session } from '@supabase/supabase-js'
import { create } from 'zustand'
import { getSupabase, isSupabaseConfigured } from '../lib/supabase'

type LoadStatus = 'idle' | 'loading' | 'ready' | 'error'

interface AuthState {
  session: Session | null
  status: LoadStatus
  accountStatus: LoadStatus
  error: string
  initialize: () => Promise<void>
  signIn: (email: string, password: string) => Promise<void>
  signUp: (name: string, email: string, password: string) => Promise<{ confirmationRequired: boolean }>
  signOut: () => Promise<void>
  setAccountStatus: (status: LoadStatus, error?: string) => void
}

let initialization: Promise<void> | undefined
let listening = false

const messageFor = (error: unknown) => error instanceof Error ? error.message : 'Authentication failed. Please try again.'

export const useAuthStore = create<AuthState>((set) => ({
  session: null,
  status: 'idle',
  accountStatus: 'idle',
  error: '',
  initialize: async () => {
    if (initialization) return initialization
    initialization = (async () => {
      if (!isSupabaseConfigured()) {
        set({ status: 'error', accountStatus: 'error', error: 'Account authentication is not configured.' })
        return
      }
      set({ status: 'loading', error: '' })
      const supabase = getSupabase()
      const { data, error } = await supabase.auth.getSession()
      if (error) {
        set({ status: 'error', error: messageFor(error) })
        return
      }
      set({ session: data.session, status: 'ready' })
      if (!listening) {
        listening = true
        supabase.auth.onAuthStateChange((_event, session) => {
          // Token refreshes happen when a backgrounded tab becomes active again.
          // Keep same-user refreshes invisible, but retain the loading boundary
          // when the authenticated identity actually changes.
          set((state) => ({
            session,
            status: 'ready',
            accountStatus: state.session?.user.id === session?.user.id
              ? state.accountStatus
              : session ? 'loading' : 'ready',
            error: '',
          }))
        })
      }
    })()
    return initialization
  },
  signIn: async (email, password) => {
    set({ error: '' })
    const { error } = await getSupabase().auth.signInWithPassword({ email: email.trim(), password })
    if (error) {
      const message = error.message === 'Invalid login credentials' ? 'Incorrect email or password.' : messageFor(error)
      set({ error: message })
      throw new Error(message)
    }
  },
  signUp: async (name, email, password) => {
    set({ error: '' })
    const { data, error } = await getSupabase().auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: { name: name.trim() },
        emailRedirectTo: `${window.location.origin}/login`,
      },
    })
    if (error) {
      const message = messageFor(error)
      set({ error: message })
      throw new Error(message)
    }
    return { confirmationRequired: !data.session }
  },
  signOut: async () => {
    const supabase = getSupabase()
    const { error } = await supabase.auth.signOut()
    if (error) {
      const { error: localError } = await supabase.auth.signOut({ scope: 'local' })
      if (localError) throw error
    }
    set({ session: null, accountStatus: 'ready', error: '' })
  },
  setAccountStatus: (accountStatus, error = '') => set({ accountStatus, error }),
}))
