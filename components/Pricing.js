'use client'
import { useEffect, useState } from 'react'
import { PLANS, PRO_PRICE, cancelPro, startCheckout, usePlan, useProPrice } from '../lib/plan'
import Icon from './Icon'

export default function Pricing() {
  const plan = usePlan()
  const [checkout, setCheckout] = useState(false)

  return (
    <div className="pricing">
      <div className="pricing-head">
        <h2>Choose your plan</h2>
        <p>Every match and channel is free. Go Pro to watch without ads.</p>
      </div>

      <div className="plans">
        {PLANS.map((p) => {
          const current = (p.id === 'pro') === plan.pro
          return (
            <div key={p.id} className={`plan ${p.id === 'pro' ? 'plan-pro' : ''} ${current ? 'current' : ''}`}>
              {p.id === 'pro' && <span className="plan-ribbon">Best value</span>}
              <div className="plan-name">{p.id === 'pro' && <Icon name="star" size={18} fill />}{p.name}</div>
              <div className="plan-price">
                {p.price === 0 ? <b>$0</b> : <b>${p.price}</b>}
                <span>/{p.period}</span>
              </div>
              <p className="plan-tag">{p.tagline}</p>
              <ul>
                {p.features.map((f) => (
                  <li key={f.text} className={f.on ? 'on' : 'off'}>
                    <span className="fi">{f.on ? '✓' : '•'}</span>{f.text}
                  </li>
                ))}
              </ul>
              {p.id === 'free' ? (
                <button className="btn plan-btn" disabled={!plan.pro} onClick={cancelPro}>
                  {plan.pro ? 'Switch to Free' : 'Your current plan'}
                </button>
              ) : plan.pro ? (
                <button className="btn plan-btn btn-gold" disabled>
                  <Icon name="star" size={16} fill />Pro{plan.test ? ' (test)' : ''} active · until {new Date(plan.until).toLocaleDateString()}
                </button>
              ) : (
                <button className="btn plan-btn btn-gold" onClick={() => setCheckout(true)}>
                  Go Pro — 1 week
                </button>
              )}
            </div>
          )
        })}
      </div>

      <p className="pricing-foot">Pay with bKash (৳) or card ($). Pro lasts one week on this device and does not renew by itself.</p>

      {checkout && <Checkout onClose={() => setCheckout(false)} />}
    </div>
  )
}

function Checkout({ onClose }) {
  const price = useProPrice()
  const [method, setMethod] = useState('bkash')
  const [phone, setPhone] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  useEffect(() => { try { setPhone(localStorage.getItem('ls_bkash') || '') } catch {} }, [])
  const ok = /^01[3-9][0-9]{8}$/.test(phone.replace(/[^0-9]/g, '').slice(-11))
  const pay = async () => {
    setBusy(true); setErr('')
    try { localStorage.setItem('ls_bkash', phone) } catch {}
    const d = await startCheckout(method, phone)
    if (!d.url) { setErr(d.error || 'Payment could not start. Try again.'); setBusy(false) }
  }
  const amount = method === 'card' ? `$${price?.priceUsd ?? PRO_PRICE}` : `৳${price?.priceBdt ?? '…'}`
  return (
    <div className="modal-wrap" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <button className="icon-btn modal-x" onClick={onClose} aria-label="Close"><Icon name="x" size={20} /></button>
        <div className="modal-title"><Icon name="star" size={20} fill />LiveSports Pro</div>
        <div className="modal-price"><b>{amount}</b><span>/week</span></div>
        <ul className="modal-list">
          <li>✓ No banner ads</li>
          <li>✓ No ads before or during streams</li>
          <li>✓ One-time payment, no auto-renew</li>
        </ul>
        {price && !price.payments ? (
          <div className="demo-note"><Icon name="info" size={16} /><span>Online payment isn&apos;t set up yet.</span></div>
        ) : (
          <>
            <div className="pay-methods" role="radiogroup" aria-label="Payment method">
              <button role="radio" aria-checked={method === 'bkash'} className={`pay-m ${method === 'bkash' ? 'on' : ''}`} onClick={() => setMethod('bkash')}>
                <b className="pay-bkash">bKash</b><small>৳{price?.priceBdt ?? '…'}</small>
              </button>
              <button role="radio" aria-checked={method === 'card'} className={`pay-m ${method === 'card' ? 'on' : ''}`} onClick={() => setMethod('card')}>
                <b>Card</b><small>${price?.priceUsd ?? PRO_PRICE} · Visa / Mastercard</small>
              </button>
            </div>
            <label className="pay-phone">
              <span>{method === 'bkash' ? 'bKash number' : 'Mobile number'}</span>
              <input inputMode="numeric" autoComplete="tel" placeholder="01XXXXXXXXX" value={phone} onChange={(e) => setPhone(e.target.value)} />
            </label>
            {err && <p className="pay-err">{err}</p>}
            <button className="btn btn-gold plan-btn" disabled={!ok || busy} onClick={pay}>
              {busy ? 'Opening payment…' : `Pay ${amount} with ${method === 'card' ? 'card' : 'bKash'}`}
            </button>
            <p className="pay-note">Secure payment by ShadhinPay. {method === 'bkash' ? 'You confirm on bKash’s own page with OTP and PIN — LiveSports never sees them.' : 'Card details go to Stripe, not LiveSports.'}</p>
          </>
        )}
      </div>
    </div>
  )
}
