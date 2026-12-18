// Opens a ShadhinPay checkout for one week of LiveSports Pro. The price comes from the server.
import { NextResponse } from 'next/server'
import crypto from 'crypto'
import { bdPhone, createCharge, shadhinConfigured } from '../../../../lib/shadhinpay'
import { PRO_PRICE_BDT, PRO_PRICE_USD } from '../../../../lib/proPass'

export const dynamic = 'force-dynamic'

export async function POST(req) {
  if (!shadhinConfigured()) return NextResponse.json({ error: 'Online payment is not set up yet.' }, { status: 503 })
  const body = await req.json().catch(() => ({}))
  const card = body.method === 'card'
  const phone = bdPhone(body.phone)
  // bKash needs the payer's number; card goes through Stripe, which still wants a contact number
  if (!phone) return NextResponse.json({ needPhone: true, error: 'Enter your bKash number (01XXXXXXXXX).' }, { status: 400 })
  const txn = `lspro-${crypto.randomBytes(5).toString('hex')}-${Date.now().toString(36)}`
  const origin = process.env.SITE_URL || new URL(req.url).origin
  const amount = card ? PRO_PRICE_USD : PRO_PRICE_BDT
  const currency = card ? 'USD' : 'BDT'
  try {
    const { url } = await createCharge({
      amount, currency, txn, phone,
      vendor: card ? 'STRIPE' : 'BKASH',
      callbackUrl: `${origin}/api/pro/callback?tx=${encodeURIComponent(txn)}`,
      description: 'LiveSports Pro · 1 week',
      values: { valueA: 'lspro', valueB: card ? 'card' : 'bkash', valueC: `${amount}|${currency}` },
    })
    return NextResponse.json({ url })
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: e.status || 500 })
  }
}
