// Customer comes back from ShadhinPay. The payment is re-read from ShadhinPay with our key;
// nothing in the URL is trusted except the id used to look it up.
import { NextResponse } from 'next/server'
import { SP_LIVE, looksSandbox, readShadhin, shadhinConfigured } from '../../../../lib/shadhinpay'
import { PRO_DAYS, PRO_PRICE_BDT, PRO_PRICE_USD, issuePass } from '../../../../lib/proPass'

export const dynamic = 'force-dynamic'
const DAY = 86400000

function check(p, tx) {
  if (!p) return { state: 'fail', reason: 'payment not found' }
  if (p.merchantTxnId !== tx || p.valueA !== 'lspro') return { state: 'fail', reason: 'not a Pro payment' }
  const status = String(p.status || '').toUpperCase()
  if (status !== 'COMPLETED') return { state: status === 'PENDING' || status === 'INITIATED' ? 'pending' : 'fail', reason: status }
  const cur = String(p.currency || 'BDT').toUpperCase()
  const want = cur === 'USD' ? PRO_PRICE_USD : cur === 'BDT' ? PRO_PRICE_BDT : NaN
  if (!(Math.abs(Number(p.amount) - want) < 0.01)) return { state: 'fail', reason: `amount ${p.amount} ${cur}` }
  return { state: 'ok' }
}

export async function GET(req) {
  const q = new URL(req.url).searchParams
  const tx = q.get('tx') || ''
  const home = (s) => NextResponse.redirect(new URL(`/?pro=${s}`, req.url), 303)
  if (!shadhinConfigured() || !/^lspro-[a-f0-9]{10}-[a-z0-9]{6,12}$/.test(tx)) return home('fail')
  try {
    let p = await readShadhin({ paymentId: q.get('paymentId') || '', txn: tx })
    let r = check(p, tx)
    if (r.state === 'pending') { // bKash can lag a moment behind the redirect
      await new Promise((res) => setTimeout(res, 2500))
      p = await readShadhin({ txn: tx })
      r = check(p, tx)
    }
    if (r.state !== 'ok') { console.warn('Pro payment not confirmed', tx, r.reason); return home(r.state) }
    const test = !SP_LIVE || looksSandbox(p)
    const paidAt = Date.parse(p.completedAt || p.updatedAt || p.createdAt || '') || Date.now()
    // Pro runs from payment time, so an old return link can't restart the week
    const until = test ? Date.now() + 3600000 : paidAt + PRO_DAYS * DAY
    if (until <= Date.now()) return home('expired')
    issuePass({ until, paymentId: String(p.paymentId || ''), test })
    return home(test ? 'test' : 'ok')
  } catch (e) {
    console.error('pro callback', e)
    return home('fail')
  }
}
