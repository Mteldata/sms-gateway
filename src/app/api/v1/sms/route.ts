import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { apiError, json, preflight } from '@/lib/api'
import { requireApiKey } from '@/lib/sms/api-key'
import { publicMessage, sendBatch, SendError, settleDeliveries } from '@/lib/sms/service'

export const dynamic = 'force-dynamic'

/**
 * POST /api/v1/sms — send one or many SMS.
 * Auth: Authorization: Bearer <api-key> (or x-api-key header).
 * Body: { to: "+234..." | ["+234...", ...], from?: "SenderId", message: "Hello" }
 * (also accepts `text` or `body` for the message field)
 */
export async function POST(req: NextRequest) {
  const auth = await requireApiKey(req)
  if (!auth.ok) return auth.response

  let payload: Record<string, unknown>
  try {
    payload = (await req.json()) as Record<string, unknown>
  } catch {
    return apiError('Request body must be valid JSON.', 400, 'INVALID_JSON')
  }

  const rawTo = payload.to
  const toArray = Array.isArray(rawTo)
    ? rawTo.map((t) => String(t).trim()).filter(Boolean)
    : typeof rawTo === 'string' && rawTo.trim()
      ? rawTo
          .split(/[,\n;]+/)
          .map((t) => t.trim())
          .filter(Boolean)
      : []

  if (toArray.length === 0) {
    return apiError('Field "to" is required (a number string or an array of numbers).', 400, 'MISSING_TO')
  }

  const message = (payload.message ?? payload.text ?? payload.body) as string | undefined
  if (!message || typeof message !== 'string' || !message.trim()) {
    return apiError('Field "message" is required.', 400, 'MISSING_MESSAGE')
  }

  try {
    const result = await sendBatch({
      to: toArray,
      from: typeof payload.from === 'string' ? payload.from : undefined,
      body: message,
      source: 'API',
      apiKeyId: auth.key.id,
    })

    const messages = await db.message.findMany({
      where: { id: { in: result.messageIds } },
      orderBy: { createdAt: 'asc' },
    })

    return json(
      {
        ok: true,
        campaign_id: result.campaignId,
        accepted: result.acceptedCount,
        failed: result.failedCount,
        charged: result.charged,
        rejected: result.rejected,
        data: messages.map(publicMessage),
      },
      200
    )
  } catch (e) {
    if (e instanceof SendError) return apiError(e.message, e.status, e.code)
    return apiError('Unexpected error while sending.', 500, 'INTERNAL')
  }
}

/** GET /api/v1/sms — list sent messages (paginated). */
export async function GET(req: NextRequest) {
  const auth = await requireApiKey(req)
  if (!auth.ok) return auth.response
  await settleDeliveries()

  const { searchParams } = new URL(req.url)
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1)
  const limit = Math.min(50, Math.max(1, parseInt(searchParams.get('limit') || '20', 10) || 20))
  const status = searchParams.get('status')?.toUpperCase()

  const where = status && ['QUEUED', 'SENT', 'DELIVERED', 'FAILED'].includes(status) ? { status } : {}
  const [items, total] = await Promise.all([
    db.message.findMany({ where, orderBy: { createdAt: 'desc' }, skip: (page - 1) * limit, take: limit }),
    db.message.count({ where }),
  ])

  return json({ ok: true, page, limit, total, data: items.map(publicMessage) })
}

export async function OPTIONS() {
  return preflight()
}
