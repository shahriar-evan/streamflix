# Live broadcast system

The match page has a Sportzfy-style player with channel buttons (SP, SP - ALT, TNT SPORTS FHD, TAPMAD FHD, WILLOW, STAR SPORTS…). Each button is a **broadcast source** managed in `/admin`.

## What is built and working

| Part | Where | Status |
|---|---|---|
| Player: back, title, play/pause, ±10 s, refresh, fullscreen (iPhone too), picture-in-picture, volume + mute (remembered), quality menu (Auto / 1080p / 720p…), LIVE badge with "go to live", seek bar, loading and error screens, auto-hiding controls, mobile layout | `components/BroadcastPlayer.js` | Working |
| HLS (.m3u8) and DASH (.mpd) playback | Shaka Player 4 | Tested: HLS and DASH 1080p |
| DRM: Widevine, PlayReady, FairPlay (licence server URL per source) | Shaka Player | Tested: Widevine plays in Chrome. Browsers without a DRM module show a clear error. |
| Channel selector: playable sources switch the player; "official" sources open the rights holder's site | `BroadcastPlayer` | Working |
| Automatic selection: match + viewer country → enabled sources, playable first, then by priority; first one auto-plays | `lib/sources.js` → `sourcesForMatch()` | Working |
| Fallback: no source for the match → official-broadcaster list (country based) | `components/MatchBroadcast.js` | Working |
| Admin panel: add / edit / delete / enable / test-play sources, show-test-sources switch | `/admin` | Working |
| Storage | Vercel Blob in production, `data/sources.local.json` locally | See setup |
| Live score, ball-by-ball, scorecard, free channels | unchanged | Working |

## Current sources (nothing licensed yet)

| Channel | Type now | Plays on LiveSports? | Why |
|---|---|---|---|
| SP, SP - ALT | HLS, **disabled, no URL** | No | Placeholders. Enable after you get a licensed feed. |
| TNT SPORTS FHD | Official link (GB, IE) | No, opens HBO Max | Needs a Warner Bros. Discovery licence |
| WILLOW | Official link (US, CA) | No, opens willow.tv | Needs a Willow by Cricbuzz licence |
| STAR SPORTS | Official link (IN) | No, opens JioHotstar | Needs a JioStar licence |
| TAPMAD FHD | Official link (PK) | No, opens tapmad.com | Needs a Tapmad licence |
| TEST · HLS / DASH / DRM | Public test streams (Mux, Akamai, Shaka demo) | Yes, **only** with `?test=1` or the admin switch, labelled "TEST SOURCE — not a live broadcast" | Player testing only |

## Activating a real broadcast

1. Get rights (see below). The provider gives you a playback URL (usually signed/tokenised), and for premium sport a DRM licence server URL.
2. `/admin` → Edit the source (or Add) → Source type HLS or DASH → paste the URL → DRM system + licence URL → countries you are licensed for → competitions/teams/match IDs it covers → authorisation reference → **Test playback** → Enabled → Save.
3. It appears on matching match pages within ~15 seconds.

Never add a URL just because it is publicly reachable. A reachable stream is not permission to redistribute it.

Signed URLs that expire need a small server step that asks the provider for a fresh URL per viewer (Genius Sports requires this: its API must only be called server-side). Add it as a route that returns the URL instead of storing a fixed one.

## Who can license live sport video

| Provider | What they offer | How to start | Price |
|---|---|---|---|
| **Genius Sports** – Video API / Genius Live Player | Low-latency streams for booked fixtures. You receive an API key, user and password; the API returns stream parameters for your own player (server-side only). Sold in packages by territory; NFL content uses DRM. Main customers are sportsbooks. | Contact Genius Sports (geniussports.com/contact-us) for an account manager. You must give territories, a booking contact and a technical contact. | Quote only |
| **Sportradar** – Audiovisual / OTT (Live Channel Online, AV Video Player, LCR Flex API) | Live streams and OTT platforms for rights holders and operators; partners include the ICC and several cricket boards. | Contact form on sportradar.com (Media Tech → Audiovisual / OTT). Docs at docs.sportradar.com (login). | Quote only |
| **Rights holders directly** | JioStar (Star Sports, JioHotstar) – jiostar.com/distribution; Willow – cs@willow.tv; Warner Bros. Discovery (TNT Sports); T Sports / Toffee (Bangladesh); Tapmad (Pakistan) | Ask for digital sublicensing / syndication for your territory | Negotiated |
| **League / federation OTT** | Some boards license streams of smaller series directly (e.g. via Sportradar or their own platform) | The board's media-rights team | Negotiated |

Expect them to ask for: a registered company, target territories, audience size, DRM-capable player (done), geo-blocking (country filter done; providers may require stricter enforcement), and often a minimum guarantee. Ad-funded sites with low traffic are usually offered only minor competitions.

## Setup in production (Vercel)

- `ADMIN_PASSWORD` — at least 8 characters. Without it `/admin` stays locked.
- A **Vercel Blob** store connected to the project (adds `BLOB_READ_WRITE_TOKEN`). Without it the admin is read-only and the built-in defaults are used.
- Local dev: put `ADMIN_PASSWORD` in `.env.local` (git-ignored); changes save to `data/sources.local.json` (git-ignored).

## Test it

- Any live match page: `…/match/<slug>?test=1` shows the three TEST sources.
- `/admin` → Test on a row plays that source in a preview.

## Official YouTube live broadcasts (automatic)

For every live match, `/api/official-live` looks for a live video on the channels in
`lib/officialChannels.js`, and checks that it is live, public, embeddable and about this match
(`lib/ytMatch.js`). The match page plays it and moves to the next one when it ends.

Setup: create a Google Cloud project, enable **YouTube Data API v3**, create an API key restricted
to that API, and set it as `YOUTUBE_API_KEY` (Vercel → Production, then redeploy).
Without the key the lookup is off and the page shows the official broadcaster links.

Check the matching rules with `node scripts/test-yt-match.mjs`.
