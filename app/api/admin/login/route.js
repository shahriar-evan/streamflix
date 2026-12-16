import { NextResponse } from 'next/server'
import { adminConfigured, checkPassword, endSession, isAdmin, startSession } from '../../../../lib/adminAuth'

export const dynamic = 'force-dynamic'

// Small in-memory brake on password guessing (per server instance)
const tries = new Map()

export async function GET() {
  return NextResponse.json({ configured: adminConfigured(), admin: isAdmin() })
}

export async function POST(req) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0] || 'local'
  const t = tries.get(ip) || { n: 0, until: 0 }
  if (t.until > Date.now()) return NextResponse.json({ error: 'Too many attempts. Wait a few minutes.' }, { status: 429 })
  const { password } = await req.json().catch(() => ({}))
  if (!adminConfigured()) return NextResponse.json({ error: 'ADMIN_PASSWORD is not set on the server.' }, { status: 503 })
  if (!checkPassword(password)) {
    t.n += 1
    if (t.n >= 5) { t.until = Date.now() + 5 * 60 * 1000; t.n = 0 }
    tries.set(ip, t)
    return NextResponse.json({ error: 'Wrong password.' }, { status: 401 })
  }
  tries.delete(ip)
  startSession()
  return NextResponse.json({ ok: true })
}

export async function DELETE() {
  endSession()
  return NextResponse.json({ ok: true })
}
