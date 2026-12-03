import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { json, preflight } from '@/lib/api'
import { requireApiKey } from '@/lib/sms/api-key'

export const dynamic = 'force-dynamic'

/** GET /api/v1/templates — list reusable message templates. */
export async function GET(req: NextRequest) {
  const auth = await requireApiKey(req)
  if (!auth.ok) return auth.response

  const templates = await db.template.findMany({ orderBy: { createdAt: 'asc' } })
  return json({
    ok: true,
    data: templates.map((t) => ({ id: t.id, name: t.name, body: t.body, created_at: t.createdAt.toISOString() })),
  })
}

export async function OPTIONS() {
  return preflight()
}
