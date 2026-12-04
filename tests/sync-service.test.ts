import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => {
  const hydrateUserData = vi.fn()
  const state = {
    profile: { id: 'user-a', name: 'Owner', email: 'owner@example.com', demo: false },
    connection: {
      spreadsheetId: 'sheet-for-user-a-1234567890',
      spreadsheetName: 'Finance',
      spreadsheetUrl: 'https://docs.google.com/spreadsheets/d/sheet-for-user-a-1234567890/edit',
      connectedEmail: 'owner@example.com',
    },
    hydrateUserData,
  }
  return { hydrateUserData, state, authenticatedFetch: vi.fn() }
})

vi.mock('../src/stores/finance-store', () => ({
  useFinanceStore: { getState: () => mocks.state },
}))

vi.mock('../src/lib/database', () => ({
  db: {
    syncQueue: { where: () => ({ equals: () => ({ sortBy: async () => [] }) }) },
    transactions: {},
    budgets: {},
    transaction: async (_mode: string, _transactions: unknown, _budgets: unknown, callback: () => Promise<void>) => callback(),
  },
}))

vi.mock('../src/services/account-service', () => ({ authenticatedFetch: mocks.authenticatedFetch }))

import { synchronizePending } from '../src/services/sync-service'

describe('cross-device synchronization', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: true })
    mocks.authenticatedFetch.mockResolvedValue({
      ok: true,
      json: async () => ({ transactions: [], budgets: [] }),
    })
  })

  it('rehydrates the dashboard after downloading a returning user account with no pending queue', async () => {
    await expect(synchronizePending()).resolves.toEqual({ synced: 0, failed: 0 })
    expect(mocks.authenticatedFetch).toHaveBeenCalledWith('/api/sheets/refresh')
    expect(mocks.hydrateUserData).toHaveBeenCalledOnce()
  })
})
