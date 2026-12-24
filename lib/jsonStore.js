// Server-only JSON documents, one file per name.
// Production: a private Vercel Blob store (BLOB_READ_WRITE_TOKEN). Local dev: data/<name>.local.json.
// Reads go through Next's data cache and are refreshed on every write, which keeps the number of
// Blob operations low (the free plan has a monthly limit).
import 'server-only'
import { promises as fs } from 'fs'
import path from 'path'
import { revalidateTag, unstable_cache } from 'next/cache'

const CACHE = 15 * 60 // seconds
const key = (name) => `livesports/${name}.json`
const file = (name) => path.join(process.cwd(), 'data', `${name}.local.json`)
const tag = (name) => `store:${name}`

export function storageMode() {
  if (process.env.BLOB_READ_WRITE_TOKEN) return 'blob'
  return process.env.VERCEL ? 'none' : 'file'
}

// null = nothing saved yet. Any other problem throws, so a failed read is never mistaken for
// an empty store and then written back over real data.
async function readBlob(name) {
  const { get } = await import('@vercel/blob')
  const r = await get(key(name), { access: 'private', useCache: false })
  return r ? new Response(r.stream).json() : null
}

export async function readJson(name, { fresh = false } = {}) {
  const mode = storageMode()
  if (mode === 'none') return null
  if (mode === 'file') {
    try { return JSON.parse(await fs.readFile(file(name), 'utf8')) } catch (e) { if (e.code === 'ENOENT') return null; throw e }
  }
  return fresh ? readBlob(name) : unstable_cache(() => readBlob(name), ['store', name], { revalidate: CACHE, tags: [tag(name)] })()
}

export async function writeJson(name, data) {
  const mode = storageMode()
  if (mode === 'none') throw new Error('Saving needs a Vercel Blob store (BLOB_READ_WRITE_TOKEN is not set).')
  if (mode === 'file') {
    await fs.mkdir(path.dirname(file(name)), { recursive: true })
    await fs.writeFile(file(name), JSON.stringify(data, null, 2))
    return
  }
  const { put } = await import('@vercel/blob')
  await put(key(name), JSON.stringify(data), { access: 'private', contentType: 'application/json', addRandomSuffix: false, allowOverwrite: true })
  revalidateTag(tag(name))
}
