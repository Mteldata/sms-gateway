import type { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { apiError } from '@/lib/api'

export interface AuthedApiKey {
  id: string
  name: string
  mode: string
}

/**
 * Resolve the API key from `Authorization: Bearer <key>` or `x-api-key: <key>`.
 * Returns either the key record or a ready-to-send 401 response.
 */
export async function requireApiKey(
  req: NextRequest
): Promise<{ ok: true; key: AuthedApiKey } | { ok: false; response: NextResponse }> {
  const authHeader = req.headers.get('authorization')
  const xKey = req.headers.get('x-api-key')
  let token = ''
  if (authHeader?.toLowerCase().startsWith('bearer ')) {
    token = authHeader.slice(7).trim()
  } else if (xKey) {
    token = xKey.trim()
  }
  if (!token) {
    return { ok: false, response: apiError('Missing API key. Pass it as "Authorization: Bearer <api-key>" or "x-api-key: <api-key>".', 401, 'UNAUTHENTICATED') }
  }
  const key = await db.apiKey.findUnique({ where: { token } })
  if (!key) {
    return { ok: false, response: apiError('Invalid API key.', 401, 'UNAUTHENTICATED') }
  }
  if (key.revoked) {
    return { ok: false, response: apiError('This API key has been revoked.', 401, 'KEY_REVOKED') }
  }
  // fire-and-forget last-used update
  void db.apiKey.update({ where: { id: key.id }, data: { lastUsedAt: new Date() } }).catch(() => {})
  return { ok: true, key: { id: key.id, name: key.name, mode: key.mode } }
}
