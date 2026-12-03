import { requestOrigin, type ApiRequest, type ApiResponse } from '../_lib/http.js'
import { randomBytes } from 'node:crypto'
import { oauthClient, scopes } from '../_lib/google.js'
import { setOAuthState } from '../_lib/session.js'

export default async function handler(request: ApiRequest, response: ApiResponse) {
  if (request.method !== 'GET') return response.status(405).json({ error: 'Method not allowed' })
  try {
    const origin = requestOrigin(request)
    const state = randomBytes(32).toString('base64url')
    const intent = request.query.intent === 'connect' ? 'connect' : 'create'
    const spreadsheetId = typeof request.query.spreadsheetId === 'string' ? request.query.spreadsheetId.trim() : undefined
    if (intent === 'connect' && (!spreadsheetId || !/^[a-zA-Z0-9-_]{20,}$/.test(spreadsheetId))) return response.status(400).json({ error: 'Invalid spreadsheet ID.' })
    await setOAuthState(response, { state, intent, spreadsheetId })
    const url = oauthClient(origin).generateAuthUrl({ access_type: 'offline', prompt: 'consent', include_granted_scopes: true, scope: scopes, state })
    return response.redirect(302, url)
  } catch { return response.status(500).json({ error: 'Google authentication is not configured.' }) }
}
