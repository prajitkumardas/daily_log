import { requestOrigin, type ApiRequest, type ApiResponse } from '../_lib/http.js'
import { google } from 'googleapis'
import { initializeSpreadsheet, oauthClient } from '../_lib/google.js'
import { clearOAuthState, getOAuthState, setSession, type SecureSession } from '../_lib/session.js'

type CallbackPhase = 'state' | 'token' | 'profile' | 'spreadsheet' | 'session'

function failureMetadata(error: unknown) {
  if (!error || typeof error !== 'object') return {}
  const value = error as { code?: unknown; status?: unknown; response?: { status?: unknown } }
  return {
    code: typeof value.code === 'string' || typeof value.code === 'number' ? value.code : undefined,
    status: typeof value.response?.status === 'number' ? value.response.status : typeof value.status === 'number' ? value.status : undefined,
  }
}

export default async function handler(request: ApiRequest, response: ApiResponse) {
  const origin = requestOrigin(request)
  let phase: CallbackPhase = 'state'
  try {
    const oauthState = await getOAuthState(request)
    if (!oauthState || oauthState.state !== request.query.state || typeof request.query.code !== 'string') throw new Error('INVALID_OAUTH_STATE')
    phase = 'token'
    const client = oauthClient(origin)
    const { tokens } = await client.getToken(request.query.code)
    client.setCredentials(tokens)
    phase = 'profile'
    const oauth = google.oauth2({ version: 'v2', auth: client })
    const { data: user } = await oauth.userinfo.get()
    if (!user.id || !user.email) throw new Error('MISSING_USER_PROFILE')
    phase = 'spreadsheet'
    const sheets = google.sheets({ version: 'v4', auth: client })
    let spreadsheetId = oauthState.spreadsheetId
    if (oauthState.intent === 'create') {
      const created = await sheets.spreadsheets.create({ requestBody: { properties: { title: 'SpendSync — Personal Finance' } } })
      spreadsheetId = created.data.spreadsheetId ?? undefined
    }
    if (!spreadsheetId) throw new Error('MISSING_SPREADSHEET')
    const spreadsheetName = await initializeSpreadsheet(sheets, spreadsheetId)
    const session: SecureSession = {
      user: { id: user.id, name: user.name ?? user.email, email: user.email, picture: user.picture ?? undefined },
      tokens: { accessToken: tokens.access_token ?? undefined, refreshToken: tokens.refresh_token ?? undefined, expiryDate: tokens.expiry_date ?? undefined },
      connection: { spreadsheetId, spreadsheetName, spreadsheetUrl: `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`, connectedEmail: user.email, lastSyncedAt: new Date().toISOString() },
    }
    phase = 'session'
    clearOAuthState(response)
    await setSession(response, session)
    return response.redirect(302, `${origin}/auth/complete`)
  } catch (error: unknown) {
    console.error('Google OAuth callback failed.', { phase, ...failureMetadata(error) })
    return response.redirect(302, `${origin}/auth/complete?error=${phase}`)
  }
}
