'use client'
// Keeps the list of official YouTube broadcasts for a live match up to date.
import { useCallback, useEffect, useRef, useState } from 'react'

const EVERY = 60 * 1000

export default function useOfficialStreams(match) {
  const [state, setState] = useState({ id: '', streams: [] })
  const dead = useRef(new Set()) // ended or refused by the player during this visit
  const loadRef = useRef(null)
  const live = match.status === 'live'

  useEffect(() => {
    dead.current = new Set()
    if (!live) { loadRef.current = null; setState({ id: match.id, streams: [] }); return }
    let off = false
    const load = () =>
      fetch(`/api/official-live?id=${encodeURIComponent(match.id)}`, { cache: 'no-store' })
        .then((r) => r.json())
        .then((d) => {
          if (off) return
          // A failed lookup says nothing about the stream that is already playing
          setState((s) => (d.error && s.id === match.id ? s : { id: match.id, streams: (d.streams || []).filter((x) => !dead.current.has(x.id)) }))
        })
        .catch(() => !off && setState((s) => (s.id === match.id ? s : { id: match.id, streams: [] })))
    loadRef.current = load
    load()
    const t = setInterval(() => document.visibilityState === 'visible' && load(), EVERY)
    return () => { off = true; clearInterval(t) }
  }, [match.id, live])

  // Drop a stream that stopped and look for another one straight away
  const markDead = useCallback((videoId) => {
    dead.current.add(videoId)
    setState((s) => ({ ...s, streams: s.streams.filter((x) => x.id !== videoId) }))
    loadRef.current?.()
  }, [])
  const refresh = useCallback(() => { dead.current.clear(); loadRef.current?.() }, [])

  const ready = state.id === match.id
  return { loading: live && !ready, streams: ready ? state.streams : [], markDead, refresh }
}
