# Live TV channel sources — verified list

Last verified: **16 Dec 2026**. Each URL was opened during verification: by script (HTTP status), and in a real browser for sites that block scripts.

## Result in one line
None of the 8 requested channels offers a public stream, an embed player, an HLS (.m3u8) or DASH (.mpd) endpoint, or a partner API that a third-party site may use. All are subscription pay-TV. They appear in **TV Mode → Premium** with official "Watch officially" links, and LiveSports never plays them.

## Verified source list

| Channel | Official provider | Official watch URL | Embedding allowed | Login / subscription | Countries | Playback in LiveSports | Verified |
|---|---|---|---|---|---|---|---|
| Willow TV | Willow by Cricbuzz | https://www.willow.tv/ | No: no public embed or API | Subscription | USA, Canada | Not possible (no licence) | 200 OK (redirects to /tvchannel) |
| Star Sports 1 | JioStar (JioHotstar) | https://www.hotstar.com/in/sports | No | Subscription | India; elsewhere via local cable/DTH | Not possible (no licence) | 200 OK |
| Star Sports 2 | JioStar (JioHotstar) | https://www.hotstar.com/in/sports | No | Subscription | India; elsewhere via local cable/DTH | Not possible (no licence) | 200 OK |
| Star Sports Select | JioStar (JioHotstar) | https://www.hotstar.com/in/sports | No | Subscription | India; elsewhere via local cable/DTH | Not possible (no licence) | 200 OK |
| TNT Sports 1–4 | TNT Sports (Warner Bros. Discovery) | https://www.hbomax.com/gb/en · help: https://help.hbomax.com/gb/Answer/Detail/000002560 | No | Subscription (HBO Max + TNT Sports, or via BT, EE, Sky, Virgin Media) | UK, Ireland | Not possible (no licence) | 200 OK; tntsports.co.uk returns 403 to scripts but loads in a browser |

Note: `jiohotstar.com` redirected to a Disney+ apps page from this test location, so the list uses `hotstar.com/in/sports`, which loads.

### By country (requested markets)
- **Malaysia:** none of the 8 channels has an official consumer service. Local sports rights sit with other broadcasters (for example Astro).
- **Bangladesh:** Star Sports channels come through local cable/DTH operators. There is no official stream for Willow or TNT.
- **India:** Star Sports 1, 2 and Select are on JioHotstar (subscription).
- **UK:** TNT Sports 1–4 via HBO Max or the BT, EE, Sky and Virgin Media packages.
- **USA:** Willow via willow.tv; it is also sold through Sling, DIRECTV Stream and Prime Video channels.

## Channels that cannot legally be embedded
All 8: Willow TV, Star Sports 1, Star Sports 2, Star Sports Select, and TNT Sports 1, 2, 3 and 4.

## What permission each one needs
To show any of them inside LiveSports you need a **written distribution (retransmission) licence** from the rights holder. It must cover your territories, internet/OTT delivery and the specific events, because some events are sub-licensed separately. The rights holder then provides a licensed stream, usually DRM-protected, plus its player rules.

| Rights holder | Where to ask |
|---|---|
| Willow by Cricbuzz | https://www.willow.tv/ (contact form). Email listed on the site: cs@willow.tv (customer service; ask to be routed to distribution or partnerships). |
| JioStar (Star Sports) | Distribution page: https://www.jiostar.com/distribution/ · email listed: hello@jiostar.com |
| TNT Sports / Warner Bros. Discovery | https://www.tntsports.co.uk/. No public distribution contact was found; use the corporate press and partnerships routes. |

Licences for premium sports channels are commercial deals, usually per subscriber or a large minimum guarantee. They are not offered to small sites for free.

## How to add more channels later

**Free channel the broadcaster streams publicly** (FAST or free-to-air), in `lib/data.js` → `CHANNELS`:
```js
{
  id: 'mychannel', name: 'My Channel', icon: '📺', cat: 'sports', group: 'football', // group: football | cricket | fight | news
  servers: [
    { label: 'HD', url: p('https://official-host.example/live/playlist.m3u8') },
  ],
},
```
Add a source only if it is the broadcaster's own public stream, or a stream you hold a licence for. The `/api/probe` checker marks it ON or OFF automatically, and the player picks the best working server.

**Subscription channel with no public stream**, in `lib/data.js` → `LICENSED_CHANNELS`:
```js
{ id: 'newchan', name: 'New Channel', short: 'NEW', brand: '#123456', group: 'cricket',
  provider: 'Owner name', regions: ['UK'],
  watch: [{ label: 'Official app (subscription)', region: 'UK', url: 'https://official.example/' }],
  licensing: { label: 'Owner — distribution', url: 'https://official.example/partners', email: 'partners@official.example' } },
```
It appears under **Premium** with the "Watch officially" panel.

**Once you hold a licence** for a channel, move it from `LICENSED_CHANNELS` to `CHANNELS` and add the licensed stream URL under `servers`. If it uses DRM (Widevine or FairPlay), the player needs a DRM-capable library such as Shaka Player with the licence server URL the rights holder gives you.

---

# Match page: "Watch Live"

When a live or upcoming match has no free stream, its page shows a Sportzfy-style **Watch Live** stage above the live score. The stage has the match title, a LIVE badge and a big play button. Tapping it lists the **official broadcasters for the viewer's country**: the country comes from Vercel's `x-vercel-ip-country` header and can be changed in a dropdown, which is remembered. Each broadcaster opens its own platform ("Watch ↗"). Live footage from those services can't play inside LiveSports, because none of them allow embedding.

When a match **does** have free channels, the video player plays the best working one, as before, and a compact official-broadcaster block appears under it.

## Match → broadcaster mapping (`lib/broadcasters.js`)
| Match | Country → official service | Confidence |
|---|---|---|
| Cricket, India home series ("… tour of India") | India: JioHotstar / Star Sports · USA, Canada: Willow · UK, Ireland: TNT Sports · Australia: Kayo (Fox Cricket) | Rights confirmed for the Dec 2026 India v Sri Lanka ODIs (Wisden, TechRadar, Outlook India) |
| Cricket, Bangladesh team | Bangladesh: T Sports, Toffee | Usual rights holder; check the listing |
| Cricket, anything else | That country's usual cricket rights holder (Malaysia: Astro, per the ICC broadcaster guide) | Usual rights holder; check the listing |
| Football, Premier League | UK: Sky Sports, TNT Sports · USA: Peacock · Bangladesh: T Sports/Toffee · Malaysia: Astro | Usual rights holder |
| Football, Champions League | UK, Ireland: TNT Sports · USA: Paramount+ | Usual rights holder |
| Football, other leagues | No guess; links to Live Soccer TV's per-match broadcaster listings | — |

Add a competition: add a rule to `RULES` (a `test` function plus a country → provider ids map). Add a service: add it to `PROVIDERS`.

## Playback status (tested 16 Dec 2026 with /api/probe)
**Plays inside LiveSports** (free, publicly offered streams):
| Channel | Status | Max resolution |
|---|---|---|
| beIN SPORTS XTRA | Working | 1080p |
| beIN SPORTS XTRA Español | Working | 1080p |
| L'Équipe | Working | 1080p |
| Cricket Gold | Working | 1080p |
| Garage TV | Working | unknown |
| DW News | Working | 1080p |
| CazéTV, Real Madrid TV, DAZN Combat, Red Bull TV, Al Jazeera, France 24 | Offline at test time (the auto-checker hides them until they respond again) | — |

These are general channels. They show live match footage only when they hold that match's rights, which is uncommon for big fixtures.

**Requires the official provider** (opens in its own app or site; cannot be embedded): JioHotstar/Star Sports, Willow TV, TNT Sports, Sky Sports, Kayo, T Sports, Toffee, Astro/sooka, Peacock, Paramount+.

To get actual live match footage of these fixtures inside LiveSports, you need a distribution licence (see "What permission each one needs" above). The licensed stream URL then goes into `CHANNELS` with a `servers` entry, and `channelsForMatch()` in `lib/data.js` maps it to the matches it covers.
