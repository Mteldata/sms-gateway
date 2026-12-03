import { NextRequest } from 'next/server'
import { apiError, json } from '@/lib/api'
import { sessionEmail } from '@/lib/auth'
import { db } from '@/lib/db'

export const dynamic = 'force-dynamic'

/** PUT /api/dashboard/templates/:id — update a template. */
export async function PUT(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  if (!(await sessionEmail())) return apiError('Not signed in.', 401, 'UNAUTHENTICATED')

  const { id } = await ctx.params
  let body: { name?: string; body?: string }
  try {
    body = (await req.json()) as typeof body
  } catch {
    return apiError('Invalid JSON body.', 400, 'INVALID_JSON')
  }
  const name = body.name?.trim()
  const text = body.body?.trim()
  if (!name || !text) return apiError('Template name and body are required.', 400, 'MISSING_FIELDS')

  const existing = await db.template.findUnique({ where: { id } })
  if (!existing) return apiError('Template not found.', 404, 'NOT_FOUND')

  const template = await db.template.update({ where: { id }, data: { name: name.slice(0, 60), body: text } })
  return json({ ok: true, data: template })
}

/** DELETE /api/dashboard/templates/:id — delete a template. */
export async function DELETE(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  if (!(await sessionEmail())) return apiError('Not signed in.', 401, 'UNAUTHENTICATED')
  const { id } = await ctx.params
  const existing = await db.template.findUnique({ where: { id } })
  if (!existing) return apiError('Template not found.', 404, 'NOT_FOUND')
  await db.template.delete({ where: { id } })
  return json({ ok: true })
}
