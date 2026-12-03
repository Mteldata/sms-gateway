import { json } from '@/lib/api'
import { clearSessionCookie } from '@/lib/auth'

export const dynamic = 'force-dynamic'

/** POST /api/auth/logout — clear the session cookie. */
export async function POST() {
  return clearSessionCookie(json({ ok: true }))
}
