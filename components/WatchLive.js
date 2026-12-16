'use client'
// Sportzfy-style "Watch Live" stage for a match without a free stream on LiveSports.
// It shows the official broadcasters for the viewer's country as source chips. Those services
// don't allow other sites to embed their video, so each chip opens the official platform.
import { useEffect, useMemo, useState } from 'react'
import { COUNTRIES, officialSources } from '../lib/broadcasters'

const KEY = 'lf_country'

export function useCountry() {
  const [country, setCountry] = useState('')
  useEffect(() => {
    let saved = ''
    try { saved = localStorage.getItem(KEY) || '' } catch {}
    if (saved) { setCountry(saved); return }
    fetch('/api/geo').then((r) => r.json()).then((d) => d?.country && setCountry(d.country)).catch(() => {})
  }, [])
  const pick = (c) => { setCountry(c); try { localStorage.setItem(KEY, c) } catch {} }
  return [country, pick]
}

function ProviderChip({ p }) {
  return (
    <a className="wl-chip" href={p.url} target="_blank" rel="noopener noreferrer">
      <span className="wl-logo" style={{ background: p.brand }}>{p.short}</span>
      <span className="wl-chip-txt"><b>{p.name}</b><small>{p.note}{p.paid ? ' · subscription' : ''}</small></span>
      <span className="wl-ext">Watch ↗</span>
    </a>
  )
}

export default function WatchLive({ match, compact = false }) {
  const [country, setCountry] = useCountry()
  const [open, setOpen] = useState(compact)
  const src = useMemo(() => officialSources(match, country), [match, country])
  const title = match.team1 ? `${match.team1.name} vs ${match.team2.name}` : match.title
  const live = match.status === 'live'

  const options = (
    <div className="wl-options">
      <div className="wl-opt-head">
        <span className="lc-lbl">Official broadcasters</span>
        <label className="wl-country">
          <span>Your country</span>
          <select value={country} onChange={(e) => setCountry(e.target.value)}>
            <option value="">Select…</option>
            {Object.entries(COUNTRIES).map(([c, n]) => <option key={c} value={c}>{n}</option>)}
            {country && !COUNTRIES[country] && <option value={country}>{country}</option>}
          </select>
        </label>
      </div>

      {src.local.length > 0 ? (
        <>
          <div className="wl-chips">{src.local.map((p) => <ProviderChip key={p.id} p={p} />)}</div>
          {!src.sure && <p className="wl-hint">Usual rights holder in {COUNTRIES[country] || country}. Check its schedule for this match.</p>}
        </>
      ) : (
        <p className="wl-hint">{country ? `No official broadcaster found for ${COUNTRIES[country] || country} yet.` : 'Pick your country to see where this match is shown.'}</p>
      )}

      {src.other.length > 0 && (
        <details className="wl-other">
          <summary>Other countries</summary>
          {src.other.map((o) => (
            <div key={o.country} className="wl-other-row">
              <span>{o.name}</span>
              <div className="wl-chips">{o.providers.map((p) => <ProviderChip key={p.id} p={p} />)}</div>
            </div>
          ))}
        </details>
      )}

      {src.guide && (
        <a className="wl-guide" href={src.guide.url} target="_blank" rel="noopener noreferrer">All official broadcasters · {src.guide.name} ↗</a>
      )}
      <p className="wl-legal">These services don’t let other websites play their video, so the match opens on the official platform.</p>
    </div>
  )

  if (compact) return <section className="block wl-block">{options}</section>

  return (
    <div className="wl">
      <div className="wl-stage">
        <div className="wl-top">
          <span className="wl-title">{title}</span>
          {live && <span className="live-pill"><i />LIVE</span>}
        </div>
        {!open ? (
          <button className="wl-play" onClick={() => setOpen(true)}>
            <span className="wl-play-ico">▶</span>
            <b>{live ? 'Watch Live' : 'Where to watch'}</b>
            <small>{match.league}</small>
          </button>
        ) : (
          options
        )}
      </div>
    </div>
  )
}
