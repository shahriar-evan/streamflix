// Server-only store of match → official YouTube video ids, so a known broadcast can be
// re-verified for 1 quota unit instead of being searched for again.
import 'server-only'
import { readJson, storageMode, writeJson } from './jsonStore'

const KEEP = 7 * 24 * 3600 * 1000
let memory = {} // used when there is no storage

async function read() {
  if (storageMode() === 'none') return memory
  try { return (await readJson('stream-map')) || {} } catch { return memory }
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
  memory = next
  if (storageMode() === 'none') return
  try { await writeJson('stream-map', next) } catch (e) { console.error('[stream-map] save failed:', e.message) }
}
