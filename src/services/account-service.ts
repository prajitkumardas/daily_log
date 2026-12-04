import { getSupabase } from '../lib/supabase'
import type { Profile, SheetConnection } from '../types/finance'

export interface AccountResponse {
  profile: Profile
  connection: SheetConnection | null
}

export async function accessToken() {
  const { data, error } = await getSupabase().auth.getSession()
  if (error || !data.session?.access_token) throw new Error('Your session has expired. Please sign in again.')
  return data.session.access_token
}

export async function authenticatedFetch(input: RequestInfo | URL, init: RequestInit = {}) {
  const token = await accessToken()
  const headers = new Headers(init.headers)
  headers.set('Authorization', `Bearer ${token}`)
  const response = await fetch(input, { ...init, headers })
  if (response.status === 401) {
    await getSupabase().auth.signOut({ scope: 'local' }).catch(() => undefined)
  }
  return response
}

export async function loadAccount() {
  const response = await authenticatedFetch('/api/auth/session', { headers: { Accept: 'application/json' } })
  if (!response.ok) {
    const result = await response.json().catch(() => null) as { error?: string } | null
    throw new Error(result?.error ?? 'Could not load your account.')
  }
  return response.json() as Promise<AccountResponse>
}

export async function beginGoogleAuthorization(intent: 'create' | 'connect', spreadsheetId?: string) {
  const response = await authenticatedFetch('/api/auth/google', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ intent, spreadsheetId }),
  })
  const result = await response.json().catch(() => null) as { url?: string; error?: string } | null
  if (!response.ok || !result?.url) throw new Error(result?.error ?? 'Could not start Google authorization.')
  return result.url
}
