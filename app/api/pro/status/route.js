import { NextResponse } from 'next/server'
import { PRO_PRICE_BDT, PRO_PRICE_USD, clearPass, readPass } from '../../../../lib/proPass'
import { shadhinConfigured } from '../../../../lib/shadhinpay'

export const dynamic = 'force-dynamic'

export async function GET() {
  const p = readPass()
  return NextResponse.json(
    { pro: !!p, until: p?.until || 0, test: !!p?.test, priceBdt: PRO_PRICE_BDT, priceUsd: PRO_PRICE_USD, payments: shadhinConfigured() },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}

// Switch this device back to Free
export async function DELETE() {
  clearPass()
  return NextResponse.json({ pro: false })
}
