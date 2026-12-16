'use client'
// One place that decides which ad network runs:
//  - inside the LiveSports Android app (Capacitor) → native AdMob banner + occasional interstitial
//  - on the website → Google AdSense script
// Google policy: AdSense must not run inside the app, so the two never load together.
import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'
import { usePlan } from '../lib/plan'
import { ADSENSE_CLIENT, ADMOB_BANNER, ADMOB_INTERSTITIAL, ADMOB_TESTING } from '../lib/site'

const INTERSTITIAL_GAP = 3 * 60 * 1000 // at most one full-screen ad every 3 minutes

export const isApp = () => typeof window !== 'undefined' && !!window.Capacitor?.isNativePlatform?.()
const admob = () => window.Capacitor?.Plugins?.AdMob

function loadAdSense() {
  if (!ADSENSE_CLIENT || document.getElementById('adsense')) return
  const s = document.createElement('script')
  s.id = 'adsense'
  s.async = true
  s.crossOrigin = 'anonymous'
  s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`
  document.head.appendChild(s)
}

const setBannerSpace = (h) => document.documentElement.style.setProperty('--appad', `${Math.round(h || 0)}px`)

export default function AppAds() {
  const { pro } = usePlan()
  const path = usePathname()
  const ready = useRef(false)
  const lastFull = useRef(Date.now()) // no full-screen ad right at launch

  // Start the right network once
  useEffect(() => {
    if (!isApp()) { loadAdSense(); return }
    document.documentElement.classList.add('in-app')
    const A = admob()
    if (!A || pro) return
    let off = []
    ;(async () => {
      try {
        await A.initialize({ initializeForTesting: ADMOB_TESTING })
        // EU/UK consent form (UMP) when required
        try {
          const c = await A.requestConsentInfo()
          if (c?.isConsentFormAvailable && c?.status === 'REQUIRED') await A.showConsentForm()
        } catch {}
        off.push(await A.addListener('bannerAdSizeChanged', (s) => setBannerSpace(s?.height)))
        off.push(await A.addListener('bannerAdFailedToLoad', () => setBannerSpace(0)))
        await A.showBanner({ adId: ADMOB_BANNER, adSize: 'ADAPTIVE_BANNER', position: 'BOTTOM_CENTER', margin: 0, isTesting: ADMOB_TESTING })
        ready.current = true
        A.prepareInterstitial({ adId: ADMOB_INTERSTITIAL, isTesting: ADMOB_TESTING }).catch(() => {})
      } catch {}
    })()
    // Hide the banner while a video is fullscreen
    const fs = () => {
      if (!ready.current) return
      if (document.fullscreenElement || document.webkitFullscreenElement) { A.hideBanner().catch(() => {}); setBannerSpace(0) }
      else A.resumeBanner().catch(() => {})
    }
    document.addEventListener('fullscreenchange', fs)
    document.addEventListener('webkitfullscreenchange', fs)
    return () => {
      off.forEach((l) => l?.remove?.())
      document.removeEventListener('fullscreenchange', fs)
      document.removeEventListener('webkitfullscreenchange', fs)
    }
  }, [pro])

  // Pro bought inside the app → remove ads
  useEffect(() => {
    if (pro && ready.current) { admob()?.removeBanner().catch(() => {}); setBannerSpace(0); ready.current = false }
  }, [pro])

  // Full-screen ad when opening a match (rate-limited)
  useEffect(() => {
    if (!ready.current || pro || !path?.startsWith('/match/')) return
    if (Date.now() - lastFull.current < INTERSTITIAL_GAP) return
    const A = admob()
    lastFull.current = Date.now()
    A.showInterstitial()
      .catch(() => {})
      .finally(() => A.prepareInterstitial({ adId: ADMOB_INTERSTITIAL, isTesting: ADMOB_TESTING }).catch(() => {}))
  }, [path, pro])

  return null
}
