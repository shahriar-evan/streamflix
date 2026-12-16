// Server-only persistence for broadcast sources.
// Production: Vercel Blob (needs BLOB_READ_WRITE_TOKEN, created by connecting a Blob store).
// Local dev without a token: data/sources.local.json. With neither, the built-in SEED is used.
import 'server-only'
import { promises as fs } from 'fs'
import path from 'path'
import { SEED, normalizeSource } from './sources'

const BLOB_PREFIX = 'livesports/sources-'
const LOCAL = path.join(process.cwd(), 'data', 'sources.local.json')
const hasBlob = () => !!process.env.BLOB_READ_WRITE_TOKEN
let memo = null // { at, data }
const TTL = 10 * 1000

export function storageMode() {
  if (hasBlob()) return 'blob'
  return process.env.VERCEL ? 'seed' : 'file'
}

function clean(data) {
  return {
    settings: { showTestSources: !!data?.settings?.showTestSources },
    sources: (data?.sources || []).map(normalizeSource).filter((s) => s.id && s.channel),
  }
}

async function readBlob() {
  const { list } = await import('@vercel/blob')
  const { blobs } = await list({ prefix: BLOB_PREFIX })
  if (!blobs.length) return null
  const latest = blobs.sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt))[0]
  const r = await fetch(latest.url, { cache: 'no-store' })
  return r.ok ? r.json() : null
}

async function writeBlob(data) {
  const { put, list, del } = await import('@vercel/blob')
  // Random suffix keeps the file URL unguessable; older versions are removed after the write
  const saved = await put(`${BLOB_PREFIX}${Date.now()}.json`, JSON.stringify(data), {
    access: 'public', contentType: 'application/json', addRandomSuffix: true,
  })
  const { blobs } = await list({ prefix: BLOB_PREFIX })
  const old = blobs.filter((b) => b.url !== saved.url).map((b) => b.url)
  if (old.length) await del(old)
}

export async function loadSources({ fresh = false } = {}) {
  if (!fresh && memo && Date.now() - memo.at < TTL) return memo.data
  let data = null
  try {
    if (hasBlob()) data = await readBlob()
    else if (!process.env.VERCEL) data = JSON.parse(await fs.readFile(LOCAL, 'utf8'))
  } catch {}
  data = clean(data || SEED)
  memo = { at: Date.now(), data }
  return data
}

export async function saveSources(input) {
  const data = clean(input)
  const ids = new Set()
  for (const s of data.sources) {
    if (ids.has(s.id)) throw new Error(`Duplicate source id: ${s.id}`)
    ids.add(s.id)
  }
  if (hasBlob()) await writeBlob(data)
  else if (!process.env.VERCEL) { await fs.mkdir(path.dirname(LOCAL), { recursive: true }); await fs.writeFile(LOCAL, JSON.stringify(data, null, 2)) }
  else throw new Error('Saving needs a Vercel Blob store (BLOB_READ_WRITE_TOKEN is not set).')
  memo = { at: Date.now(), data }
  return data
}
