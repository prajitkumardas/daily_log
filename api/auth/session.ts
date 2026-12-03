import type { ApiRequest, ApiResponse } from '../_lib/http.js'
import { getSession } from '../_lib/session.js'

export default async function handler(request: ApiRequest, response: ApiResponse) {
  if (request.method !== 'GET') return response.status(405).json({ error: 'Method not allowed' })
  const session = await getSession(request)
  if (!session) return response.status(401).json({ error: 'Not authenticated' })
  response.setHeader('Cache-Control', 'no-store')
  return response.status(200).json({ profile: { id: session.user.id, name: session.user.name, email: session.user.email, picture: session.user.picture, demo: false }, connection: session.connection ?? null })
}
