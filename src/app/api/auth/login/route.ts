import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { apiError, json } from '@/lib/api'
import { setSessionCookie, verifyPassword } from '@/lib/auth'

export const dynamic = 'force-dynamic'

/** POST /api/auth/login — dashboard login with email + password. */
export async function POST(req: NextRequest) {
  let body: { email?: string; password?: string }
  try {
    body = (await req.json()) as { email?: string; password?: string }
  } catch {
    return apiError('Invalid JSON body.', 400, 'INVALID_JSON')
  }
  const email = body.email?.trim().toLowerCase()
  const password = body.password
  if (!email || !password) {
    return apiError('Email and password are required.', 400, 'MISSING_CREDENTIALS')
  }

  const user = await db.user.findUnique({ where: { email } })
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return apiError('Invalid email or password.', 401, 'INVALID_CREDENTIALS')
  }

  const response = json({ ok: true, email: user.email, name: user.name })
  return setSessionCookie(response, { email: user.email, name: user.name ?? undefined })
}
