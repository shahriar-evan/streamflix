'use client'
import { useEffect, useState } from 'react'

export default function AdminLogin({ title, onDone }) {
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
      <h1>{title}</h1>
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
