'use client'
// Sportzfy-style live broadcast player for the match page.
// Plays authorised HLS/DASH sources (incl. Widevine/PlayReady/FairPlay DRM) with Shaka Player.
// "Official" sources are links: they open the rights holder's own platform.
import { useCallback, useEffect, useRef, useState } from 'react'
import { isPlayable } from '../lib/sources'

const DRM_KEYS = { widevine: 'com.widevine.alpha', playready: 'com.microsoft.playready', fairplay: 'com.apple.fps' }
const HIDE_AFTER = 3500

function Ico({ d, size = 22, fill = 'none' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {d}
    </svg>
  )
}
const I = {
  back: <path d="M15 18l-6-6 6-6" />,
  refresh: <><path d="M21 12a9 9 0 1 1-2.64-6.36" /><path d="M21 3v6h-6" /></>,
  pip: <><rect x="3" y="5" width="18" height="14" rx="2" /><rect x="12" y="12" width="7" height="5" rx="1" fill="currentColor" /></>,
  full: <path d="M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M8 21H5a2 2 0 0 1-2-2v-3M16 21h3a2 2 0 0 0 2-2v-3" />,
  exitFull: <path d="M8 3v3a2 2 0 0 1-2 2H3M16 3v3a2 2 0 0 0 2 2h3M8 21v-3a2 2 0 0 0-2-2H3M16 21v-3a2 2 0 0 1 2-2h3" />,
  gear: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></>,
  play: <path d="M7 4l13 8-13 8z" fill="currentColor" />,
  pause: <><rect x="6" y="4" width="4" height="16" rx="1" fill="currentColor" /><rect x="14" y="4" width="4" height="16" rx="1" fill="currentColor" /></>,
  rew: <><path d="M3 12a9 9 0 1 0 3-6.7" /><path d="M3 4v5h5" /></>,
  fwd: <><path d="M21 12a9 9 0 1 1-3-6.7" /><path d="M21 4v5h-5" /></>,
  ext: <><path d="M14 4h6v6" /><path d="M20 4l-9 9" /><path d="M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5" /></>,
}

function Speaker({ level }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" />
      {level === 0 && <><line x1="16.5" y1="9.5" x2="21.5" y2="14.5" /><line x1="21.5" y1="9.5" x2="16.5" y2="14.5" /></>}
      {level >= 1 && <path d="M16 9.5a3.5 3.5 0 0 1 0 5" />}
      {level >= 2 && <path d="M18.5 6.5a7.5 7.5 0 0 1 0 11" />}
    </svg>
  )
}

const fmt = (s) => {
  if (!Number.isFinite(s) || s < 0) s = 0
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = Math.floor(s % 60)
  return (h ? `${h}:${String(m).padStart(2, '0')}` : m) + ':' + String(x).padStart(2, '0')
}

function errorText(e) {
  const code = e?.code
  if (code >= 6000 && code < 7000) return 'This stream is DRM-protected and this browser couldn’t get a playback licence.'
  if (code >= 1000 && code < 2000) return 'The stream server didn’t respond. It may be offline or blocked in your region.'
  if (code >= 4000 && code < 5000) return 'The stream manifest couldn’t be read.'
  if (code === 'unsupported') return 'This browser can’t play this stream type.'
  return 'This stream couldn’t be played right now.'
}

export default function BroadcastPlayer({ title, sources, onBack }) {
  const wrap = useRef(null)
  const video = useRef(null)
  const shakaRef = useRef(null)
  const hideT = useRef(null)
  const playable = sources.filter(isPlayable)
  const [current, setCurrent] = useState(playable[0] || null)
  const [state, setState] = useState(playable[0] ? 'loading' : 'idle') // idle | loading | playing | error
  const [err, setErr] = useState('')
  const [paused, setPaused] = useState(false)
  const [buffering, setBuffering] = useState(false)
  const [tracks, setTracks] = useState([]) // [{id, height, bandwidth}]
  const [quality, setQuality] = useState('auto')
  const [menu, setMenu] = useState(false)
  const [show, setShow] = useState(true)
  const [isFull, setIsFull] = useState(false)
  const [live, setLive] = useState({ isLive: false, behind: 0, pos: 0, dur: 0 })
  const [volume, setVolume] = useState(1)
  const [muted, setMuted] = useState(false)
  const [nonce, setNonce] = useState(0) // bump to reload the same source

  // Keep the selection valid when the list changes (e.g. country picked)
  useEffect(() => {
    if (current && playable.some((s) => s.id === current.id)) return
    setCurrent(playable[0] || null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sources])

  // Remembered volume
  useEffect(() => {
    try {
      const v = parseFloat(localStorage.getItem('lf_volume'))
      if (!isNaN(v)) setVolume(Math.min(1, Math.max(0, v)))
      setMuted(localStorage.getItem('lf_muted') === '1')
    } catch {}
  }, [])
  useEffect(() => {
    const v = video.current
    if (!v) return
    v.volume = volume
    v.muted = muted || volume === 0
    try { localStorage.setItem('lf_volume', String(volume)); localStorage.setItem('lf_muted', muted ? '1' : '0') } catch {}
  }, [volume, muted, current])

  // Load the selected source. Loads run one after another (token = latest wins), so a quick
  // channel switch or React's dev double-run never leaves two players on one <video>.
  const token = useRef(0)
  const queue = useRef(Promise.resolve())
  useEffect(() => {
    const my = ++token.current
    const stale = () => my !== token.current
    if (!current || !video.current) { setState('idle'); return }
    setState('loading'); setErr(''); setTracks([]); setQuality('auto'); setMenu(false)
    const src = current
    queue.current = queue.current.then(async () => {
      if (stale()) return
      const v = video.current
      try {
        if (shakaRef.current) { const old = shakaRef.current; shakaRef.current = null; await old.destroy() }
        if (stale()) return
        const mod = await import('shaka-player')
        const shaka = mod.default || mod
        shaka.polyfill.installAll()
        if (!shaka.Player.isBrowserSupported()) throw { code: 'unsupported' }
        const p = new shaka.Player()
        shakaRef.current = p
        await p.attach(v)
        const key = DRM_KEYS[src.drm?.system]
        p.configure({
          streaming: { lowLatencyMode: false, rebufferingGoal: 2, bufferingGoal: 20, retryParameters: { maxAttempts: 4, baseDelay: 600, timeout: 12000, stallTimeout: 8000 } },
          manifest: { retryParameters: { maxAttempts: 4, baseDelay: 600, timeout: 12000 } },
          abr: { enabled: true },
          ...(key && src.drm.licenseUrl ? { drm: { servers: { [key]: src.drm.licenseUrl } } } : {}),
        })
        p.addEventListener('error', (e) => { if (shakaRef.current === p) { setErr(errorText(e.detail)); setState('error') } })
        p.addEventListener('buffering', (e) => shakaRef.current === p && setBuffering(e.buffering))
        if (stale()) return
        // Load outside the queue: a slow stream must not block switching. Destroying this
        // player on the next switch aborts the load.
        p.load(src.url, null, src.type === 'dash' ? 'application/dash+xml' : 'application/x-mpegurl').then(() => {
          if (stale() || shakaRef.current !== p) return
          const byH = new Map()
          p.getVariantTracks().forEach((t) => { if (t.height && (!byH.has(t.height) || byH.get(t.height).bandwidth < t.bandwidth)) byH.set(t.height, t) })
          setTracks([...byH.values()].sort((a, b) => b.height - a.height))
          setState('playing')
          v.play().catch(() => setPaused(true))
        }, (e) => { if (!stale() && shakaRef.current === p) { setErr(errorText(e)); setState('error') } })
      } catch (e) {
        if (!stale()) { setErr(errorText(e)); setState('error') }
      }
    })
  }, [current, nonce])

  useEffect(() => () => { token.current++; shakaRef.current?.destroy(); shakaRef.current = null; clearTimeout(hideT.current) }, [])

  // Play state, live edge and position
  useEffect(() => {
    const v = video.current
    if (!v) return
    const onPlay = () => setPaused(false)
    const onPause = () => setPaused(true)
    const onTime = () => {
      const p = shakaRef.current
      if (p?.isLive?.()) {
        const r = p.seekRange()
        setLive({ isLive: true, behind: Math.max(0, r.end - v.currentTime), pos: v.currentTime - r.start, dur: r.end - r.start })
      } else setLive({ isLive: false, behind: 0, pos: v.currentTime, dur: v.duration || 0 })
    }
    v.addEventListener('play', onPlay); v.addEventListener('pause', onPause); v.addEventListener('timeupdate', onTime)
    return () => { v.removeEventListener('play', onPlay); v.removeEventListener('pause', onPause); v.removeEventListener('timeupdate', onTime) }
  }, [])

  // Fullscreen state
  useEffect(() => {
    const f = () => setIsFull(!!(document.fullscreenElement || document.webkitFullscreenElement))
    document.addEventListener('fullscreenchange', f); document.addEventListener('webkitfullscreenchange', f)
    return () => { document.removeEventListener('fullscreenchange', f); document.removeEventListener('webkitfullscreenchange', f) }
  }, [])

  // Auto-hide controls while playing
  const poke = useCallback(() => {
    setShow(true)
    clearTimeout(hideT.current)
    hideT.current = setTimeout(() => { if (!video.current?.paused) { setShow(false); setMenu(false) } }, HIDE_AFTER)
  }, [])
  useEffect(() => { if (paused || state !== 'playing') { setShow(true); clearTimeout(hideT.current) } else poke() }, [paused, state, poke])

  const togglePlay = () => { const v = video.current; if (!v) return; v.paused ? v.play().catch(() => {}) : v.pause() }
  const seek = (d) => {
    const v = video.current, p = shakaRef.current
    if (!v) return
    const r = p?.isLive?.() ? p.seekRange() : { start: 0, end: v.duration || 0 }
    v.currentTime = Math.min(r.end, Math.max(r.start, v.currentTime + d))
  }
  const goLive = () => { const p = shakaRef.current; if (p?.isLive?.()) video.current.currentTime = p.seekRange().end - 1 }
  const toggleFull = () => {
    const el = wrap.current
    if (document.fullscreenElement || document.webkitFullscreenElement) (document.exitFullscreen || document.webkitExitFullscreen)?.call(document)
    else if (el?.requestFullscreen) el.requestFullscreen().catch(() => {})
    else if (el?.webkitRequestFullscreen) el.webkitRequestFullscreen()
    else video.current?.webkitEnterFullscreen?.() // iPhone
  }
  const pip = async () => {
    const v = video.current
    try { document.pictureInPictureElement ? await document.exitPictureInPicture() : await v?.requestPictureInPicture?.() } catch {}
  }
  const pickQuality = (t) => {
    const p = shakaRef.current
    if (!p) return
    if (!t) { p.configure({ abr: { enabled: true } }); setQuality('auto') }
    else { p.configure({ abr: { enabled: false } }); p.selectVariantTrack(t, true); setQuality(t.height) }
    setMenu(false)
  }
  const next = () => {
    const i = playable.findIndex((s) => s.id === current?.id)
    if (playable.length > 1) setCurrent(playable[(i + 1) % playable.length])
  }

  const silent = muted || volume === 0
  const atLive = live.isLive && live.behind < 15

  return (
    <div ref={wrap} className={`bp ${show ? 'show' : ''} ${isFull ? 'full' : ''}`} onMouseMove={poke} onTouchStart={poke}
      onKeyDown={(e) => { if (e.key === ' ') { e.preventDefault(); togglePlay() } if (e.key === 'f') toggleFull() }} tabIndex={0}>
      <video ref={video} playsInline className="bp-video" onClick={() => (show ? togglePlay() : poke())} />

      {current?.test && state === 'playing' && <span className="bp-test">TEST SOURCE — not a live broadcast</span>}

      {state === 'idle' && (
        <div className="bp-msg">
          <b>No authorised stream for this match</b>
          <span>{sources.length ? 'Pick an official platform above to watch.' : 'No broadcast source is set up for this match yet.'}</span>
        </div>
      )}
      {state === 'loading' && <div className="bp-msg"><span className="bp-spin" /><span>Connecting to {current?.channel}…</span></div>}
      {state === 'playing' && buffering && <div className="bp-msg bare"><span className="bp-spin" /></div>}
      {state === 'error' && (
        <div className="bp-msg">
          <b>{current?.channel}: stream unavailable</b>
          <span>{err}</span>
          <div className="bp-msg-btns">
            <button onClick={() => setNonce((n) => n + 1)}>Retry</button>
            {playable.length > 1 && <button onClick={next}>Try next source</button>}
          </div>
        </div>
      )}

      {/* Top: back, title, sources, actions */}
      <div className="bp-top">
        <div className="bp-row">
          {onBack && <button className="bp-ic" onClick={onBack} aria-label="Back"><Ico d={I.back} /></button>}
          <span className="bp-title">{title}</span>
          <span className="bp-spacer" />
          <button className="bp-ic" onClick={() => setNonce((n) => n + 1)} aria-label="Refresh stream" title="Refresh" disabled={!current}><Ico d={I.refresh} /></button>
          <button className="bp-ic hide-sm" onClick={pip} aria-label="Picture in picture" title="Picture in picture" disabled={state !== 'playing'}><Ico d={I.pip} /></button>
          <button className="bp-ic" onClick={toggleFull} aria-label="Fullscreen" title="Fullscreen (F)"><Ico d={isFull ? I.exitFull : I.full} /></button>
          <div className="bp-menu-wrap">
            <button className="bp-ic" onClick={() => setMenu(!menu)} aria-label="Quality" title="Quality" disabled={!tracks.length}><Ico d={I.gear} /></button>
            {menu && (
              <div className="bp-menu">
                <span>Quality</span>
                <button className={quality === 'auto' ? 'on' : ''} onClick={() => pickQuality(null)}>Auto</button>
                {tracks.map((t) => (
                  <button key={t.id} className={quality === t.height ? 'on' : ''} onClick={() => pickQuality(t)}>
                    {t.height}p{t.height >= 1080 ? ' FHD' : t.height >= 720 ? ' HD' : ''}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
        {sources.length > 0 && (
          <div className="bp-chips">
            {sources.map((s) =>
              isPlayable(s) ? (
                <button key={s.id} className={`bp-chip ${current?.id === s.id ? 'on' : ''} ${s.test ? 'test' : ''}`} onClick={() => setCurrent(s)}>
                  {current?.id === s.id && <span className="bp-tick">✓</span>}{s.channel}
                </button>
              ) : (
                <a key={s.id} className="bp-chip ext" href={s.url} target="_blank" rel="noopener noreferrer" title="Opens the official platform">
                  {s.channel}<Ico d={I.ext} size={14} />
                </a>
              ),
            )}
          </div>
        )}
      </div>

      {/* Centre: rewind, play/pause, forward */}
      {state === 'playing' && (
        <div className="bp-center">
          <button className="bp-round sm" onClick={() => seek(-10)} aria-label="Back 10 seconds"><Ico d={I.rew} /></button>
          <button className="bp-round" onClick={togglePlay} aria-label={paused ? 'Play' : 'Pause'}><Ico d={paused ? I.play : I.pause} size={30} /></button>
          <button className="bp-round sm" onClick={() => seek(10)} aria-label="Forward 10 seconds" disabled={atLive}><Ico d={I.fwd} /></button>
        </div>
      )}

      {/* Bottom: live badge / time, seek bar, volume */}
      {state === 'playing' && (
        <div className="bp-bottom">
          {live.isLive ? (
            <button className={`bp-live ${atLive ? 'on' : ''}`} onClick={goLive} title="Go to live">
              <i />LIVE{!atLive && ` −${fmt(live.behind)}`}
            </button>
          ) : (
            <span className="bp-time">{fmt(live.pos)}</span>
          )}
          <input className="bp-seek" type="range" min="0" max={Math.max(1, live.dur)} step="1" value={Math.min(live.pos, live.dur)}
            onChange={(e) => { const p = shakaRef.current; const start = p?.isLive?.() ? p.seekRange().start : 0; video.current.currentTime = start + +e.target.value }}
            aria-label="Seek" />
          {!live.isLive && <span className="bp-time">{fmt(live.dur)}</span>}
          <div className="bp-vol">
            <button className="bp-ic" onClick={() => { if (silent) { setMuted(false); if (!volume) setVolume(0.5) } else setMuted(true) }} aria-label={silent ? 'Unmute' : 'Mute'}>
              <Speaker level={silent ? 0 : volume < 0.5 ? 1 : 2} />
            </button>
            <input type="range" min="0" max="1" step="0.05" value={silent ? 0 : volume} aria-label="Volume"
              onChange={(e) => { const x = +e.target.value; setVolume(x); if (x > 0) setMuted(false) }} />
          </div>
        </div>
      )}
    </div>
  )
}
