// ShadhinPay (same account as Dorzi). Server only: the API key never reaches the browser.
// Customer pays on bKash's own page (number → OTP → PIN) or by card (Stripe, USD).
// Docs: shadhinpay.com/docs/developers
//
// Env (Vercel → Settings → Environment Variables):
//   SHADHINPAY_CLIENT_ID, SHADHINPAY_BUSINESS_ID, SHADHINPAY_API_KEY
//   SHADHINPAY_LIVE   "true" when the business's vendor Sandbox switch is OFF. Otherwise payments only give a 1-hour test Pro.
import 'server-only'

const BASE = 'https://request.shadhinpay.com/api/v1'
const env = (k) => process.env[k] || ''
export const SP_LIVE = env('SHADHINPAY_LIVE').toLowerCase() === 'true'
export const shadhinConfigured = () => !!(env('SHADHINPAY_CLIENT_ID') && env('SHADHINPAY_BUSINESS_ID') && env('SHADHINPAY_API_KEY'))

const headers = (extra = {}) => ({
  'Client-Id': env('SHADHINPAY_CLIENT_ID'),
  'Business-Id': env('SHADHINPAY_BUSINESS_ID'),
  'X-Api-Key': env('SHADHINPAY_API_KEY'),
  Accept: 'application/json',
  ...extra,
})

// Bangladeshi mobile 01XXXXXXXXX (bKash needs it; ShadhinPay wants the plain number)
export const bdPhone = (p) => (String(p || '').replace(/[^0-9]/g, '').match(/(01[3-9][0-9]{8})$/) || [])[1] || ''

// Opens a checkout. Returns { url, paymentId } or throws.
export async function createCharge({ amount, currency = 'BDT', txn, callbackUrl, vendor, phone, description, values = {} }) {
  const r = await fetch(`${BASE}/payment/create`, {
    method: 'POST',
    headers: headers({ 'Content-Type': 'application/json', 'X-Idempotency-Key': txn }),
    body: JSON.stringify({
      amount: Number(amount).toFixed(2),
      currency,
      merchantTxnId: txn,
      callbackUrl,
      preferredVendor: vendor,
      customerPhone: phone,
      description,
      ...values,
      expiresInMinutes: 15,
    }),
    cache: 'no-store',
  })
  const j = await r.json().catch(() => ({}))
  const d = j?.data || {}
  if (j.status !== 'success' || !d.paymentUrl) {
    console.error('ShadhinPay create failed', r.status, j.errorType, j.message)
    const e = new Error('The payment page could not be opened. Please try again.')
    e.status = 502
    throw e
  }
  // pay.shadhinpay.com has hung before (Dorzi, Dec 2026): go straight to bKash / Stripe when given
  const vr = String(d.vendorRedirectUrl || '')
  const direct = /^https:\/\/([a-z0-9-]+\.)*(bka\.sh|bkash\.com|stripe\.com)\//i.test(vr) ? vr : ''
  return { url: direct || d.paymentUrl, paymentId: d.paymentId }
}

async function readPayment(id) {
  const r = await fetch(`${BASE}/payment/${encodeURIComponent(id)}`, { headers: headers(), cache: 'no-store' })
  const j = await r.json().catch(() => ({}))
  return j.status === 'success' ? j.data : null
}

async function findByTxn(txn) {
  const r = await fetch(`${BASE}/payment/list?${new URLSearchParams({ merchantTxnId: txn, size: '5' })}`, { headers: headers(), cache: 'no-store' })
  const j = await r.json().catch(() => ({}))
  return (j?.data?.content || []).find((p) => p.merchantTxnId === txn) || null
}

const ID = /^[A-Za-z0-9_-]{6,80}$/
/** The payment as ShadhinPay reports it (read with our key), by our txn id, or by paymentId. */
export async function readShadhin({ paymentId, txn }) {
  if (paymentId && ID.test(paymentId)) {
    const p = await readPayment(paymentId)
    if (p) return p
  }
  if (txn && ID.test(txn)) {
    const f = await findByTxn(txn)
    return f?.paymentId ? (await readPayment(f.paymentId)) || f : f
  }
  return null
}

// ShadhinPay marks sandbox payments environment "TEST" / billable false (seen on Dorzi, 4 Dec 2026)
export const looksSandbox = (p) => {
  const e = String(p.environment || p.mode || '').toUpperCase()
  return p.billable === false || e === 'TEST' || e === 'SANDBOX' || p.sandbox === true || p.testMode === true
}
