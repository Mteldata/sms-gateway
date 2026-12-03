import { apiError, json } from '@/lib/api'
import { sessionEmail } from '@/lib/auth'
import { db } from '@/lib/db'

export const dynamic = 'force-dynamic'

/** GET /api/dashboard/campaigns — recent bulk campaigns. */
export async function GET() {
  if (!(await sessionEmail())) return apiError('Not signed in.', 401, 'UNAUTHENTICATED')
  const campaigns = await db.campaign.findMany({ orderBy: { createdAt: 'desc' }, take: 10 })
  return json({
    ok: true,
    data: campaigns.map((c) => ({
      id: c.id,
      name: c.name,
      body: c.body,
      senderId: c.senderId,
      total: c.total,
      sent: c.sent,
      failed: c.failed,
      status: c.status,
      createdAt: c.createdAt.toISOString(),
    })),
  })
}
