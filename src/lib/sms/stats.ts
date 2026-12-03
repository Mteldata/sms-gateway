import { db } from '@/lib/db'
import { currency } from './segments'

export interface DaySeriesPoint {
  day: string
  sent: number
  failed: number
}

export interface GatewayStats {
  credits: number
  currency: string
  senderId: string
  provider: string
  totals: {
    all: number
    queued: number
    sent: number
    delivered: number
    failed: number
  }
  today: { count: number; delivered: number; failed: number }
  series: DaySeriesPoint[]
  counts: { keys: number; activeKeys: number; templates: number; campaigns: number }
}

function dayKey(d: Date): string {
  return d.toISOString().slice(0, 10)
}

/** Aggregate gateway stats — portable across SQLite (demo) and Postgres (Supabase). */
export async function gatewayStats(providerName: string): Promise<GatewayStats> {
  const account = await db.account.findFirst()
  const since = new Date(Date.now() - 6 * 24 * 60 * 60 * 1000)
  since.setHours(0, 0, 0, 0)

  const [statusGroups, recentMessages, keys, templates, campaigns] = await Promise.all([
    db.message.groupBy({ by: ['status'], _count: { _all: true } }),
    db.message.findMany({ where: { createdAt: { gte: since } }, select: { createdAt: true, status: true } }),
    db.apiKey.findMany({ select: { revoked: true } }),
    db.template.count(),
    db.campaign.count(),
  ])

  const totals = { all: 0, queued: 0, sent: 0, delivered: 0, failed: 0 }
  for (const g of statusGroups) {
    const n = g._count._all
    totals.all += n
    const s = g.status.toLowerCase() as keyof typeof totals
    if (s in totals && s !== 'all') totals[s] = n
  }

  const buckets = new Map<string, DaySeriesPoint>()
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000)
    const key = dayKey(d)
    buckets.set(key, { day: key, sent: 0, failed: 0 })
  }
  const today = dayKey(new Date())
  const todayStats = { count: 0, delivered: 0, failed: 0 }
  for (const m of recentMessages) {
    const key = dayKey(m.createdAt)
    const bucket = buckets.get(key)
    if (m.status === 'FAILED') {
      if (bucket) bucket.failed += 1
      if (key === today) todayStats.failed += 1
    } else if (m.status !== 'QUEUED') {
      if (bucket) bucket.sent += 1
      if (key === today) {
        todayStats.count += 1
        if (m.status === 'DELIVERED') todayStats.delivered += 1
      }
    }
  }

  return {
    credits: account?.credits ?? 0,
    currency: account?.currency ?? currency(),
    senderId: account?.senderId ?? process.env.DEFAULT_SENDER_ID ?? 'TuraSMS',
    provider: providerName,
    totals,
    today: todayStats,
    series: [...buckets.values()],
    counts: {
      keys: keys.length,
      activeKeys: keys.filter((k) => !k.revoked).length,
      templates,
      campaigns,
    },
  }
}
