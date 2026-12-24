// Site-wide settings. Set these in Vercel → Project → Settings → Environment Variables.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://streamflix-orpin.vercel.app').replace(/\/$/, '')
export const SITE_NAME = 'LiveSports'
export const SITE_TAGLINE = 'Live scores, fixtures, highlights & TV'
export const SITE_DESCRIPTION =
  'Follow live football, cricket, NBA, NHL, NFL and UFC — live scores, today’s fixtures, results and match highlights, updated every 30 seconds.'

// Public contact address. Empty = no Contact page or link.
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL || ''

// Google AdSense publisher id, e.g. "ca-pub-1234567890123456" (empty = placeholder ads)
export const ADSENSE_CLIENT = process.env.NEXT_PUBLIC_ADSENSE_CLIENT || 'ca-pub-7364114632827395'
// Optional AdSense ad-unit slot ids
export const ADSENSE_SLOT_BANNER = process.env.NEXT_PUBLIC_ADSENSE_SLOT_BANNER || ''
// Google Search Console HTML-tag verification code (the content="..." value)
export const GOOGLE_VERIFICATION = process.env.GOOGLE_SITE_VERIFICATION || ''

// AdMob (Android app only). Defaults are Google's official TEST ad units — replace with the
// LiveSports app's real units from AdMob before publishing (NEXT_PUBLIC_ADMOB_* env vars).
const TEST_BANNER = 'ca-app-pub-3940256099942544/9214589741'
const TEST_INTERSTITIAL = 'ca-app-pub-3940256099942544/1033173712'
export const ADMOB_BANNER = process.env.NEXT_PUBLIC_ADMOB_BANNER || TEST_BANNER
export const ADMOB_INTERSTITIAL = process.env.NEXT_PUBLIC_ADMOB_INTERSTITIAL || TEST_INTERSTITIAL
export const ADMOB_TESTING = ADMOB_BANNER === TEST_BANNER
