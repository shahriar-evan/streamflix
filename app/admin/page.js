'use client'
// Admin: manage the broadcast sources the match-page player offers.
import { useEffect, useState } from 'react'
import BroadcastPlayer from '../../components/BroadcastPlayer'
import { EMPTY_SOURCE, QUALITIES, SOURCE_TYPES, isPlayable, normalizeSource } from '../../lib/sources'

const STORAGE = {
  blob: 'Saved in Vercel Blob',
  file: 'Saved in data/sources.local.json (local dev)',
  seed: 'Read-only: connect a Vercel Blob store to save changes',
}
const csv = (a) => (Array.isArray(a) ? a.join(', ') : a || '')

function Login({ onDone }) {
  const [pw, setPw] = useState('')
  const [err, setErr] = useState('')
  const [info, setInfo] = useState(null)
  useEffect(() => { fetch('/api/admin/login').then((r) => r.json()).then(setInfo).catch(() => {}) }, [])
  const submit = async (e) => {
    e.preventDefault()
    setErr('')
    const r = await fetch('/api/admin/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ password: pw }) })
    const d = await r.json().catch(() => ({}))
    r.ok ? onDone() : setErr(d.error || 'Sign-in failed')
  }
  return (
    <form className="adm-login" onSubmit={submit}>
      <h1>Broadcast sources</h1>
      {info && !info.configured ? (
        <p className="adm-warn">Set an <code>ADMIN_PASSWORD</code> environment variable (8+ characters) on the server to enable the admin panel.</p>
      ) : (
        <>
          <input type="password" placeholder="Admin password" value={pw} onChange={(e) => setPw(e.target.value)} autoFocus />
          <button className="adm-btn primary" type="submit">Sign in</button>
          {err && <p className="adm-err">{err}</p>}
        </>
      )}
    </form>
  )
}

function Status({ s }) {
  if (s.test) return <span className="adm-tag test">TEST</span>
  if (isPlayable(s)) return <span className="adm-tag play">PLAYS IN SITE</span>
  if (s.type === 'official' && s.url) return <span className="adm-tag ext">OFFICIAL LINK</span>
  return <span className="adm-tag none">NO SOURCE</span>
}

function Editor({ value, onSave, onCancel, onPreview }) {
  const [s, set] = useState(value)
  const f = (k) => (e) => set({ ...s, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
  const m = (k) => (e) => set({ ...s, match: { ...s.match, [k]: e.target.value } })
  const playable = s.type !== 'official'
  return (
    <div className="adm-modal" role="dialog" aria-modal="true">
      <form className="adm-form" onSubmit={(e) => { e.preventDefault(); onSave(normalizeSource(s)) }}>
        <h2>{value.id ? `Edit ${value.channel}` : 'New source'}</h2>
        <div className="adm-grid">
          <label>Channel name<input required value={s.channel} onChange={f('channel')} placeholder="TNT SPORTS FHD" /></label>
          <label>ID<input value={s.id} onChange={f('id')} placeholder="auto from name" disabled={!!value.id} /></label>
          <label>Logo URL<input value={s.logo} onChange={f('logo')} placeholder="https://… (optional)" /></label>
          <label>Badge colour<input type="color" value={s.color} onChange={f('color')} /></label>
          <label>Source type
            <select value={s.type} onChange={f('type')}>{Object.entries(SOURCE_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          </label>
          <label>Video quality<select value={s.quality} onChange={f('quality')}>{QUALITIES.map((q) => <option key={q}>{q}</option>)}</select></label>
          <label className="wide">{playable ? 'Authorised playback URL (.m3u8 / .mpd)' : 'Official platform URL'}
            <input value={s.url} onChange={f('url')} placeholder={playable ? 'https://licensed-cdn.example/live/master.m3u8' : 'https://www.willow.tv/'} />
          </label>
          {playable && (
            <>
              <label>DRM
                <select value={s.drm?.system || ''} onChange={(e) => set({ ...s, drm: { ...s.drm, system: e.target.value } })}>
                  <option value="">None</option><option value="widevine">Widevine</option><option value="playready">PlayReady</option><option value="fairplay">FairPlay</option>
                </select>
              </label>
              <label>DRM licence server URL
                <input value={s.drm?.licenseUrl || ''} onChange={(e) => set({ ...s, drm: { ...s.drm, licenseUrl: e.target.value } })} placeholder="from the provider" disabled={!s.drm?.system} />
              </label>
            </>
          )}
          <label>Countries (ISO, comma separated; empty = all)<input value={csv(s.countries)} onChange={f('countries')} placeholder="GB, IE" /></label>
          <label>Priority (lower plays first)<input type="number" value={s.priority} onChange={f('priority')} /></label>
          <label>Sports<input value={csv(s.match.sports)} onChange={m('sports')} placeholder="cricket, football" /></label>
          <label>Competitions (text in league name)<input value={csv(s.match.competitions)} onChange={m('competitions')} placeholder="tour of India, Premier League" /></label>
          <label>Teams<input value={csv(s.match.teams)} onChange={m('teams')} placeholder="India, Sri Lanka" /></label>
          <label>Match IDs<input value={csv(s.match.matchIds)} onChange={m('matchIds')} placeholder="cricket_24286-1529236" /></label>
          <label className="wide">Authorisation (licence / contract reference — kept private)
            <input value={s.authorization} onChange={f('authorization')} placeholder="e.g. Sublicence #123 with …, valid to 2027-03-31, territories: BD" />
          </label>
          <label className="chk"><input type="checkbox" checked={s.enabled} onChange={f('enabled')} /> Enabled</label>
          <label className="chk"><input type="checkbox" checked={s.test} onChange={f('test')} /> Test source (never shown as a real broadcast)</label>
        </div>
        {playable && !s.test && s.url && !s.authorization && (
          <p className="adm-warn">Add the authorisation reference. A public URL is not permission to redistribute a broadcast.</p>
        )}
        <div className="adm-actions">
          {playable && s.url && <button type="button" className="adm-btn" onClick={() => onPreview(normalizeSource(s))}>Test playback</button>}
          <span className="adm-spacer" />
          <button type="button" className="adm-btn" onClick={onCancel}>Cancel</button>
          <button type="submit" className="adm-btn primary">Save</button>
        </div>
      </form>
    </div>
  )
}

export default function AdminPage() {
  const [auth, setAuth] = useState(null) // null = checking
  const [data, setData] = useState(null)
  const [edit, setEdit] = useState(null)
  const [preview, setPreview] = useState(null)
  const [msg, setMsg] = useState('')

  const load = async () => {
    const r = await fetch('/api/admin/sources', { cache: 'no-store' })
    if (r.status === 401) return setAuth(false)
    const d = await r.json()
    setData(d)
    setAuth(true)
  }
  useEffect(() => { load() }, [])

  const save = async (next) => {
    setMsg('Saving…')
    const r = await fetch('/api/admin/sources', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(next) })
    const d = await r.json().catch(() => ({}))
    if (!r.ok) { setMsg(d.error || 'Save failed'); return false }
    setData(d); setMsg('Saved'); setTimeout(() => setMsg(''), 2000)
    return true
  }
  const upsert = async (src) => {
    const list = data.sources.filter((x) => x.id !== (edit.id || src.id))
    if (!edit.id && data.sources.some((x) => x.id === src.id)) { setMsg(`ID "${src.id}" already exists`); return }
    if (await save({ ...data, sources: [...list, src] })) setEdit(null)
  }
  const toggle = (s) => save({ ...data, sources: data.sources.map((x) => (x.id === s.id ? { ...x, enabled: !x.enabled } : x)) })
  const remove = (s) => { if (confirm(`Delete ${s.channel}?`)) save({ ...data, sources: data.sources.filter((x) => x.id !== s.id) }) }
  const logout = async () => { await fetch('/api/admin/login', { method: 'DELETE' }); setAuth(false); setData(null) }

  if (auth === null || (auth && !data)) return <main className="adm"><p className="muted">Loading…</p></main>
  if (!auth) return <main className="adm"><Login onDone={load} /></main>

  const sorted = [...data.sources].sort((a, b) => a.test - b.test || a.priority - b.priority)
  return (
    <main className="adm">
      <header className="adm-head">
        <div>
          <h1>Broadcast sources</h1>
          <p className="muted">{STORAGE[data.storage]} · {data.sources.filter((s) => s.enabled && isPlayable(s) && !s.test).length} licensed streams live</p>
        </div>
        <span className="adm-spacer" />
        {msg && <span className="adm-msg">{msg}</span>}
        <label className="chk">
          <input type="checkbox" checked={data.settings.showTestSources} onChange={(e) => save({ ...data, settings: { ...data.settings, showTestSources: e.target.checked } })} />
          Show test sources on match pages
        </label>
        <button className="adm-btn primary" onClick={() => setEdit({ ...EMPTY_SOURCE })}>+ Add source</button>
        <button className="adm-btn" onClick={logout}>Sign out</button>
      </header>

      <div className="adm-table-wrap">
        <table className="adm-table">
          <thead><tr><th>Channel</th><th>Status</th><th>Type</th><th>Countries</th><th>Matches</th><th>Quality</th><th>Priority</th><th>Enabled</th><th /></tr></thead>
          <tbody>
            {sorted.map((s) => (
              <tr key={s.id} className={s.enabled ? '' : 'off'}>
                <td>
                  <span className="adm-ch">
                    {s.logo ? <img src={s.logo} alt="" /> : <i style={{ background: s.color }}>{s.channel.slice(0, 3)}</i>}
                    <span><b>{s.channel}</b><small title={s.authorization}>{s.authorization || '—'}</small></span>
                  </span>
                </td>
                <td><Status s={s} /></td>
                <td>{s.type.toUpperCase()}{s.drm?.system ? ` · ${s.drm.system}` : ''}</td>
                <td>{csv(s.countries) || 'All'}</td>
                <td className="adm-small">{[csv(s.match.sports), csv(s.match.competitions), csv(s.match.teams), csv(s.match.matchIds)].filter(Boolean).join(' · ') || 'All'}</td>
                <td>{s.quality}</td>
                <td>{s.priority}</td>
                <td><input type="checkbox" checked={s.enabled} onChange={() => toggle(s)} aria-label={`Enable ${s.channel}`} /></td>
                <td className="adm-row-btns">
                  {isPlayable(s) && <button className="adm-btn sm" onClick={() => setPreview(s)}>Test</button>}
                  <button className="adm-btn sm" onClick={() => setEdit(s)}>Edit</button>
                  <button className="adm-btn sm danger" onClick={() => remove(s)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {preview && (
        <div className="adm-modal" onClick={(e) => e.target === e.currentTarget && setPreview(null)}>
          <div className="adm-preview">
            <BroadcastPlayer title={`Test: ${preview.channel}`} sources={[preview]} onBack={() => setPreview(null)} />
            <button className="adm-btn" onClick={() => setPreview(null)}>Close preview</button>
          </div>
        </div>
      )}
      {edit && <Editor value={edit} onSave={upsert} onCancel={() => setEdit(null)} onPreview={setPreview} />}
    </main>
  )
}
