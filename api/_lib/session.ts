import { createHash } from 'node:crypto'
import { EncryptJWT, jwtDecrypt } from 'jose'
import { parseCookie, stringifySetCookie } from 'cookie'
import type { ApiRequest, ApiResponse } from './http.js'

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

export async function setOAuthState(response: ApiResponse, payload: { state: string; intent: string; userId: string; spreadsheetId?: string }) {
  const value = await encrypt(payload, '10m')
  response.setHeader('Set-Cookie', stringifySetCookie({ name: stateCookie, value, ...baseCookie, maxAge: 600 }))
}

export async function getOAuthState(request: ApiRequest) {
  const value = parseCookie(request.headers.cookie ?? '')[stateCookie]
  return value ? decrypt<{ state: string; intent: string; userId: string; spreadsheetId?: string }>(value).catch(() => null) : null
}

export function clearOAuthState(response: ApiResponse) {
  response.setHeader('Set-Cookie', stringifySetCookie({ name: stateCookie, value: '', ...baseCookie, maxAge: 0 }))
}
