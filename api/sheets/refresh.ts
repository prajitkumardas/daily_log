import type { ApiRequest, ApiResponse } from '../_lib/http.js'
import { google } from 'googleapis'
import { authenticatedClient } from '../_lib/google.js'
import { getSession, setSession } from '../_lib/session.js'

export default async function handler(request: ApiRequest, response: ApiResponse) {
  if (request.method !== 'GET') return response.status(405).json({ error: 'Method not allowed' })
  const session = await getSession(request)
  if (!session?.connection) return response.status(401).json({ error: 'Authorization required.' })
  const spreadsheetId = typeof request.query.spreadsheetId === 'string' ? request.query.spreadsheetId : ''
  if (spreadsheetId !== session.connection.spreadsheetId) return response.status(403).json({ error: 'Spreadsheet is not connected to this account.' })
  try {
    const sheets = google.sheets({ version: 'v4', auth: authenticatedClient(session) })
    const result = await sheets.spreadsheets.values.batchGet({ spreadsheetId, ranges: ["'Transactions'!A2:M", "'Monthly Budgets'!A2:F"] })
    const transactions = (result.data.valueRanges?.[0].values ?? []).filter((row) => row[0] && !row[12]).map((row) => ({ id: String(row[0]), date: String(row[1]), type: String(row[2]), amount: Number(row[3]), category: String(row[4]), description: String(row[5]), paymentMethod: String(row[6]), notes: String(row[7] ?? ''), createdAt: String(row[8]), updatedAt: String(row[9]), version: Number(row[10] ?? 1), syncStatus: 'synced' }))
    const budgets = (result.data.valueRanges?.[1].values ?? []).filter((row) => row[0]).map((row) => ({ id: String(row[0]), month: String(row[1]), category: String(row[2]), amount: Number(row[3]), updatedAt: String(row[4]), syncStatus: 'synced' }))
    session.connection.lastSyncedAt = new Date().toISOString()
    await setSession(response, session)
    response.setHeader('Cache-Control', 'no-store')
    return response.status(200).json({ transactions, budgets, syncedAt: session.connection.lastSyncedAt })
  } catch { return response.status(503).json({ error: 'Could not refresh Google Sheets. Local records were not changed.' }) }
}
