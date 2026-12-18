// node scripts/test-yt-match.mjs
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const src = readFileSync(new URL('../lib/ytMatch.js', import.meta.url), 'utf8')
const { titleMatches, isForMatch, allowedIn } = await import('data:text/javascript,' + encodeURIComponent(src))

const M = (a, as, b, bs, league = 'ODI') => ({ team1: { name: a, short: as }, team2: { name: b, short: bs }, league, start: '2026-12-19T10:00:00Z' })
const ind = M('India', 'IND', 'Sri Lanka', 'SL')
const yes = (t, m = ind) => assert.equal(titleMatches(t, m), true, t)
const no = (t, m = ind) => assert.equal(titleMatches(t, m), false, t)

yes('🔴 LIVE: India vs Sri Lanka, 2nd ODI')
yes('IND vs SL LIVE | 2nd ODI')
yes('LIVE | Atlético Madrid v Real Madrid', M('Atletico Madrid', 'ATM', 'Real Madrid', 'RMA'))
yes('Live: Arsenal FC vs Chelsea', M('Arsenal', 'ARS', 'Chelsea FC', 'CHE'))
yes('LIVE India Women vs Sri Lanka Women', M('India Women', 'IND-W', 'Sri Lanka Women', 'SL-W', 'Womens ODI'))
no('LIVE: India vs Australia, 2nd ODI')
no('India vs Sri Lanka LIVE Watchalong')
no('India vs Sri Lanka highlights LIVE')
no('LIVE India Women vs Sri Lanka Women')
no('LIVE India U19 vs Sri Lanka U19')
no('LIVE India A vs Sri Lanka A')
no('India tour of Sri Lanka press conference LIVE')
no('IND SL news')

const V = (o = {}) => ({
  snippet: { title: 'LIVE: India vs Sri Lanka', liveBroadcastContent: 'live', ...o.snippet },
  status: { privacyStatus: 'public', embeddable: true, ...o.status },
  contentDetails: { ...o.contentDetails },
  liveStreamingDetails: { actualStartTime: '2026-12-19T09:30:00Z', ...o.live },
})
assert.equal(isForMatch(V(), ind), true)
assert.equal(isForMatch(V({ snippet: { liveBroadcastContent: 'none' } }), ind), false)
assert.equal(isForMatch(V({ status: { embeddable: false } }), ind), false)
assert.equal(isForMatch(V({ status: { privacyStatus: 'unlisted' } }), ind), false)
assert.equal(isForMatch(V({ live: { actualEndTime: '2026-12-19T12:00:00Z' } }), ind), false)
assert.equal(isForMatch(V({ live: { actualStartTime: '2026-12-17T09:30:00Z' } }), ind), false)
assert.equal(isForMatch(V({ contentDetails: { contentRating: { ytRating: 'ytAgeRestricted' } } }), ind), false)

assert.equal(allowedIn({ allowed: ['IN'] }, 'BD'), false)
assert.equal(allowedIn({ blocked: ['BD'] }, 'BD'), false)
assert.equal(allowedIn({ blocked: ['IN'] }, 'BD'), true)
assert.equal(allowedIn(undefined, 'BD'), true)
console.log('yt-match: all checks passed')
