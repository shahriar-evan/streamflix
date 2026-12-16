'use client'
// Match-page broadcast: finds the admin-managed sources for this match and the viewer's
// country, then shows the Sportzfy-style player with a channel selector. Falls back to
// the official-broadcaster list when no source is set up.
import { useEffect, useMemo, useState } from 'react'
import { sourcesForMatch } from '../lib/sources'
import BroadcastPlayer from './BroadcastPlayer'
import WatchLive, { useCountry } from './WatchLive'

export default function MatchBroadcast({ match, onBack }) {
  const [country] = useCountry()
  const [state, setState] = useState({ loading: true, sources: [], showTest: false })

  useEffect(() => {
    let off = false
    const forceTest = typeof location !== 'undefined' && new URLSearchParams(location.search).get('test') === '1'
    fetch('/api/sources')
      .then((r) => r.json())
      .then((d) => !off && setState({ loading: false, sources: d.sources || [], showTest: forceTest || !!d.showTestSources }))
      .catch(() => !off && setState({ loading: false, sources: [], showTest: forceTest }))
    return () => { off = true }
  }, [])

  const list = useMemo(
    () => sourcesForMatch(state.sources, match, country, { withTest: state.showTest }),
    [state, match, country],
  )

  if (state.loading) return <div className="bp bp-skel"><div className="bp-msg"><span className="bp-spin" /><span>Finding broadcasts…</span></div></div>
  if (!list.length) return <WatchLive match={match} />
  const title = match.team1 ? `${match.team1.name} vs ${match.team2.name}` : match.title
  return (
    <>
      <BroadcastPlayer key={match.id} title={title} sources={list} onBack={onBack} />
      <WatchLive match={match} compact />
    </>
  )
}
