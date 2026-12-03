import { createHash, randomBytes } from 'node:crypto'
import { EncryptJWT, jwtDecrypt } from 'jose'
import { parseCookie, stringifySetCookie } from 'cookie'
import type { ApiRequest, ApiResponse } from './http.js'

export interface SecureSession {
  user: { id: string; name: string; email: string; picture?: string }
  tokens: { accessToken?: string; refreshToken?: string; expiryDate?: number }
  connection?: { spreadsheetId: string; spreadsheetName: string; spreadsheetUrl: string; connectedEmail: string; lastSyncedAt?: string }
}

const sessionCookie = 'spendsync_session'
const stateCookie = 'spendsync_oauth_state'

function key() {
  const secret = process.env.SESSION_SECRET
  if (!secret || secret.length < 32) throw new Error('SESSION_SECRET must contain at least 32 characters.')
  return createHash('sha256').update(secret).digest()
}

async function encrypt(payload: Record<string, unknown>, ttl = '30d') {
  return new EncryptJWT(payload).setProtectedHeader({ alg: 'dir', enc: 'A256GCM' }).setIssuedAt().setExpirationTime(ttl).encrypt(key())
}

async function decrypt<T>(token: string): Promise<T> {
  const { payload } = await jwtDecrypt(token, key())
  return payload as T
}

const secure = process.env.NODE_ENV === 'production'
const baseCookie = { httpOnly: true, secure, sameSite: 'lax' as const, path: '/' }

export async function setSession(response: ApiResponse, session: SecureSession) {
  const value = await encrypt(session as unknown as Record<string, unknown>)
  const csrf = randomBytes(24).toString('base64url')
  response.setHeader('Set-Cookie', [
    stringifySetCookie({ name: sessionCookie, value, ...baseCookie, maxAge: 60 * 60 * 24 * 30 }),
    stringifySetCookie({ name: 'spendsync_csrf', value: csrf, secure, sameSite: 'strict', path: '/', maxAge: 60 * 60 * 24 * 30 }),
  ])
}

export async function getSession(request: ApiRequest) {
  const token = parseCookie(request.headers.cookie ?? '')[sessionCookie]
  if (!token) return null
  try { return await decrypt<SecureSession>(token) } catch { return null }
}

export async function setOAuthState(response: ApiResponse, payload: { state: string; intent: string; spreadsheetId?: string }) {
  const value = await encrypt(payload, '10m')
  response.setHeader('Set-Cookie', stringifySetCookie({ name: stateCookie, value, ...baseCookie, maxAge: 600 }))
}

export async function getOAuthState(request: ApiRequest) {
  const value = parseCookie(request.headers.cookie ?? '')[stateCookie]
  return value ? decrypt<{ state: string; intent: string; spreadsheetId?: string }>(value).catch(() => null) : null
}

export function clearOAuthState(response: ApiResponse) {
  response.setHeader('Set-Cookie', stringifySetCookie({ name: stateCookie, value: '', ...baseCookie, maxAge: 0 }))
}

export function requireCsrf(request: ApiRequest) {
  const cookies = parseCookie(request.headers.cookie ?? '')
  const header = request.headers['x-csrf-token']
  return typeof header === 'string' && !!cookies.spendsync_csrf && header === cookies.spendsync_csrf
}
