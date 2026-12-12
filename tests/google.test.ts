import type { sheets_v4 } from 'googleapis'
import { describe, expect, it, vi } from 'vitest'
import { initializeSpreadsheet, isGoogleConnectionError, sheetFailureMetadata, sheetHeaders } from '../api/_lib/google'

interface AddSheetBatchRequest {
  requestBody: {
    requests: Array<{
      addSheet?: {
        properties?: {
          frozenRowCount?: number
          gridProperties?: { frozenRowCount?: number }
        }
      }
    }>
  }
}

describe('Google Sheets initialization', () => {
  it('places frozen row settings inside gridProperties when creating tabs', async () => {
    const get = vi.fn()
      .mockResolvedValueOnce({ data: { sheets: [] } })
      .mockResolvedValueOnce({ data: { properties: { title: 'Finance' }, sheets: [] } })
    const batchUpdate = vi.fn().mockResolvedValue({ data: {} })
    const valuesBatchUpdate = vi.fn().mockResolvedValue({ data: {} })
    const sheets = {
      spreadsheets: {
        get,
        batchUpdate,
        values: { batchUpdate: valuesBatchUpdate },
      },
    } as unknown as sheets_v4.Sheets

    await initializeSpreadsheet(sheets, 'spreadsheet-id')

    const createTabs = batchUpdate.mock.calls[0]?.[0] as AddSheetBatchRequest
    expect(createTabs.requestBody.requests).toHaveLength(Object.keys(sheetHeaders).length)
    for (const request of createTabs.requestBody.requests) {
      expect(request.addSheet?.properties?.gridProperties?.frozenRowCount).toBe(1)
      expect(request.addSheet?.properties).not.toHaveProperty('frozenRowCount')
    }
  })

  it('does not rewrite or reformat tabs that already exist', async () => {
    const existingSheets = Object.keys(sheetHeaders).map((title, sheetId) => ({ properties: { title, sheetId } }))
    const get = vi.fn().mockResolvedValue({ data: { properties: { title: 'Finance' }, sheets: existingSheets } })
    const batchUpdate = vi.fn().mockResolvedValue({ data: {} })
    const valuesBatchUpdate = vi.fn().mockResolvedValue({ data: {} })
    const sheets = {
      spreadsheets: {
        get,
        batchUpdate,
        values: { batchUpdate: valuesBatchUpdate },
      },
    } as unknown as sheets_v4.Sheets

    await expect(initializeSpreadsheet(sheets, 'spreadsheet-id')).resolves.toBe('Finance')

    expect(get).toHaveBeenCalledTimes(2)
    expect(batchUpdate).not.toHaveBeenCalled()
    expect(valuesBatchUpdate).not.toHaveBeenCalled()
  })

  it('recognizes revoked credentials and inaccessible spreadsheets', () => {
    expect(isGoogleConnectionError({ response: { status: 403 } })).toBe(true)
    expect(isGoogleConnectionError({ response: { status: 400, data: { error: 'invalid_grant' } } })).toBe(true)
    expect(isGoogleConnectionError({ response: { status: 503 } })).toBe(false)
  })

  it('reports a safe Google reason and setup operation without exposing response messages', async () => {
    const googleError = {
      response: {
        status: 403,
        data: {
          error: {
            status: 'PERMISSION_DENIED',
            message: 'Sensitive spreadsheet details must not be logged.',
            details: [{ reason: 'SERVICE_DISABLED' }],
          },
        },
      },
    }
    const sheets = {
      spreadsheets: {
        get: vi.fn().mockRejectedValue(googleError),
      },
    } as unknown as sheets_v4.Sheets

    const error = await initializeSpreadsheet(sheets, 'spreadsheet-id').catch((reason: unknown) => reason)

    expect(sheetFailureMetadata(error)).toEqual({
      operation: 'read-metadata',
      code: undefined,
      status: 403,
      apiStatus: 'PERMISSION_DENIED',
      reason: 'SERVICE_DISABLED',
    })
    expect(JSON.stringify(sheetFailureMetadata(error))).not.toContain('Sensitive spreadsheet details')
  })
})
