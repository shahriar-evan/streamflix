// Viewer's country (ISO-2) from Vercel's edge header; used to pick the official broadcaster.
import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

export function GET(req) {
  const country = (req.headers.get('x-vercel-ip-country') || '').toUpperCase()
  return NextResponse.json({ country: /^[A-Z]{2}$/.test(country) ? country : '' }, { headers: { 'Cache-Control': 'no-store' } })
}
