'use client'
// Message after coming back from ShadhinPay (/?pro=ok|test|pending|fail|expired)
import { useEffect, useState } from 'react'
import { refreshPlan } from '../lib/plan'

const TEXT = {
  ok: ['✓ Payment received — Pro is on for 7 days. Enjoy LiveSports without ads!', 'ok'],
  test: ['Test payment received — Pro is on for 1 hour (ShadhinPay sandbox).', 'ok'],
  pending: ['Payment not completed yet. If money left your account, wait a minute and reload this page.', 'warn'],
  expired: ['That payment is older than a week, so its Pro time has ended.', 'warn'],
  fail: ['Payment was not completed. No Pro was added. You can try again.', 'err'],
}

export default function ProReturn() {
  const [msg, setMsg] = useState(null)
  useEffect(() => {
    const u = new URL(location.href)
    const k = u.searchParams.get('pro')
    if (!k || !TEXT[k]) return
    setMsg(TEXT[k])
    refreshPlan()
    u.searchParams.delete('pro')
    history.replaceState(null, '', u.pathname + (u.search || '') + u.hash)
    const t = setTimeout(() => setMsg(null), 9000)
    return () => clearTimeout(t)
  }, [])
  if (!msg) return null
  return (
    <div className={`pro-toast ${msg[1]}`} role="status" onClick={() => setMsg(null)}>{msg[0]}</div>
  )
}
