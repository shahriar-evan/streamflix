// Official YouTube live broadcasts for one live match, verified server-side.
// GET /api/official-live?id=<match id>  →  { configured, streams: [{ id, title, channel }] }
import { NextResponse } from 'next/server'
import { getMatches } from '../../../lib/matches'
import { officialStreams, youtubeConfigured } from '../../../lib/youtubeLive'

export const dynamic = 'force-dynamic'
export const maxDuration = 30

export async function GET(req) {
  const send = (body) => NextResponse.json(body, { headers: { 'Cache-Control': 'no-store' } })
  if (!youtubeConfigured()) return send({ configured: false, streams: [] })
  const id = new URL(req.url).searchParams.get('id') || ''
  try {
    // Only matches from our own live feed are looked up, so the quota can't be spent on made-up ones
    const match = (await getMatches()).find((m) => m.id === id)
    const country = req.headers.get('x-vercel-ip-country') || ''
    return send({ configured: true, streams: match ? await officialStreams(match, country) : [] })
  } catch (e) {
    console.error('[official-live]', e.message)
    return send({ configured: true, error: true, streams: [] })
  }
}
