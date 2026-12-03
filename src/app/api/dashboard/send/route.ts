import { NextRequest } from 'next/server'
import { apiError, json } from '@/lib/api'
import { sessionEmail } from '@/lib/auth'
import { db } from '@/lib/db'
import { publicMessage, sendBatch, SendError, settleDeliveries } from '@/lib/sms/service'

export const dynamic = 'force-dynamic'

/** POST /api/dashboard/send — send SMS from the dashboard (session cookie). */
export async function POST(req: NextRequest) {
  if (!(await sessionEmail())) return apiError('Not signed in.', 401, 'UNAUTHENTICATED')

  let body: { to?: unknown; from?: string; message?: string; mode?: 'single' | 'bulk'; campaignName?: string }
  try {
    body = (await req.json()) as typeof body
  } catch {
    return apiError('Invalid JSON body.', 400, 'INVALID_JSON')
  }

  const rawTo = typeof body.to === 'string' ? body.to : Array.isArray(body.to) ? body.to.join('\n') : ''
  const toArray = rawTo
    .split(/[,\n;]+/)
    .map((t) => t.trim())
    .filter(Boolean)

  const message = body.message?.trim()
  if (!message) return apiError('Message body is required.', 400, 'MISSING_MESSAGE')
  if (toArray.length === 0) return apiError('At least one recipient is required.', 400, 'MISSING_TO')

  const mode = body.mode === 'bulk' || toArray.length > 1 ? 'bulk' : 'single'

  try {
    const result = await sendBatch({
      to: toArray,
      from: body.from,
      body: message,
      source: mode === 'bulk' ? 'BULK' : 'DASHBOARD',
      campaignName: body.campaignName,
    })
    const messages = await db.message.findMany({ where: { id: { in: result.messageIds } } })
    return json({
      ok: true,
      accepted: result.acceptedCount,
      failed: result.failedCount,
      charged: result.charged,
      rejected: result.rejected,
      campaignId: result.campaignId,
      data: messages.map(publicMessage),
    })
  } catch (e) {
    if (e instanceof SendError) return apiError(e.message, e.status, e.code)
    return apiError('Unexpected error while sending.', 500, 'INTERNAL')
  }
}

/** GET /api/dashboard/send — preview pricing (segments, cost) without sending. */
export async function GET() {
  if (!(await sessionEmail())) return apiError('Not signed in.', 401, 'UNAUTHENTICATED')
  await settleDeliveries()
  return json({ ok: true })
}
