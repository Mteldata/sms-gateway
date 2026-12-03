import { json } from '@/lib/api'
import { activeProviderName } from '@/lib/sms/providers'

export const dynamic = 'force-dynamic'

/** GET /api/health — liveness + active provider. */
export async function GET() {
  return json({ ok: true, service: 'turasms', provider: activeProviderName(), time: new Date().toISOString() })
}
