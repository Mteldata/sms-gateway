import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { apiError, json, preflight } from '@/lib/api'
import { requireApiKey } from '@/lib/sms/api-key'
import { publicMessage, settleDeliveries } from '@/lib/sms/service'

export const dynamic = 'force-dynamic'

/** GET /api/v1/sms/:id — fetch the delivery status of a single message. */
export async function GET(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireApiKey(req)
  if (!auth.ok) return auth.response
  await settleDeliveries()

  const { id } = await ctx.params
  const message = await db.message.findUnique({ where: { id } })
  if (!message) return apiError('Message not found.', 404, 'NOT_FOUND')

  return json({ ok: true, data: publicMessage(message) })
}

export async function OPTIONS() {
  return preflight()
}
