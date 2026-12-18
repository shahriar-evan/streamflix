'use client'
// Player for official YouTube live broadcasts: channel selector, refresh, volume, fullscreen.
// YouTube's terms don't allow covering its player, so our controls sit above and below the video.
import { useEffect, useRef, useState } from 'react'
import Icon from './Icon'

let apiReady
function loadApi() {
  if (window.YT?.Player) return Promise.resolve(window.YT)
  apiReady ||= new Promise((resolve, reject) => {
    const prev = window.onYouTubeIframeAPIReady
    window.onYouTubeIframeAPIReady = () => { prev?.(); resolve(window.YT) }
    const s = document.createElement('script')
    s.src = 'https://www.youtube.com/iframe_api'
    s.onerror = () => { apiReady = null; s.remove(); reject(new Error('blocked')) }
    document.head.appendChild(s)
  })
  return apiReady
}

const savedVolume = () => {
  try {
    const v = parseFloat(localStorage.getItem('lf_volume'))
    return { volume: isNaN(v) ? 100 : Math.round(Math.min(1, Math.max(0, v)) * 100), muted: localStorage.getItem('lf_muted') === '1' }
  } catch { return { volume: 100, muted: false } }
}

export default function OfficialPlayer({ title, streams, onDead, onRefresh }) {
  const wrap = useRef(null)
  const box = useRef(null)
  const player = useRef(null)
  const dead = useRef(onDead)
  dead.current = onDead
  const [picked, setPicked] = useState(streams[0].id)
  const [nonce, setNonce] = useState(0)
  const [failed, setFailed] = useState(false)
  const [sound, setSound] = useState({ volume: 100, muted: false })
  const current = streams.find((s) => s.id === picked) || streams[0]
  const videoId = current.id

  useEffect(() => {
    let off = false
    let p = null
    const el = document.createElement('div')
    box.current.replaceChildren(el)
    setFailed(false)
    loadApi().then((YT) => {
      if (off) return
      p = new YT.Player(el, {
        videoId, width: '100%', height: '100%',
        playerVars: { autoplay: 1, playsinline: 1, rel: 0, origin: location.origin },
        events: {
          onReady: () => {
            if (off) return
            player.current = p
            const s = savedVolume()
            setSound(s)
            p.setVolume(s.volume)
            if (s.muted) p.mute()
            p.playVideo()
          },
          onStateChange: (e) => { if (!off && e.data === YT.PlayerState.ENDED) dead.current(videoId) },
          // 100 removed or private, 101/150 embedding refused. Other errors can be retried.
          onError: (e) => { if (off) return; if ([100, 101, 150].includes(e.data)) dead.current(videoId); else setFailed(true) },
        },
      })
    }).catch(() => !off && setFailed(true))
    return () => { off = true; player.current = null; try { p?.destroy() } catch {} }
  }, [videoId, nonce])

  const applySound = (next) => {
    setSound(next)
    const p = player.current
    if (p) { p.setVolume(next.volume); next.muted ? p.mute() : p.unMute() }
    try { localStorage.setItem('lf_volume', String(next.volume / 100)); localStorage.setItem('lf_muted', next.muted ? '1' : '0') } catch {}
  }
  const silent = sound.muted || sound.volume === 0

  const fullscreen = () => {
    const el = wrap.current
    if (document.fullscreenElement || document.webkitFullscreenElement) (document.exitFullscreen || document.webkitExitFullscreen).call(document)
    else (el.requestFullscreen || el.webkitRequestFullscreen)?.call(el)
  }
  const reload = () => { onRefresh(); setNonce((n) => n + 1) }

  return (
    <div className="op" ref={wrap}>
      <div className="op-top">
        <span className="live-pill"><i />LIVE</span>
        <b className="op-title">{title}</b>
      </div>
      <div className="op-chips" role="group" aria-label="Channels">
        {streams.map((s, i) => {
          const twin = streams.filter((x) => x.channel === s.channel).length > 1
          return (
            <button key={s.id} className={`bp-chip ${s.id === videoId ? 'on' : ''}`} aria-pressed={s.id === videoId} title={s.title} onClick={() => setPicked(s.id)}>
              {s.channel}{twin ? ` ${i + 1}` : ''}
            </button>
          )
        })}
      </div>
      <div className="op-video">
        <div className="op-frame" ref={box} />
        {failed && (
          <div className="op-fail">
            <b>The video couldn&apos;t be loaded</b>
            <a href={`https://www.youtube.com/watch?v=${videoId}`} target="_blank" rel="noopener noreferrer">Watch on YouTube ↗</a>
          </div>
        )}
      </div>
      <div className="op-bar">
        <button className="op-btn" onClick={reload}><Icon name="refresh" size={18} />Refresh</button>
        <button className="op-btn" onClick={() => applySound(silent ? { volume: sound.volume || 50, muted: false } : { ...sound, muted: true })}>{silent ? 'Unmute' : 'Mute'}</button>
        <input type="range" min="0" max="100" step="5" value={silent ? 0 : sound.volume} aria-label="Volume"
          onChange={(e) => applySound({ volume: +e.target.value, muted: +e.target.value === 0 })} />
        <span className="op-src">Official stream · {current.channel} on YouTube</span>
        <button className="op-btn op-full" onClick={fullscreen}>Fullscreen</button>
      </div>
    </div>
  )
}
