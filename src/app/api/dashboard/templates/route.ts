import { NextRequest } from 'next/server'
import { apiError, json } from '@/lib/api'
import { sessionEmail } from '@/lib/auth'
import { db } from '@/lib/db'

export const dynamic = 'force-dynamic'

/** GET /api/dashboard/templates — list templates. */
export async function GET() {
  if (!(await sessionEmail())) return apiError('Not signed in.', 401, 'UNAUTHENTICATED')
  const templates = await db.template.findMany({ orderBy: { createdAt: 'desc' } })
  return json({ ok: true, data: templates })
}

/** POST /api/dashboard/templates — create a template. */
export async function POST(req: NextRequest) {
  if (!(await sessionEmail())) return apiError('Not signed in.', 401, 'UNAUTHENTICATED')

  let body: { name?: string; body?: string }
  try {
    body = (await req.json()) as typeof body
  } catch {
    return apiError('Invalid JSON body.', 400, 'INVALID_JSON')
  }
  const name = body.name?.trim()
  const text = body.body?.trim()
  if (!name || !text) return apiError('Template name and body are required.', 400, 'MISSING_FIELDS')
  if (text.length > 1000) return apiError('Template body is limited to 1000 characters.', 400, 'BODY_TOO_LONG')

  const template = await db.template.create({ data: { name: name.slice(0, 60), body: text } })
  return json({ ok: true, data: template }, 201)
}
