// Match → official broadcaster mapping, by viewer country.
// These are the services that hold the rights to show live footage. None of them offers a
// public stream or embed for other websites, so LiveSports links out ("Watch on official
// platform") and never plays their video. Free channels that LiveSports CAN play live in
// lib/data.js (CHANNELS) and are picked by channelsForMatch().
// URLs verified 16 Dec 2026 — see docs/LIVE_TV_SOURCES.md.

export const PROVIDERS = {
  jiohotstar: { name: 'JioHotstar', note: 'Star Sports', short: 'JIO', brand: '#1f2b8f', url: 'https://www.hotstar.com/in/sports', paid: true },
  willow: { name: 'Willow TV', note: 'Willow by Cricbuzz', short: 'WILLOW', brand: '#00a650', url: 'https://www.willow.tv/', paid: true },
  tnt: { name: 'TNT Sports', note: 'on HBO Max', short: 'TNT', brand: '#e4002b', url: 'https://www.hbomax.com/gb/en', paid: true },
  sky: { name: 'Sky Sports', note: 'Sky / NOW', short: 'SKY', brand: '#0b2a8a', url: 'https://www.skysports.com/watch', paid: true },
  kayo: { name: 'Kayo Sports', note: 'Fox Cricket', short: 'KAYO', brand: '#0b0b0b', url: 'https://kayosports.com.au/', paid: true },
  tsports: { name: 'T Sports', note: 'TV & app', short: 'T', brand: '#c8102e', url: 'https://www.tsports.com/', paid: false },
  toffee: { name: 'Toffee', note: 'Banglalink', short: 'TOFFEE', brand: '#e4007c', url: 'https://toffeelive.com/en', paid: false },
  astro: { name: 'Astro', note: 'Astro Cricket / sooka', short: 'ASTRO', brand: '#e6007e', url: 'https://sooka.my/', paid: true },
  peacock: { name: 'Peacock', note: 'NBC Sports', short: 'PEA', brand: '#000000', url: 'https://www.peacocktv.com/', paid: true },
  paramount: { name: 'Paramount+', note: 'CBS Sports', short: 'P+', brand: '#0064ff', url: 'https://www.paramountplus.com/', paid: true },
}

// Guides that list every official broadcaster for a match
const GUIDES = {
  cricket: { name: 'ICC broadcaster guide', url: 'https://www.icc-cricket.com/about/broadcast/icc-tv/icc-cricket-360-country-guide' },
  football: { name: 'Live Soccer TV listings', url: 'https://www.livesoccertv.com/' },
}

export const COUNTRIES = {
  BD: 'Bangladesh', IN: 'India', MY: 'Malaysia', GB: 'United Kingdom', IE: 'Ireland', US: 'United States',
  CA: 'Canada', AU: 'Australia', LK: 'Sri Lanka', PK: 'Pakistan', AE: 'UAE', SG: 'Singapore',
}

// Rules are checked top to bottom; the first rule that matches the match wins.
// `sure: true` = rights confirmed for this competition; otherwise it's the country's usual
// rights holder for the sport and the viewer is asked to check the listing.
const RULES = [
  {
    // BCCI home internationals (e.g. "Sri Lanka tour of India")
    test: (m) => m.sport === 'cricket' && /tour of india|in india\b/i.test(m.league || ''),
    sure: true,
    by: { IN: ['jiohotstar'], US: ['willow'], CA: ['willow'], GB: ['tnt'], IE: ['tnt'], AU: ['kayo'] },
  },
  {
    // Bangladesh national team
    test: (m) => m.sport === 'cricket' && [m.team1?.name, m.team2?.name].some((n) => /^bangladesh\b/i.test(n || '')),
    sure: false,
    by: { BD: ['tsports', 'toffee'] },
  },
  {
    test: (m) => m.sport === 'football' && /premier league/i.test(m.league || '') && !/saudi|indian|bangladesh/i.test(m.league || ''),
    sure: false,
    by: { GB: ['sky', 'tnt'], US: ['peacock'], BD: ['tsports', 'toffee'], MY: ['astro'] },
  },
  {
    test: (m) => m.sport === 'football' && /champions league/i.test(m.league || ''),
    sure: false,
    by: { GB: ['tnt'], IE: ['tnt'], US: ['paramount'] },
  },
]

// The usual rights holder for a sport in each country, used when no rule matches
const USUAL = {
  cricket: { IN: ['jiohotstar'], US: ['willow'], CA: ['willow'], GB: ['sky', 'tnt'], AU: ['kayo'], BD: ['tsports', 'toffee'], MY: ['astro'] },
}

const expand = (ids = []) => ids.map((id) => ({ id, ...PROVIDERS[id] })).filter((p) => p.name)

/**
 * Official places to watch `match` for a viewer in `country` (ISO-2).
 * Returns { local: providers for the viewer's country, other: [{country, providers}], sure, guide }
 */
export function officialSources(match, country) {
  const rule = RULES.find((r) => r.test(match))
  const by = rule?.by || USUAL[match.sport] || {}
  const sure = !!rule?.sure
  const other = Object.entries(by)
    .filter(([c]) => c !== country)
    .map(([c, ids]) => ({ country: c, name: COUNTRIES[c] || c, providers: expand(ids) }))
  return { local: expand(by[country]), other, sure, guide: GUIDES[match.sport] || null }
}
