import type { IncomingHttpHeaders } from 'node:http'

export interface ApiRequest {
  method?: string
  headers: IncomingHttpHeaders
  query: Record<string, string | string[] | undefined>
  body?: unknown
}

export interface ApiResponse {
  status: (code: number) => ApiResponse
  json: (body: unknown) => ApiResponse
  redirect: (status: number, location: string) => ApiResponse
  setHeader: (name: string, value: string | readonly string[]) => ApiResponse
}

export function requestOrigin(request: ApiRequest) {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, '')
  const forwarded = request.headers['x-forwarded-proto']
  const forwardedProtocol = Array.isArray(forwarded) ? forwarded[0] : forwarded?.split(',')[0]
  const host = request.headers.host ?? 'localhost:3000'
  const protocol = forwardedProtocol ?? (/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host) ? 'http' : 'https')
  return `${protocol}://${host}`
}
