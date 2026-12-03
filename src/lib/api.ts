import { NextResponse } from 'next/server'

// Shared CORS headers so developers can call the gateway API from browsers too.
export const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, x-api-key',
  'Access-Control-Max-Age': '86400',
}

export function json(data: unknown, status = 200): NextResponse {
  return NextResponse.json(data, { status, headers: CORS_HEADERS })
}

export function apiError(message: string, status = 400, code?: string): NextResponse {
  return json({ ok: false, error: message, ...(code ? { code } : {}) }, status)
}

export function preflight(): NextResponse {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS })
}
