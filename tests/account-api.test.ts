import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ApiRequest, ApiResponse } from '../api/_lib/http'

const mocks = vi.hoisted(() => ({
  requireUser: vi.fn(),
  getUserConnection: vi.fn(),
  setOAuthState: vi.fn(),
  generateAuthUrl: vi.fn(() => 'https://accounts.google.test/authorize'),
}))

vi.mock('../api/_lib/supabase.js', () => ({ requireUser: mocks.requireUser }))
vi.mock('../api/_lib/connections.js', () => ({ getUserConnection: mocks.getUserConnection }))
vi.mock('../api/_lib/session.js', () => ({ setOAuthState: mocks.setOAuthState }))
vi.mock('../api/_lib/google.js', () => ({
  oauthClient: () => ({ generateAuthUrl: mocks.generateAuthUrl }),
  scopes: ['openid'],
}))

import sessionHandler from '../api/auth/session'
import googleHandler from '../api/auth/google'

function responseStub() {
  const result = { statusCode: 200, body: undefined as unknown, headers: new Map<string, unknown>() }
  const response = {
    status(code: number) { result.statusCode = code; return response },
    json(body: unknown) { result.body = body; return response },
    redirect() { return response },
    setHeader(name: string, value: unknown) { result.headers.set(name, value); return response },
  } as unknown as ApiResponse
  return { response, result }
}

const request = (overrides: Partial<ApiRequest> = {}): ApiRequest => ({
  method: 'GET',
  headers: { authorization: 'Bearer user-access-token', host: 'localhost:3000' },
  query: {},
  ...overrides,
})

describe('account-scoped APIs', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.requireUser.mockResolvedValue({
      id: 'user-a',
      email: 'owner@example.com',
      user_metadata: { name: 'Owner' },
    })
  })

  it('loads the connection only for the authenticated user ID', async () => {
    const connection = {
      userId: 'user-a',
      spreadsheetId: 'sheet-for-user-a-1234567890',
      spreadsheetName: 'Finance',
      spreadsheetUrl: 'https://docs.google.com/spreadsheets/d/sheet-for-user-a-1234567890/edit',
      connectedEmail: 'owner@example.com',
    }
    mocks.getUserConnection.mockResolvedValue(connection)
    const { response, result } = responseStub()

    await sessionHandler(request(), response)

    expect(mocks.getUserConnection).toHaveBeenCalledWith('user-a')
    expect(result.statusCode).toBe(200)
    expect(result.body).toMatchObject({
      profile: { id: 'user-a', email: 'owner@example.com', demo: false },
      connection: {
        spreadsheetId: connection.spreadsheetId,
        spreadsheetName: connection.spreadsheetName,
        spreadsheetUrl: connection.spreadsheetUrl,
        connectedEmail: connection.connectedEmail,
      },
    })
    expect(result.headers.get('Cache-Control')).toBe('no-store')
  })

  it('binds Google OAuth state to the authenticated user', async () => {
    const { response, result } = responseStub()
    await googleHandler(request({
      method: 'POST',
      body: { intent: 'connect', spreadsheetId: '1ZXmB0l19YeS-YlO3d8VGlSn3bHNPjuib3kezkVHRRU0' },
    }), response)

    expect(mocks.setOAuthState).toHaveBeenCalledWith(response, expect.objectContaining({
      userId: 'user-a',
      intent: 'connect',
      spreadsheetId: '1ZXmB0l19YeS-YlO3d8VGlSn3bHNPjuib3kezkVHRRU0',
    }))
    expect(result.statusCode).toBe(200)
    expect(result.body).toEqual({ url: 'https://accounts.google.test/authorize' })
  })
})
