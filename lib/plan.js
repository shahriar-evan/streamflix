'use client'
import { useEffect, useState } from 'react'

// ── Plans & ad rules ────────────────────────────────────────────────────────
export const PRO_PRICE = 2.99
export const PRO_PERIOD_DAYS = 7
export const AD_SECONDS = 15 // pre-roll / mid-roll length
export const MIDROLL_MINUTES = 25 // another ad every 20–30 minutes of watching

export const PLANS = [
  {
    id: 'free',
    name: 'Free',
    price: 0,
    period: 'forever',
    tagline: 'Everything free, supported by ads',
    features: [
      { text: 'All live scores, fixtures & highlights', on: true },
      { text: 'Free sports & news TV channels', on: true },
      { text: 'Auto-picks the best working stream', on: true },
      { text: 'Highest available quality', on: true },
      { text: 'Banner ads in the app', on: false },
      { text: `${AD_SECONDS}s ad before each stream`, on: false },
      { text: `${AD_SECONDS}s ad every ${MIDROLL_MINUTES} minutes`, on: false },
    ],
  },
  {
    id: 'pro',
    name: 'Pro',
    price: PRO_PRICE,
    period: 'week',
    tagline: 'Watch every match without ads',
    features: [
      { text: 'Everything in Free', on: true },
      { text: 'No banner ads', on: true },
      { text: 'No ads before streams — instant start', on: true },
      { text: 'No ads during matches', on: true },
      { text: 'Pro badge', on: true },
      { text: 'Pay with bKash or card · no auto-renew', on: true },
    ],
  },
]

// ── Plan store. Pro comes from the server (/api/pro/status), which checks the signed cookie set
// after a confirmed ShadhinPay payment. localStorage only caches it so ads don't flash on load. ──
const KEY = 'ls_plan'
const listeners = new Set()
let current = null
const fresh = (p) => (p?.tier === 'pro' && p.until > Date.now() ? p : { tier: 'free' })
const cached = () => { try { return fresh(JSON.parse(localStorage.getItem(KEY) || 'null')) } catch { return { tier: 'free' } } }
const publish = (p) => {
  current = fresh(p)
  try { localStorage.setItem(KEY, JSON.stringify(current)) } catch {}
  listeners.forEach((fn) => fn(current))
}
let loading = null
export function refreshPlan() {
  loading = fetch('/api/pro/status', { cache: 'no-store' })
    .then((r) => r.json())
    .then((d) => { publish(d.pro ? { tier: 'pro', until: d.until, test: d.test } : { tier: 'free' }); return d })
    .catch(() => null)
  return loading
}

/** Opens ShadhinPay. method: 'bkash' | 'card'. Sends the browser to the payment page, or resolves { error }. */
export async function startCheckout(method, phone) {
  const r = await fetch('/api/pro/checkout', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ method, phone }) })
  const d = await r.json().catch(() => ({}))
  if (r.ok && d.url) window.location.href = d.url
  return d
}

export async function cancelPro() {
  await fetch('/api/pro/status', { method: 'DELETE' }).catch(() => {})
  publish({ tier: 'free' })
}

export function usePlan() {
  const [plan, setPlan] = useState({ tier: 'free' })
  useEffect(() => {
    setPlan(current || cached())
    listeners.add(setPlan)
    if (!loading) refreshPlan()
    return () => { listeners.delete(setPlan) }
  }, [])
  return { ...plan, pro: plan.tier === 'pro' }
}

/** Prices and whether payments are set up, from the server. */
export function useProPrice() {
  const [d, setD] = useState(null)
  useEffect(() => { (loading || refreshPlan()).then((x) => x && setD(x)) }, [])
  return d
}
