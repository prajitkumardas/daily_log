import type { ApiRequest, ApiResponse } from '../_lib/http.js'
import { google } from 'googleapis'
import { z } from 'zod'
import { budgetRow, categoryRow, isGoogleConnectionError, sheetHeaders, transactionRow } from '../_lib/google.js'
import { googleClientForUser, updateLastSyncedAt } from '../_lib/connections.js'
import { requireUser } from '../_lib/supabase.js'

const operationSchema = z.object({
  id: z.string().uuid(),
  entityId: z.string().min(1).max(100),
  entity: z.enum(['transaction', 'budget', 'category']),
  action: z.enum(['upsert', 'delete']),
  idempotencyKey: z.string().min(10).max(300),
  payload: z.record(z.string(), z.unknown()).optional(),
})
const requestSchema = z.object({ spreadsheetId: z.string().min(20).max(200), operations: z.array(operationSchema).min(1).max(50) })

const ids = (values?: unknown[][] | null) => new Map((values ?? []).map((row, index) => [String(row[0]), index + 2]))

export default async function handler(request: ApiRequest, response: ApiResponse) {
  if (request.method !== 'POST') return response.status(405).json({ error: 'Method not allowed' })
  const user = await requireUser(request, response)
  if (!user) return
  const parsed = requestSchema.safeParse(request.body)
  if (!parsed.success) return response.status(400).json({ error: 'Invalid synchronization payload.' })
  try {
    const context = await googleClientForUser(user.id)
    if (!context) return response.status(409).json({ error: 'Google Sheet setup is required.', code: 'CONNECTION_REQUIRED' })
    if (context.connection.spreadsheetId !== parsed.data.spreadsheetId) return response.status(403).json({ error: 'Spreadsheet is not connected to this account.' })
    const sheets = google.sheets({ version: 'v4', auth: context.client })
    await sheets.spreadsheets.get({ spreadsheetId: parsed.data.spreadsheetId, fields: 'spreadsheetId' })
    await sheets.spreadsheets.values.batchUpdate({ spreadsheetId: parsed.data.spreadsheetId, requestBody: { valueInputOption: 'RAW', data: [
      { range: "'Transactions'!A1:N1", values: [[...sheetHeaders.Transactions]] },
      { range: "'Monthly Budgets'!A1:G1", values: [[...sheetHeaders['Monthly Budgets']]] },
      { range: "'Categories'!A1:L1", values: [[...sheetHeaders.Categories]] },
    ] } })
    const lookup = await sheets.spreadsheets.values.batchGet({ spreadsheetId: parsed.data.spreadsheetId, ranges: ["'Transactions'!A2:A", "'Monthly Budgets'!A2:A", "'Categories'!A2:A"] })
    const transactionIds = ids(lookup.data.valueRanges?.[0].values)
    const budgetIds = ids(lookup.data.valueRanges?.[1].values)
    const categoryIds = ids(lookup.data.valueRanges?.[2].values)
    const updates: { range: string; values: unknown[][] }[] = []
    const newTransactions: unknown[][] = []
    const newBudgets: unknown[][] = []
    const newCategories: unknown[][] = []
    const acceptedIds: string[] = []
    for (const operation of parsed.data.operations) {
      if (operation.entity === 'transaction') {
        const row = transactionIds.get(operation.entityId)
        if (operation.action === 'delete') {
          if (row) updates.push({ range: `'Transactions'!M${row}`, values: [[new Date().toISOString()]] })
          acceptedIds.push(operation.id)
          continue
        }
        if (!operation.payload) continue
        const values = transactionRow(operation.payload)
        if (row) updates.push({ range: `'Transactions'!A${row}:N${row}`, values: [values] })
        else { newTransactions.push(values); transactionIds.set(operation.entityId, -1) }
        acceptedIds.push(operation.id)
      } else if (operation.entity === 'budget') {
        const row = budgetIds.get(operation.entityId)
        if (operation.action === 'delete') {
          if (row) updates.push({ range: `'Monthly Budgets'!A${row}:G${row}`, values: [[...Array(7).fill('')]] })
          acceptedIds.push(operation.id)
          continue
        }
        if (!operation.payload) continue
        const values = budgetRow(operation.payload)
        if (row) updates.push({ range: `'Monthly Budgets'!A${row}:G${row}`, values: [values] })
        else { newBudgets.push(values); budgetIds.set(operation.entityId, -1) }
        acceptedIds.push(operation.id)
      } else {
        const row = categoryIds.get(operation.entityId)
        if (operation.action === 'delete') { acceptedIds.push(operation.id); continue }
        if (!operation.payload) continue
        const values = categoryRow(operation.payload)
        if (row) updates.push({ range: `'Categories'!A${row}:L${row}`, values: [values] })
        else { newCategories.push(values); categoryIds.set(operation.entityId, -1) }
        acceptedIds.push(operation.id)
      }
    }
    if (updates.length) await sheets.spreadsheets.values.batchUpdate({ spreadsheetId: parsed.data.spreadsheetId, requestBody: { valueInputOption: 'RAW', data: updates } })
    if (newTransactions.length) await sheets.spreadsheets.values.append({ spreadsheetId: parsed.data.spreadsheetId, range: "'Transactions'!A:N", valueInputOption: 'RAW', insertDataOption: 'INSERT_ROWS', requestBody: { values: newTransactions } })
    if (newBudgets.length) await sheets.spreadsheets.values.append({ spreadsheetId: parsed.data.spreadsheetId, range: "'Monthly Budgets'!A:G", valueInputOption: 'RAW', insertDataOption: 'INSERT_ROWS', requestBody: { values: newBudgets } })
    if (newCategories.length) await sheets.spreadsheets.values.append({ spreadsheetId: parsed.data.spreadsheetId, range: "'Categories'!A:L", valueInputOption: 'RAW', insertDataOption: 'INSERT_ROWS', requestBody: { values: newCategories } })
    const syncedAt = new Date().toISOString()
    await context.persistTokens()
    await updateLastSyncedAt(user.id, syncedAt)
    response.setHeader('Cache-Control', 'no-store')
    return response.status(200).json({ acceptedIds, syncedAt })
  } catch (error: unknown) {
    if (isGoogleConnectionError(error)) return response.status(409).json({ error: 'The saved Google connection is no longer accessible. Reconnect it from Settings.', code: 'CONNECTION_INVALID' })
    return response.status(503).json({ error: 'Google Sheets is temporarily unavailable. Your pending records remain safe.' })
  }
}
