// Admin session: one password (ADMIN_PASSWORD env var) → signed, httpOnly cookie.
import 'server-only'
import crypto from 'crypto'
import { cookies } from 'next/headers'

const COOKIE = 'ls_admin'
const MAX_AGE = 12 * 60 * 60 // 12 hours

const secret = () => process.env.ADMIN_PASSWORD || ''
const sign = (v) => crypto.createHmac('sha256', secret()).update(v).digest('hex')

export const adminConfigured = () => secret().length >= 8

export function checkPassword(pw) {
  if (!adminConfigured()) return false
  const a = Buffer.from(sign(String(pw || '')))
  const b = Buffer.from(sign(secret()))
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}

export function startSession() {
  const exp = String(Date.now() + MAX_AGE * 1000)
  cookies().set(COOKIE, `${exp}.${sign(exp)}`, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict', path: '/', maxAge: MAX_AGE })
}

export function endSession() {
  cookies().delete(COOKIE)
}

export function isAdmin() {
  if (!adminConfigured()) return false
  const [exp, sig] = (cookies().get(COOKIE)?.value || '').split('.')
  if (!exp || !sig || +exp < Date.now()) return false
  const a = Buffer.from(sig)
  const b = Buffer.from(sign(exp))
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}
