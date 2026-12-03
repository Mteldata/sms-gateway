import { apiError, json } from '@/lib/api'
import { sessionEmail } from '@/lib/auth'
import { db } from '@/lib/db'
import { activeProviderName } from '@/lib/sms/providers'
import { gatewayStats } from '@/lib/sms/stats'
import { publicMessage, pricingSnapshot, settleDeliveries } from '@/lib/sms/service'

export const dynamic = 'force-dynamic'

/** GET /api/dashboard/stats — overview cards + 7-day chart series + recent activity. */
export async function GET() {
  if (!(await sessionEmail())) return apiError('Not signed in.', 401, 'UNAUTHENTICATED')
  await settleDeliveries()
  const [stats, items] = await Promise.all([
    gatewayStats(activeProviderName()),
    db.message.findMany({ orderBy: { createdAt: 'desc' }, take: 8 }),
  ])
  return json({ ok: true, stats, recent: items.map(publicMessage), pricing: pricingSnapshot() })
}
