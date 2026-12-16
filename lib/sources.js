// Broadcast sources: the channels the match-page player can offer (SP, TNT SPORTS FHD, WILLOW…).
// Managed in /admin and stored by lib/sourceStore.js. Shared by server and browser.
//
// A source only plays when an admin has added a playback URL the rights holder authorised
// for this site. Until then it shows as an "official platform" link or stays disabled.

export const SOURCE_TYPES = {
  hls: 'HLS (.m3u8)',
  dash: 'DASH (.mpd)',
  official: 'Official platform link (no playback)',
}

export const QUALITIES = ['SD', 'HD', 'FHD', '4K']

export const EMPTY_SOURCE = {
  id: '',
  channel: '',
  logo: '', // image URL, or empty to show the channel's initials
  color: '#1d3b9e',
  type: 'hls',
  url: '', // HLS/DASH playback URL, or the official platform URL for type "official"
  drm: { system: '', licenseUrl: '' }, // system: '' | 'widevine' | 'playready' | 'fairplay'
  countries: [], // ISO-2 codes; empty = everywhere
  quality: 'HD',
  enabled: false,
  test: false, // test streams are never shown as real broadcasts
  match: { sports: [], competitions: [], teams: [], matchIds: [] }, // all empty = every match
  priority: 100, // lower = preferred
  authorization: '', // who authorised this source (licence / contract reference)
}

// Starting set. Real broadcast channels have NO playback URL: none has been licensed yet.
export const SEED = {
  settings: { showTestSources: false },
  sources: [
    { ...EMPTY_SOURCE, id: 'sp', channel: 'SP', color: '#0b3d91', type: 'hls', match: { ...EMPTY_SOURCE.match, sports: ['cricket'] }, priority: 10,
      authorization: 'PENDING — add the licensed playback URL once the rights holder authorises this site' },
    { ...EMPTY_SOURCE, id: 'sp-alt', channel: 'SP - ALT', color: '#0b3d91', type: 'hls', match: { ...EMPTY_SOURCE.match, sports: ['cricket'] }, priority: 11,
      authorization: 'PENDING — backup feed from the same licence' },
    { ...EMPTY_SOURCE, id: 'tnt', channel: 'TNT SPORTS FHD', color: '#e4002b', type: 'official', url: 'https://www.hbomax.com/gb/en', quality: 'FHD', enabled: true,
      countries: ['GB', 'IE'], match: { ...EMPTY_SOURCE.match, competitions: ['tour of India', 'Champions League', 'Premier League'] }, priority: 20,
      authorization: 'Official platform link only (TNT Sports on HBO Max). Embedding needs a WBD distribution licence.' },
    { ...EMPTY_SOURCE, id: 'tapmad', channel: 'TAPMAD FHD', color: '#ff6a00', type: 'official', url: 'https://www.tapmad.com', quality: 'FHD', enabled: true,
      countries: ['PK'], match: { ...EMPTY_SOURCE.match, sports: ['cricket'] }, priority: 30,
      authorization: 'Official platform link only (Tapmad, Pakistan). Carries a match only if Tapmad holds its rights.' },
    { ...EMPTY_SOURCE, id: 'willow', channel: 'WILLOW', color: '#00a650', type: 'official', url: 'https://www.willow.tv/', quality: 'FHD', enabled: true,
      countries: ['US', 'CA'], match: { ...EMPTY_SOURCE.match, sports: ['cricket'] }, priority: 20,
      authorization: 'Official platform link only. Embedding needs a Willow by Cricbuzz distribution licence.' },
    { ...EMPTY_SOURCE, id: 'star', channel: 'STAR SPORTS', color: '#1f2b8f', type: 'official', url: 'https://www.hotstar.com/in/sports', quality: 'FHD', enabled: true,
      countries: ['IN'], match: { ...EMPTY_SOURCE.match, sports: ['cricket'] }, priority: 20,
      authorization: 'Official platform link only (JioHotstar). Embedding needs a JioStar distribution licence.' },

    // ── Clearly marked TEST sources: public test streams for checking the player. Not broadcasts. ──
    { ...EMPTY_SOURCE, id: 'test-hls', channel: 'TEST · HLS', color: '#525252', type: 'hls', url: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
      quality: 'FHD', enabled: true, test: true, priority: 900, authorization: 'Mux public test stream (not a sports broadcast)' },
    { ...EMPTY_SOURCE, id: 'test-dash', channel: 'TEST · DASH', color: '#525252', type: 'dash', url: 'https://dash.akamaized.net/akamai/bbb_30fps/bbb_30fps.mpd',
      quality: 'FHD', enabled: true, test: true, priority: 901, authorization: 'Akamai public DASH test stream (not a sports broadcast)' },
    { ...EMPTY_SOURCE, id: 'test-drm', channel: 'TEST · DRM', color: '#525252', type: 'dash', url: 'https://storage.googleapis.com/shaka-demo-assets/angel-one-widevine/dash.mpd',
      drm: { system: 'widevine', licenseUrl: 'https://cwip-shaka-proxy.appspot.com/no_auth' },
      quality: 'HD', enabled: true, test: true, priority: 902, authorization: 'Shaka Player Widevine demo (not a sports broadcast)' },
  ],
}

const lc = (s) => String(s || '').toLowerCase()
const any = (list, fn) => !list?.length || list.some(fn)

/** Does `src` apply to `match`? Empty rule lists mean "any". */
export function sourceMatches(src, match) {
  const r = src.match || {}
  const teams = [match.team1?.name, match.team2?.name, match.title].map(lc)
  return (
    any(r.matchIds, (id) => lc(id) === lc(match.id)) &&
    any(r.sports, (s) => lc(s) === lc(match.sport)) &&
    any(r.competitions, (c) => lc(match.league).includes(lc(c))) &&
    any(r.teams, (t) => teams.some((n) => n.includes(lc(t))))
  )
}

export const isPlayable = (s) => (s.type === 'hls' || s.type === 'dash') && !!s.url

/**
 * Sources to offer for a match: enabled, applicable to the match and the viewer's country,
 * playable sources first, then by priority. Test sources only when `withTest`.
 */
export function sourcesForMatch(all, match, country, { withTest = false } = {}) {
  return all
    .filter((s) => s.enabled && (withTest || !s.test))
    .filter((s) => s.type === 'official' ? !!s.url : isPlayable(s))
    .filter((s) => !s.countries?.length || !country || s.countries.includes(country))
    .filter((s) => sourceMatches(s, match))
    .sort((a, b) => (isPlayable(b) - isPlayable(a)) || (a.priority - b.priority))
}

/** Clean up a source coming from the admin form. */
export function normalizeSource(s) {
  const list = (v) => (Array.isArray(v) ? v : String(v || '').split(',')).map((x) => String(x).trim()).filter(Boolean)
  const m = s.match || {}
  return {
    ...EMPTY_SOURCE,
    ...s,
    id: String(s.id || s.channel || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40),
    channel: String(s.channel || '').trim().slice(0, 40),
    type: SOURCE_TYPES[s.type] ? s.type : 'hls',
    url: String(s.url || '').trim(),
    drm: { system: ['widevine', 'playready', 'fairplay'].includes(s.drm?.system) ? s.drm.system : '', licenseUrl: String(s.drm?.licenseUrl || '').trim() },
    countries: list(s.countries).map((c) => c.toUpperCase()).filter((c) => /^[A-Z]{2}$/.test(c)),
    quality: QUALITIES.includes(s.quality) ? s.quality : 'HD',
    enabled: !!s.enabled,
    test: !!s.test,
    priority: Number.isFinite(+s.priority) ? +s.priority : 100,
    match: { sports: list(m.sports), competitions: list(m.competitions), teams: list(m.teams), matchIds: list(m.matchIds) },
    authorization: String(s.authorization || '').slice(0, 300),
  }
}

/** Fields the public player needs; admin notes stay private. */
export const publicSource = ({ authorization, ...s }) => s
