// Pro on this device: a signed, httpOnly cookie issued only after ShadhinPay confirms a payment.
import 'server-only'
import crypto from 'crypto'
import { cookies } from 'next/headers'

export const PRO_COOKIE = 'ls_pro'
export const PRO_DAYS = 7
export const PRO_PRICE_BDT = Number(process.env.PRO_PRICE_BDT) > 0 ? Number(process.env.PRO_PRICE_BDT) : 365
export const PRO_PRICE_USD = Number(process.env.PRO_PRICE_USD) > 0 ? Number(process.env.PRO_PRICE_USD) : 2.99

// PRO_TOKEN_SECRET, else derived from the ShadhinPay key (both server-only)
const secret = () => process.env.PRO_TOKEN_SECRET || crypto.createHash('sha256').update('lspro|' + (process.env.SHADHINPAY_API_KEY || '')).digest('hex')
const sign = (s) => crypto.createHmac('sha256', secret()).update(s).digest('base64url')

export function issuePass({ until, paymentId, test }) {
  const body = Buffer.from(JSON.stringify({ u: until, p: paymentId, t: test ? 1 : 0 })).toString('base64url')
  cookies().set(PRO_COOKIE, `${body}.${sign(body)}`, {
    httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/',
    maxAge: Math.max(60, Math.floor((until - Date.now()) / 1000)),
  })
}

export function readPass() {
  const [body, sig] = (cookies().get(PRO_COOKIE)?.value || '').split('.')
  if (!body || !sig) return null
  const a = Buffer.from(sig), b = Buffer.from(sign(body))
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null
  try {
    const d = JSON.parse(Buffer.from(body, 'base64url').toString())
    return d.u > Date.now() ? { until: d.u, paymentId: d.p, test: !!d.t } : null
  } catch { return null }
}

export const clearPass = () => cookies().delete(PRO_COOKIE)
