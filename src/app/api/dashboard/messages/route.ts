import { NextRequest } from 'next/server'
import { apiError, json } from '@/lib/api'
import { sessionEmail } from '@/lib/auth'
import { db } from '@/lib/db'
import { publicMessage, settleDeliveries } from '@/lib/sms/service'

export const dynamic = 'force-dynamic'

/** GET /api/dashboard/messages — paginated, filterable message log. */
export async function GET(req: NextRequest) {
  if (!(await sessionEmail())) return apiError('Not signed in.', 401, 'UNAUTHENTICATED')
  await settleDeliveries()

  const { searchParams } = new URL(req.url)
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1)
  const limit = Math.min(50, Math.max(1, parseInt(searchParams.get('limit') || '15', 10) || 15))
  const status = searchParams.get('status')?.toUpperCase()
  const q = searchParams.get('q')?.trim()

  const where: Record<string, unknown> = {}
  if (status && ['QUEUED', 'SENT', 'DELIVERED', 'FAILED'].includes(status)) where.status = status
  if (q) where.OR = [{ to: { contains: q } }, { body: { contains: q } }, { from: { contains: q } }]

  const [items, total] = await Promise.all([
    db.message.findMany({ where, orderBy: { createdAt: 'desc' }, skip: (page - 1) * limit, take: limit }),
    db.message.count({ where }),
  ])

  return json({ ok: true, page, limit, total, data: items.map(publicMessage) })
}
