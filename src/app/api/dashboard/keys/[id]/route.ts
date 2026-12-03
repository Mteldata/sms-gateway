import { NextRequest } from 'next/server'
import { apiError, json } from '@/lib/api'
import { sessionEmail } from '@/lib/auth'
import { db } from '@/lib/db'

export const dynamic = 'force-dynamic'

/** DELETE /api/dashboard/keys/:id — revoke an API key (soft delete). */
export async function DELETE(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  if (!(await sessionEmail())) return apiError('Not signed in.', 401, 'UNAUTHENTICATED')
  const { id } = await ctx.params
  const existing = await db.apiKey.findUnique({ where: { id } })
  if (!existing) return apiError('API key not found.', 404, 'NOT_FOUND')
  await db.apiKey.update({ where: { id }, data: { revoked: true } })
  return json({ ok: true })
}
