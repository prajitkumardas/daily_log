import { requestOrigin, type ApiRequest, type ApiResponse } from '../_lib/http.js'
import { randomBytes } from 'node:crypto'
import { z } from 'zod'
import { oauthClient, scopes } from '../_lib/google.js'
import { setOAuthState } from '../_lib/session.js'
import { requireUser } from '../_lib/supabase.js'

const requestSchema = z.object({
  intent: z.enum(['create', 'connect']),
  spreadsheetId: z.string().trim().regex(/^[a-zA-Z0-9-_]{20,}$/).optional(),
}).refine((value) => value.intent !== 'connect' || value.spreadsheetId, { message: 'Spreadsheet ID is required.' })

export default async function handler(request: ApiRequest, response: ApiResponse) {
  if (request.method !== 'POST') return response.status(405).json({ error: 'Method not allowed' })
  try {
    const user = await requireUser(request, response)
    if (!user) return
    const parsed = requestSchema.safeParse(request.body)
    if (!parsed.success) return response.status(400).json({ error: 'Enter a valid Google Spreadsheet ID.' })
    const origin = requestOrigin(request)
    const state = randomBytes(32).toString('base64url')
    const { intent, spreadsheetId } = parsed.data
    await setOAuthState(response, { state, intent, userId: user.id, spreadsheetId })
    const url = oauthClient(origin).generateAuthUrl({ access_type: 'offline', prompt: 'consent', include_granted_scopes: true, scope: scopes, state })
    response.setHeader('Cache-Control', 'no-store')
    return response.status(200).json({ url })
  } catch { return response.status(500).json({ error: 'Google authentication is not configured.' }) }
}
