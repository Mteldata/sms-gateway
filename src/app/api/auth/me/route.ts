import { apiError, json } from '@/lib/api'
import { sessionEmail } from '@/lib/auth'

export const dynamic = 'force-dynamic'

/** GET /api/auth/me — current dashboard session. */
export async function GET() {
  const email = await sessionEmail()
  if (!email) return apiError('Not signed in.', 401, 'UNAUTHENTICATED')
  return json({ ok: true, email })
}
