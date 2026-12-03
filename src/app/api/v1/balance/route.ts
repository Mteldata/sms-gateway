import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { json, preflight } from '@/lib/api'
import { requireApiKey } from '@/lib/sms/api-key'
import { pricingSnapshot } from '@/lib/sms/service'

export const dynamic = 'force-dynamic'

/** GET /api/v1/balance — remaining SMS credits. */
export async function GET(req: NextRequest) {
  const auth = await requireApiKey(req)
  if (!auth.ok) return auth.response

  const account = await db.account.findFirst()
  return json({
    ok: true,
    balance: {
      credits: account?.credits ?? 0,
      currency: account?.currency ?? 'NGN',
      sender_id: account?.senderId ?? 'TuraSMS',
      ...pricingSnapshot(),
    },
  })
}

export async function OPTIONS() {
  return preflight()
}
