import { NextResponse } from 'next/server'
import { isAdmin } from '../../../../lib/adminAuth'
import { loadSources, saveSources, storageMode } from '../../../../lib/sourceStore'

export const dynamic = 'force-dynamic'
const denied = () => NextResponse.json({ error: 'Not signed in.' }, { status: 401 })

export async function GET() {
  if (!isAdmin()) return denied()
  const data = await loadSources({ fresh: true })
  return NextResponse.json({ ...data, storage: storageMode() })
}

export async function PUT(req) {
  if (!isAdmin()) return denied()
  try {
    const body = await req.json()
    const data = await saveSources(body)
    return NextResponse.json({ ...data, storage: storageMode() })
  } catch (e) {
    return NextResponse.json({ error: e.message || 'Save failed' }, { status: 400 })
  }
}
