import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'crypto'
import { cookies } from 'next/headers'
import type { NextResponse } from 'next/server'

const COOKIE_NAME = 'sgw_session'
const MAX_AGE_SECONDS = 60 * 60 * 24 * 7 // 7 days

function secret(): string {
  return process.env.AUTH_SECRET || 'dev-insecure-secret-change-me'
}

function b64url(input: string): string {
  return Buffer.from(input, 'utf8').toString('base64url')
}

export interface SessionPayload {
  email: string
  name?: string
  exp: number
}

export function signToken(payload: { email: string; name?: string }): string {
  const body: SessionPayload = {
    ...payload,
    exp: Date.now() + MAX_AGE_SECONDS * 1000,
  }
  const encoded = b64url(JSON.stringify(body))
  const sig = createHmac('sha256', secret()).update(encoded).digest('base64url')
  return `${encoded}.${sig}`
}

export function verifyToken(token: string | undefined | null): SessionPayload | null {
  if (!token || !token.includes('.')) return null
  const [encoded, sig] = token.split('.')
  if (!encoded || !sig) return null
  const expected = createHmac('sha256', secret()).update(encoded).digest('base64url')
  const a = Buffer.from(sig)
  const b = Buffer.from(expected)
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null
  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload
    if (!payload.email || payload.exp < Date.now()) return null
    return payload
  } catch {
    return null
  }
}

/** Read the current dashboard session (server-side / route handlers). */
export async function sessionEmail(): Promise<string | null> {
  const store = await cookies()
  return verifyToken(store.get(COOKIE_NAME)?.value)?.email ?? null
}

/** Attach a freshly-signed session cookie to a response. */
export function setSessionCookie(response: NextResponse, payload: { email: string; name?: string }): NextResponse {
  response.cookies.set({
    name: COOKIE_NAME,
    value: signToken(payload),
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: MAX_AGE_SECONDS,
    secure: process.env.NODE_ENV === 'production',
  })
  return response
}

/** Clear the session cookie (logout). */
export function clearSessionCookie(response: NextResponse): NextResponse {
  response.cookies.set({
    name: COOKIE_NAME,
    value: '',
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  })
  return response
}

// ---- Passwords (scrypt, zero dependencies) ----

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex')
  const hash = scryptSync(password, salt, 64).toString('hex')
  return `${salt}:${hash}`
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(':')
  if (!salt || !hash) return false
  const candidate = scryptSync(password, salt, 64)
  const expected = Buffer.from(hash, 'hex')
  return candidate.length === expected.length && timingSafeEqual(candidate, expected)
}
