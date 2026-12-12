import { google, type sheets_v4 } from 'googleapis'

export const scopes = [
  'openid', 'email', 'profile',
  'https://www.googleapis.com/auth/spreadsheets',
  'https://www.googleapis.com/auth/drive.file',
]

export function oauthClient(origin?: string) {
  const clientId = process.env.GOOGLE_CLIENT_ID
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET
  if (!clientId || !clientSecret) throw new Error('Google OAuth is not configured.')
  const redirectUri = process.env.GOOGLE_REDIRECT_URI ?? `${origin}/api/auth/callback`
  return new google.auth.OAuth2(clientId, clientSecret, redirectUri)
}

export function isGoogleConnectionError(error: unknown) {
  if (!error || typeof error !== 'object') return false
  const value = error as {
    code?: unknown
    response?: { status?: unknown; data?: { error?: unknown } }
  }
  const status = typeof value.response?.status === 'number' ? value.response.status : typeof value.code === 'number' ? value.code : undefined
  return status === 401 || status === 403 || status === 404 || value.response?.data?.error === 'invalid_grant'
}

export const sheetHeaders = {
  Transactions: ['ID', 'Date', 'Type', 'Amount', 'Category', 'Description', 'Payment Method', 'Notes', 'Created At', 'Updated At', 'Version', 'Sync Status', 'Deleted At', 'Category ID'],
  Categories: ['ID', 'Name', 'Type', 'Icon', 'Color', 'Description', 'Default', 'Active', 'Display Order', 'Created At', 'Updated At', 'Sync Status'],
  'Monthly Budgets': ['ID', 'Month', 'Category', 'Budget Amount', 'Updated At', 'Sync Status', 'Category ID'],
  'Recurring Transactions': ['ID', 'Type', 'Amount', 'Category', 'Description', 'Frequency', 'Next Date', 'Active'],
  'Monthly Summary': ['Month', 'Income', 'Expenses', 'Investments', 'Net Cash Flow', 'Budget', 'Remaining'],
  Settings: ['Key', 'Value'],
} as const

const safeText = (value: unknown) => {
  const text = String(value ?? '')
  return /^[=+\-@]/.test(text) ? `'${text}` : text
}

export const transactionRow = (value: Record<string, unknown>) => [
  safeText(value.id), safeText(value.date), safeText(value.type), Number(value.amount), safeText(value.category), safeText(value.description), safeText(value.paymentMethod), safeText(value.notes), safeText(value.createdAt), safeText(value.updatedAt), Number(value.version), safeText(value.syncStatus), '', safeText(value.categoryId),
]

export const budgetRow = (value: Record<string, unknown>) => [
  safeText(value.id), safeText(value.month), safeText(value.category), Number(value.amount), safeText(value.updatedAt), safeText(value.syncStatus), safeText(value.categoryId),
]

export const categoryRow = (value: Record<string, unknown>) => [
  safeText(value.id), safeText(value.name), safeText(value.type), safeText(value.icon), safeText(value.color), safeText(value.description),
  Boolean(value.isDefault), Boolean(value.active), Number(value.displayOrder), safeText(value.createdAt), safeText(value.updatedAt), safeText(value.syncStatus),
]

export async function initializeSpreadsheet(sheets: sheets_v4.Sheets, spreadsheetId: string) {
  const metadata = await sheets.spreadsheets.get({ spreadsheetId })
  const existing = new Set(metadata.data.sheets?.map((sheet) => sheet.properties?.title).filter(Boolean))
  const missing = Object.keys(sheetHeaders).filter((name): name is keyof typeof sheetHeaders => !existing.has(name))
  if (missing.length) {
    await sheets.spreadsheets.batchUpdate({ spreadsheetId, requestBody: { requests: missing.map((title) => ({ addSheet: { properties: { title, gridProperties: { frozenRowCount: 1 } } } })) } })
    await sheets.spreadsheets.values.batchUpdate({ spreadsheetId, requestBody: {
      valueInputOption: 'RAW',
      data: missing.map((title) => ({ range: `'${title}'!A1`, values: [[...sheetHeaders[title]]] })),
    } })
  }
  const refreshed = await sheets.spreadsheets.get({ spreadsheetId })
  const formattingRequests = refreshed.data.sheets?.flatMap((sheet) => {
    const sheetId = sheet.properties?.sheetId
    const title = sheet.properties?.title as keyof typeof sheetHeaders | undefined
    if (sheetId === undefined || !title || !missing.includes(title)) return []
    return [
      { updateSheetProperties: { properties: { sheetId, gridProperties: { frozenRowCount: 1 } }, fields: 'gridProperties.frozenRowCount' } },
      { repeatCell: { range: { sheetId, startRowIndex: 0, endRowIndex: 1, startColumnIndex: 0, endColumnIndex: sheetHeaders[title].length }, cell: { userEnteredFormat: { backgroundColor: { red: .145, green: .388, blue: .922 }, textFormat: { foregroundColor: { red: 1, green: 1, blue: 1 }, bold: true } } }, fields: 'userEnteredFormat' } },
      { autoResizeDimensions: { dimensions: { sheetId, dimension: 'COLUMNS', startIndex: 0, endIndex: sheetHeaders[title].length } } },
    ]
  }) ?? []
  if (formattingRequests.length) await sheets.spreadsheets.batchUpdate({ spreadsheetId, requestBody: { requests: formattingRequests } })
  return refreshed.data.properties?.title ?? 'SpendSync — Personal Finance'
}
