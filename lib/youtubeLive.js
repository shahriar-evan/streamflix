// Server-only: finds and verifies official YouTube live broadcasts with the YouTube Data API v3.
//
// Quota (10,000 units/day by default), shared by all visitors through Next's data cache:
//   recent uploads of each official channel  1 unit per channel, every 10 min per sport
//   verification of up to 50 videos          1 unit, every minute per watched match
//   search (only when nothing was found)     100 units, at most once per match per hour
import 'server-only'
import { unstable_cache } from 'next/cache'
import { channelsForSport, officialChannel } from './officialChannels'
import { allowedIn, isForMatch, isPlayableLive } from './ytMatch'
import { mappedVideos, saveMapping } from './streamMap'
import { pool } from './leagues'

const API = 'https://www.googleapis.com/youtube/v3'
const key = () => process.env.YOUTUBE_API_KEY || ''
export const youtubeConfigured = () => !!key()

const MAX_SEARCHES = 20 // per server instance per day
let searches = { day: '', n: 0 }
let pausedUntil = 0 // set after a quota or key error

async function api(path, params) {
  if (Date.now() < pausedUntil) throw new Error('YouTube API paused after an error')
  const r = await fetch(`${API}/${path}?${new URLSearchParams(params)}`, {
    cache: 'no-store', headers: { 'X-Goog-Api-Key': key() }, signal: AbortSignal.timeout(8000),
  })
  if (r.ok) return r.json()
  const reason = (await r.json().catch(() => null))?.error?.errors?.[0]?.reason || ''
  if ([400, 401, 403, 429].includes(r.status)) {
    pausedUntil = Date.now() + 10 * 60 * 1000
    console.error(`[youtube] ${path}: ${r.status} ${reason}`)
  }
  throw new Error(`YouTube ${r.status} ${reason}`)
}

// The time window is part of the cache key, so an expired answer is never served.
const cached = (name, arg, seconds, fn) =>
  unstable_cache(fn, ['yt', name, arg, String(Math.floor(Date.now() / 1000 / seconds))], { revalidate: seconds })()

async function getVideos(ids) {
  const out = []
  for (let i = 0; i < ids.length; i += 50) {
    const d = await api('videos', { part: 'snippet,status,contentDetails,liveStreamingDetails', id: ids.slice(i, i + 50).join(','), maxResults: '50' })
    out.push(...(d.items || []))
  }
  // Keep only what the checks need
  return out.map((v) => ({
    id: v.id,
    snippet: { title: v.snippet?.title || '', channelId: v.snippet?.channelId, liveBroadcastContent: v.snippet?.liveBroadcastContent },
    status: { privacyStatus: v.status?.privacyStatus, embeddable: v.status?.embeddable },
    contentDetails: { regionRestriction: v.contentDetails?.regionRestriction, contentRating: v.contentDetails?.contentRating },
    liveStreamingDetails: v.liveStreamingDetails,
  }))
}

// Everything the official channels of a sport are streaming right now
const liveNow = (sport) => cached('live', sport, 600, async () => {
  let ok = 0
  const lists = await pool(channelsForSport(sport), 6, async (c) => {
    try {
      // A channel's uploads playlist has the channel's id with UU instead of UC
      const d = await api('playlistItems', { part: 'contentDetails', playlistId: c.id.replace(/^UC/, 'UU'), maxResults: '20' })
      ok++
      return (d.items || []).map((x) => x.contentDetails.videoId)
    } catch { return [] }
  })
  if (!ok) throw new Error('No official channel could be read') // not cached
  return (await getVideos([...new Set(lists.flat())])).filter(isPlayableLive)
})

// Streams scheduled long ago are missing from recent uploads; a search finds those
const searchLive = (match) => cached('search', match.id, 3600, async () => {
  const day = new Date().toISOString().slice(0, 10)
  if (searches.day !== day) searches = { day, n: 0 }
  if (searches.n >= MAX_SEARCHES) throw new Error('Daily search limit reached')
  searches.n++
  const d = await api('search', {
    part: 'snippet', type: 'video', eventType: 'live', videoEmbeddable: 'true', maxResults: '50',
    q: `${match.team1.name} vs ${match.team2.name}`,
  })
  return (d.items || []).filter((x) => officialChannel(x.snippet?.channelId)).map((x) => x.id.videoId)
})

// Verified official streams of a live match that the viewer's country may watch
export async function officialStreams(match, country) {
  if (match.status !== 'live' || !match.team1 || !match.team2) return []
  const valid = (v) => officialChannel(v.snippet.channelId) && isForMatch(v, match)

  const known = await mappedVideos(match.id)
  const found = channelsForSport(match.sport).length ? (await liveNow(match.sport)).filter(valid).map((v) => v.id) : []
  let ids = [...new Set([...known, ...found])].slice(0, 50)
  const verify = (list) => list.length
    ? cached('verify', list.join(), 60, () => getVideos(list)).then((vs) => vs.filter(valid))
    : Promise.resolve([])

  let videos = await verify(ids)
  if (!videos.length && channelsForSport(match.sport).length) {
    ids = await searchLive(match).catch(() => [])
    videos = await verify(ids)
  }
  await saveMapping(match.id, videos.map((v) => v.id))

  return videos
    .filter((v) => allowedIn(v.contentDetails.regionRestriction, country))
    .map((v) => ({ id: v.id, title: v.snippet.title, channel: officialChannel(v.snippet.channelId).name }))
}
