import type { ApiRequest, ApiResponse } from '../_lib/http.js'
import { google } from 'googleapis'
import { googleClientForUser, updateLastSyncedAt } from '../_lib/connections.js'
import { isGoogleConnectionError } from '../_lib/google.js'
import { requireUser } from '../_lib/supabase.js'

export default async function handler(request: ApiRequest, response: ApiResponse) {
  if (request.method !== 'GET') return response.status(405).json({ error: 'Method not allowed' })
  const user = await requireUser(request, response)
  if (!user) return
  try {
    const context = await googleClientForUser(user.id)
    if (!context) return response.status(409).json({ error: 'Google Sheet setup is required.', code: 'CONNECTION_REQUIRED' })
    const spreadsheetId = context.connection.spreadsheetId
    const sheets = google.sheets({ version: 'v4', auth: context.client })
    const result = await sheets.spreadsheets.values.batchGet({ spreadsheetId, ranges: ["'Transactions'!A2:N", "'Monthly Budgets'!A2:G", "'Categories'!A2:L"] })
    const transactions = (result.data.valueRanges?.[0].values ?? []).filter((row) => row[0] && !row[12]).map((row) => ({ id: String(row[0]), date: String(row[1]), type: String(row[2]), amount: Number(row[3]), category: String(row[4]), description: String(row[5]), paymentMethod: String(row[6]), notes: String(row[7] ?? ''), createdAt: String(row[8]), updatedAt: String(row[9]), version: Number(row[10] ?? 1), syncStatus: 'synced', categoryId: row[13] ? String(row[13]) : undefined }))
    const budgets = (result.data.valueRanges?.[1].values ?? []).filter((row) => row[0]).map((row) => ({ id: String(row[0]), month: String(row[1]), category: String(row[2]), amount: Number(row[3]), updatedAt: String(row[4]), syncStatus: 'synced', categoryId: row[6] ? String(row[6]) : undefined }))
    const categories = (result.data.valueRanges?.[2].values ?? []).filter((row) => row[0]).map((row) => ({ id: String(row[0]), name: String(row[1]), type: String(row[2]), icon: String(row[3] || 'Ellipsis'), color: String(row[4] || '#64748b'), description: String(row[5] ?? ''), isDefault: String(row[6]).toLowerCase() === 'true', active: String(row[7]).toLowerCase() !== 'false', displayOrder: Number(row[8] ?? 0), createdAt: String(row[9]), updatedAt: String(row[10]), syncStatus: 'synced' }))
    const syncedAt = new Date().toISOString()
    await context.persistTokens()
    await updateLastSyncedAt(user.id, syncedAt)
    response.setHeader('Cache-Control', 'no-store')
    return response.status(200).json({ transactions, budgets, categories, syncedAt })
  } catch (error: unknown) {
    if (isGoogleConnectionError(error)) return response.status(409).json({ error: 'The saved Google connection is no longer accessible. Reconnect it from Settings.', code: 'CONNECTION_INVALID' })
    return response.status(503).json({ error: 'Could not refresh Google Sheets. Local records were not changed.' })
  }
}
