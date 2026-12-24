// Server-only persistence for broadcast sources. Nothing saved yet: the built-in SEED is used.
import 'server-only'
import { SEED, normalizeSource } from './sources'
import { readJson, storageMode as mode, writeJson } from './jsonStore'

export const storageMode = () => (mode() === 'none' ? 'seed' : mode())

function clean(data) {
  return {
    settings: { showTestSources: !!data?.settings?.showTestSources },
    sources: (data?.sources || []).map(normalizeSource).filter((s) => s.id && s.channel),
  }
}

// `fresh` is for the admin panel: a failed read throws there, so SEED can't be saved over real data
export async function loadSources({ fresh = false } = {}) {
  if (fresh) return clean((await readJson('sources', { fresh })) || SEED)
  return clean((await readJson('sources').catch(() => null)) || SEED)
}

export async function saveSources(input) {
  const data = clean(input)
  const ids = new Set()
  for (const s of data.sources) {
    if (ids.has(s.id)) throw new Error(`Duplicate source id: ${s.id}`)
    ids.add(s.id)
  }
  await writeJson('sources', data)
  return data
}
