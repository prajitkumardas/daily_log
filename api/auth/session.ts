import type { ApiRequest, ApiResponse } from '../_lib/http.js'
import { getUserConnection } from '../_lib/connections.js'
import { requireUser } from '../_lib/supabase.js'

export default async function handler(request: ApiRequest, response: ApiResponse) {
  if (request.method !== 'GET') return response.status(405).json({ error: 'Method not allowed' })
  const user = await requireUser(request, response)
  if (!user) return
  try {
    const storedConnection = await getUserConnection(user.id)
    const connection = storedConnection ? {
      spreadsheetId: storedConnection.spreadsheetId,
      spreadsheetName: storedConnection.spreadsheetName,
      spreadsheetUrl: storedConnection.spreadsheetUrl,
      connectedEmail: storedConnection.connectedEmail,
      lastSyncedAt: storedConnection.lastSyncedAt,
    } : null
    const metadataName = user.user_metadata.name
    const name = typeof metadataName === 'string' && metadataName.trim() ? metadataName.trim() : user.email?.split('@')[0] ?? 'SpendSync User'
    response.setHeader('Cache-Control', 'no-store')
    return response.status(200).json({ profile: { id: user.id, name, email: user.email ?? '', picture: user.user_metadata.avatar_url, demo: false }, connection })
  } catch {
    return response.status(503).json({ error: 'Account configuration is temporarily unavailable.' })
  }
}
