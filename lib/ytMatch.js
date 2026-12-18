// Pure checks: is this YouTube video a live, embeddable, public broadcast of this match?
// No network here, so the rules can be tested on their own (scripts/test-yt-match.mjs).

// "Live" videos on official channels that are not the match picture itself
const NOT_MATCH = /\b(watch\s?-?along|reaction|highlights?|replay|rewind|classic|throwback|full match|press conference|presser|podcast|radio|audio|commentary only|preview|pre[- ]?match|post[- ]?match|build[- ]?up|training|draw|auction|fan ?zone|score ?card|live score|analysis|talk show|studio|esports?|e-?football|fc ?2\d|simulation|gameplay)\b/i
const FILLER = /\b(fc|cf|afc|sc|ac|as|ss|ssc|cricket|club|women|men|w|u-?19|under-?19s?)\b/g

export const norm = (s) =>
  String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim()

const hasWords = (hay, words) => !!words && ` ${hay} `.includes(` ${words} `)

function mentions(title, team) {
  const full = norm(team.name)
  const core = full.replace(FILLER, ' ').replace(/\s+/g, ' ').trim()
  if (hasWords(title, full) || (core.length >= 3 && hasWords(title, core))) return 'name'
  const short = norm(team.short)
  return short.length >= 2 && hasWords(title, short) ? 'short' : ''
}

// Women's, U19 and A-team games share names with the senior men's game
const variants = (s) => ({
  women: /\b(women|womens|wbbl|wpl|w)\b/.test(s),
  u19: /\b(u ?19|under 19s?)\b/.test(s),
  a: /\b(?:india|pakistan|australia|england|lanka|bangladesh|africa|zealand|indies|afghanistan|ireland|zimbabwe) a\b/.test(s),
})

export function titleMatches(rawTitle, match) {
  if (!match.team1 || !match.team2 || NOT_MATCH.test(rawTitle)) return false
  const title = norm(rawTitle)
  const a = mentions(title, match.team1), b = mentions(title, match.team2)
  if (!a || !b) return false
  // Abbreviations are short, so they only count in an "AAA vs BBB" title
  if ((a === 'short' || b === 'short') && !/\b(vs?|versus)\b/.test(title)) return false
  const x = variants(title), y = variants(norm(`${match.team1.name} ${match.team2.name} ${match.league}`))
  return x.women === y.women && x.u19 === y.u19 && x.a === y.a
}

// Live, public, embeddable, not age-gated. `v` is a videos.list item.
export function isPlayableLive(v) {
  const d = v?.liveStreamingDetails
  return v?.snippet?.liveBroadcastContent === 'live' && !!d?.actualStartTime && !d.actualEndTime &&
    v.status?.privacyStatus === 'public' && v.status?.embeddable === true &&
    v.contentDetails?.contentRating?.ytRating !== 'ytAgeRestricted'
}

// The rights holder's own country rules. Unknown country: YouTube's player enforces them itself.
export function allowedIn(region, country) {
  if (!region || !country) return true
  if (region.allowed) return region.allowed.includes(country)
  return !region.blocked?.includes(country)
}

// A stream that began long before the match is a 24/7 loop or an older game
const EARLY = 4 * 3600 * 1000
export function isForMatch(v, match) {
  return isPlayableLive(v) && titleMatches(v.snippet.title, match) &&
    Date.parse(v.liveStreamingDetails.actualStartTime) >= Date.parse(match.start) - EARLY
}
