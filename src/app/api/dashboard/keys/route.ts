import { NextRequest } from 'next/server'
import { randomBytes } from 'crypto'
import { apiError, json } from '@/lib/api'
import { sessionEmail } from '@/lib/auth'
import { db } from '@/lib/db'

export const dynamic = 'force-dynamic'

function generateToken(mode: 'TEST' | 'LIVE'): { token: string; prefix: string } {
  const token = `sk_${mode.toLowerCase()}_${randomBytes(18).toString('hex')}`
  return { token, prefix: token.slice(0, 16) }
}

/** GET /api/dashboard/keys — list API keys (tokens are never fully returned here). */
export async function GET() {
  if (!(await sessionEmail())) return apiError('Not signed in.', 401, 'UNAUTHENTICATED')
  const keys = await db.apiKey.findMany({ orderBy: { createdAt: 'desc' } })
  return json({
    ok: true,
    data: keys.map((k) => ({
      id: k.id,
      name: k.name,
      prefix: k.prefix,
      mode: k.mode,
      revoked: k.revoked,
      lastUsedAt: k.lastUsedAt?.toISOString() ?? null,
      createdAt: k.createdAt.toISOString(),
    })),
  })
}

/** POST /api/dashboard/keys — create an API key. The full token is returned once. */
export async function POST(req: NextRequest) {
  if (!(await sessionEmail())) return apiError('Not signed in.', 401, 'UNAUTHENTICATED')

  let body: { name?: string; mode?: string }
  try {
    body = (await req.json()) as typeof body
  } catch {
    return apiError('Invalid JSON body.', 400, 'INVALID_JSON')
  }
  const name = body.name?.trim() || 'Untitled key'
  const mode = body.mode === 'LIVE' ? 'LIVE' : 'TEST'
  const { token, prefix } = generateToken(mode)

  const key = await db.apiKey.create({ data: { name: name.slice(0, 60), token, prefix, mode } })
  return json(
    {
      ok: true,
      data: {
        id: key.id,
        name: key.name,
        prefix: key.prefix,
        mode: key.mode,
        revoked: key.revoked,
        createdAt: key.createdAt.toISOString(),
        token, // shown only once at creation time
      },
    },
    201
  )
}
