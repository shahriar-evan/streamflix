// Public list of enabled broadcast sources for the match-page player.
import { NextResponse } from 'next/server'
import { loadSources } from '../../../lib/sourceStore'
import { publicSource } from '../../../lib/sources'

export const dynamic = 'force-dynamic'

export async function GET() {
  const { settings, sources } = await loadSources()
  return NextResponse.json(
    { showTestSources: settings.showTestSources, sources: sources.filter((s) => s.enabled).map(publicSource) },
    { headers: { 'Cache-Control': 'public, s-maxage=15, stale-while-revalidate=60' } },
  )
}
