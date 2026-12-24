'use client'
// Admin: write, publish and delete news posts.
import { useEffect, useState } from 'react'
import Link from 'next/link'
import AdminLogin from '../../../components/AdminLogin'
import PostBody from '../../../components/PostBody'
import { formatDay } from '../../../lib/format'

const EMPTY = { slug: '', title: '', summary: '', author: '', body: '', published: false }

export default function AdminNews() {
  const [auth, setAuth] = useState(null) // null = checking
  const [data, setData] = useState({ posts: [], storage: '' })
  const [edit, setEdit] = useState(null) // { post, original }
  const [preview, setPreview] = useState(false)
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  const call = async (url, opts) => {
    const r = await fetch(url, { cache: 'no-store', ...opts }).catch(() => null)
    const d = (await r?.json().catch(() => null)) || {}
    if (r?.status === 401) { setAuth(false); return null }
    if (!r?.ok) { setMsg(d.error || 'Could not reach the server. Your text is still here.'); return null }
    setData(d)
    setMsg('')
    return d
  }
  const load = async () => { if (await call('/api/admin/posts')) setAuth(true); else setAuth((a) => (a === null ? 'error' : a)) }
  useEffect(() => { load() }, [])

  const set = (k) => (e) => setEdit((x) => ({ ...x, post: { ...x.post, [k]: e.target.value } }))
  const save = async (published) => {
    setBusy(true)
    const d = await call('/api/admin/posts', {
      method: 'PUT', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ post: { ...edit.post, published }, original: edit.original }),
    })
    setBusy(false)
    if (d) { setEdit(null); setMsg(published ? 'Published' : 'Draft saved') }
  }
  const remove = (p) => confirm(`Delete "${p.title}"? This can't be undone.`) && call(`/api/admin/posts?slug=${encodeURIComponent(p.slug)}`, { method: 'DELETE' })
  const open = (post, original) => { setEdit({ post: { ...post }, original }); setPreview(false); setMsg('') }

  if (auth === null) return <main className="adm"><p className="muted">Loading…</p></main>
  if (auth === false) return <main className="adm"><AdminLogin title="News posts" onDone={load} />{edit && <p className="muted">Sign in again to save. Your text is kept while this page stays open.</p>}</main>
  if (auth === 'error') return <main className="adm"><p className="adm-err">{msg}</p><button className="adm-btn" onClick={load}>Try again</button></main>

  if (edit) {
    const { post, original } = edit
    return (
      <main className="adm adm-post">
        <header className="adm-head"><h1>{original ? 'Edit post' : 'New post'}</h1><span className="adm-spacer" />{msg && <span className="adm-err" role="alert">{msg}</span>}</header>
        <label>Title<input value={post.title} maxLength={160} onChange={set('title')} /></label>
        <label>Summary (shown in the list and on Google)<textarea rows={2} maxLength={300} value={post.summary} onChange={set('summary')} /></label>
        <label>Author name<input value={post.author} maxLength={80} onChange={set('author')} /></label>
        {!post.publishedAt && <label>Address, in English (optional)<input value={post.slug} placeholder="made from the title if empty" maxLength={80} onChange={set('slug')} /></label>}
        <label>Post<textarea rows={18} value={post.body} onChange={set('body')} /></label>
        <p className="muted">Blank line = new paragraph. Start a line with ## for a heading or - for a list. Link: [text](https://example.com)</p>
        <div className="adm-actions">
          <button className="adm-btn primary" disabled={busy} onClick={() => save(true)}>{post.published ? 'Update' : 'Publish'}</button>
          <button className="adm-btn" disabled={busy} onClick={() => save(false)}>{post.published ? 'Unpublish to draft' : 'Save draft'}</button>
          <button className="adm-btn" onClick={() => setPreview(!preview)}>{preview ? 'Hide preview' : 'Preview'}</button>
          <button className="adm-btn" disabled={busy} onClick={() => setEdit(null)}>Cancel</button>
        </div>
        {preview && <article className="info-main adm-prev"><h1>{post.title}</h1><PostBody text={post.body} /></article>}
      </main>
    )
  }

  return (
    <main className="adm">
      <header className="adm-head">
        <div><h1>News posts</h1><p className="muted"><Link href="/admin">Broadcast sources</Link></p></div>
        <span className="adm-spacer" />
        {msg && <span className="adm-msg" role="status">{msg}</span>}
        <button className="adm-btn primary" disabled={data.storage === 'none'} onClick={() => open(EMPTY, '')}>+ New post</button>
      </header>
      {data.storage === 'none' && <p className="adm-warn">Connect a Vercel Blob store to save posts.</p>}
      {data.posts.length === 0 ? <p className="muted">No posts yet.</p> : (
        <div className="adm-table-wrap"><table className="adm-table">
          <thead><tr><th>Title</th><th>Status</th><th>Updated</th><th /></tr></thead>
          <tbody>{data.posts.map((p) => (
            <tr key={p.slug}>
              <td><b>{p.title}</b></td>
              <td><span className={`adm-tag ${p.published ? 'play' : 'none'}`}>{p.published ? 'PUBLISHED' : 'DRAFT'}</span></td>
              <td>{formatDay(p.updatedAt)}</td>
              <td className="adm-row-btns">
                {p.published && <a className="adm-btn sm" href={`/news/${p.slug}`} target="_blank" rel="noreferrer">View</a>}
                <button className="adm-btn sm" onClick={() => open(p, p.slug)}>Edit</button>
                <button className="adm-btn sm danger" onClick={() => remove(p)}>Delete</button>
              </td>
            </tr>))}
          </tbody>
        </table></div>
      )}
    </main>
  )
}
