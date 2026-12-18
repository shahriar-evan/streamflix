// Server-only store of match → official YouTube video ids, so a known broadcast can be
// re-verified for 1 quota unit instead of being searched for again.
// Production: Vercel Blob. Local dev: data/stream-map.local.json. Neither: memory only.
import 'server-only'
import { promises as fs } from 'fs'
import path from 'path'

const BLOB = 'livesports/stream-map.json'
const LOCAL = path.join(process.cwd(), 'data', 'stream-map.local.json')
const KEEP = 7 * 24 * 3600 * 1000
const TTL = 60 * 1000
const hasBlob = () => !!process.env.BLOB_READ_WRITE_TOKEN
let memo = null // { at, data }

async function read() {
  if (memo && Date.now() - memo.at < TTL) return memo.data
  let data = null
  try {
    if (hasBlob()) {
      const { list } = await import('@vercel/blob')
      const b = (await list({ prefix: BLOB, limit: 1 })).blobs[0]
      if (b) data = await (await fetch(`${b.url}?t=${Date.now()}`, { cache: 'no-store' })).json()
    } else if (!process.env.VERCEL) data = JSON.parse(await fs.readFile(LOCAL, 'utf8'))
  } catch {}
  memo = { at: Date.now(), data: data || memo?.data || {} }
  return memo.data
}

export async function mappedVideos(matchId) {
  return (await read())[matchId]?.videos || []
}

export async function saveMapping(matchId, videos) {
  const data = await read()
  if ((data[matchId]?.videos || []).join() === videos.join()) return
  const next = Object.fromEntries(Object.entries(data).filter(([, v]) => Date.now() - v.at < KEEP))
  if (videos.length) next[matchId] = { at: Date.now(), videos }
  else delete next[matchId]
  memo = { at: Date.now(), data: next }
  try {
    if (hasBlob()) {
      const { put } = await import('@vercel/blob')
      await put(BLOB, JSON.stringify(next), { access: 'public', contentType: 'application/json', addRandomSuffix: false, allowOverwrite: true })
    } else if (!process.env.VERCEL) {
      await fs.mkdir(path.dirname(LOCAL), { recursive: true })
      await fs.writeFile(LOCAL, JSON.stringify(next, null, 2))
    }
  } catch (e) { console.error('[stream-map] save failed:', e.message) }
}
