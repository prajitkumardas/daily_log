import { createHash } from 'node:crypto'
import { EncryptJWT, jwtDecrypt } from 'jose'
import type { Credentials } from 'google-auth-library'
import { oauthClient } from './google.js'
import { supabaseAdmin } from './supabase.js'

export interface StoredConnection {
  userId: string
  spreadsheetId: string
  spreadsheetName: string
  spreadsheetUrl: string
  connectedEmail: string
  lastSyncedAt?: string
}

interface ConnectionRow {
  user_id: string
  spreadsheet_id: string
  spreadsheet_name: string
  spreadsheet_url: string
  google_email: string
  encrypted_google_tokens: string
  last_synced_at: string | null
}

function encryptionKey() {
  const secret = process.env.CONNECTION_ENCRYPTION_SECRET ?? process.env.SESSION_SECRET
  if (!secret || secret.length < 32) throw new Error('Connection encryption secret must contain at least 32 characters.')
  return createHash('sha256').update(secret).digest()
}

async function encryptTokens(tokens: Credentials) {
  return new EncryptJWT(tokens as Record<string, unknown>)
    .setProtectedHeader({ alg: 'dir', enc: 'A256GCM' })
    .setIssuedAt()
    .encrypt(encryptionKey())
}

async function decryptTokens(value: string) {
  const { payload } = await jwtDecrypt(value, encryptionKey())
  return payload as Credentials
}

function toConnection(row: ConnectionRow): StoredConnection {
  return {
    userId: row.user_id,
    spreadsheetId: row.spreadsheet_id,
    spreadsheetName: row.spreadsheet_name,
    spreadsheetUrl: row.spreadsheet_url,
    connectedEmail: row.google_email,
    lastSyncedAt: row.last_synced_at ?? undefined,
  }
}

async function connectionRow(userId: string) {
  const { data, error } = await supabaseAdmin()
    .from('user_connections')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle()
  if (error) throw error
  return data as ConnectionRow | null
}

export async function getUserConnection(userId: string) {
  const row = await connectionRow(userId)
  return row ? toConnection(row) : null
}

export async function saveUserConnection(input: StoredConnection, tokens: Credentials) {
  const now = new Date().toISOString()
  const { error } = await supabaseAdmin().from('user_connections').upsert({
    user_id: input.userId,
    spreadsheet_id: input.spreadsheetId,
    spreadsheet_name: input.spreadsheetName,
    spreadsheet_url: input.spreadsheetUrl,
    google_email: input.connectedEmail,
    encrypted_google_tokens: await encryptTokens(tokens),
    last_synced_at: input.lastSyncedAt ?? null,
    updated_at: now,
  }, { onConflict: 'user_id' })
  if (error) throw error
}

export async function removeUserConnection(userId: string) {
  const { error } = await supabaseAdmin().from('user_connections').delete().eq('user_id', userId)
  if (error) throw error
}

export async function updateLastSyncedAt(userId: string, value: string) {
  const { error } = await supabaseAdmin().from('user_connections').update({ last_synced_at: value, updated_at: value }).eq('user_id', userId)
  if (error) throw error
}

export async function googleClientForUser(userId: string) {
  const row = await connectionRow(userId)
  if (!row) return null
  const client = oauthClient(process.env.APP_URL)
  let credentials = await decryptTokens(row.encrypted_google_tokens)
  let tokensChanged = false
  client.setCredentials(credentials)
  client.on('tokens', (tokens) => {
    credentials = { ...credentials, ...tokens }
    tokensChanged = true
  })
  return {
    client,
    connection: toConnection(row),
    persistTokens: async () => {
      if (!tokensChanged) return
      const { error } = await supabaseAdmin().from('user_connections').update({ encrypted_google_tokens: await encryptTokens(credentials), updated_at: new Date().toISOString() }).eq('user_id', userId)
      if (error) throw error
      tokensChanged = false
    },
  }
}
