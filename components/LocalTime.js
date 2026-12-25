'use client'
import { useSyncExternalStore } from 'react'
import { formatDate, formatTime } from '../lib/format'

const subscribe = () => () => {}

// Match time in the visitor's own timezone. The server does not know that timezone, so the
// first render uses UTC on both sides (no hydration mismatch) and then switches to local time.
export default function LocalTime({ iso, date = false }) {
  const utc = useSyncExternalStore(subscribe, () => false, () => true)
  return date ? formatDate(iso, utc) : formatTime(iso, utc)
}
