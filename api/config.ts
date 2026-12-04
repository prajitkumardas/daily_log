import type { ApiRequest, ApiResponse } from './_lib/http.js'

export default function handler(request: ApiRequest, response: ApiResponse) {
  if (request.method !== 'GET') return response.status(405).json({ error: 'Method not allowed' })
  response.setHeader('Cache-Control', 'no-store')
  return response.status(200).json({
    accountAuthConfigured: Boolean(
      process.env.SUPABASE_URL &&
      process.env.SUPABASE_SERVICE_ROLE_KEY
    ),
    googleOAuthConfigured: Boolean(
      process.env.GOOGLE_CLIENT_ID &&
      process.env.GOOGLE_CLIENT_SECRET &&
      process.env.SESSION_SECRET &&
      process.env.SESSION_SECRET.length >= 32,
    ),
  })
}
