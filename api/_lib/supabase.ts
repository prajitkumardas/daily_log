import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js'
import type { ApiRequest, ApiResponse } from './http.js'

type UserConnectionRow = {
  user_id: string
  spreadsheet_id: string
  spreadsheet_name: string
  spreadsheet_url: string
  google_email: string
  encrypted_google_tokens: string
  last_synced_at: string | null
  created_at: string
  updated_at: string
}

export interface Database {
  public: {
    Tables: {
      user_connections: {
        Row: UserConnectionRow
        Insert: Omit<UserConnectionRow, 'created_at' | 'updated_at'> & { created_at?: string; updated_at?: string }
        Update: Partial<UserConnectionRow>
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}

let cachedAdmin: SupabaseClient<Database> | undefined

export function supabaseAdmin() {
  if (cachedAdmin) return cachedAdmin
  const url = process.env.SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !serviceRoleKey) throw new Error('Supabase server credentials are not configured.')
  cachedAdmin = createClient<Database>(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
  return cachedAdmin
}

export function bearerToken(request: ApiRequest) {
  const authorization = request.headers.authorization
  if (!authorization?.startsWith('Bearer ')) return null
  const token = authorization.slice('Bearer '.length).trim()
  return token || null
}

export async function requireUser(request: ApiRequest, response: ApiResponse): Promise<User | null> {
  const token = bearerToken(request)
  if (!token) {
    response.status(401).json({ error: 'Authentication required.' })
    return null
  }
  const { data, error } = await supabaseAdmin().auth.getUser(token)
  if (error || !data.user) {
    response.status(401).json({ error: 'Your session has expired. Please sign in again.' })
    return null
  }
  return data.user
}
