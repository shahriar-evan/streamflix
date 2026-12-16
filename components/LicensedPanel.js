'use client'
// Shown in place of the player for pay-TV channels that have no public, embeddable stream.
// It never plays anything: it points viewers to the broadcaster's own official service.

export function ChannelLogo({ ch, size = 44 }) {
  return (
    <span className="ch-logo" style={{ width: size, height: size, background: ch.brand, fontSize: size * (ch.short.length > 6 ? 0.2 : 0.24) }} aria-hidden="true">
      {ch.short}
    </span>
  )
}

export default function LicensedPanel({ ch }) {
  return (
    <div className="lic">
      <div className="lic-hero" style={{ '--brand': ch.brand }}>
        <ChannelLogo ch={ch} size={72} />
        <div>
          <h3>{ch.name}</h3>
          <p>{ch.provider}</p>
        </div>
      </div>

      <div className="lic-body">
        <p className="lic-why">
          <b>🔒 Not available to stream on LiveSports.</b> {ch.name} is a subscription channel. Its owner doesn’t offer a
          public stream or embed for other websites, so you can watch it on the official service below.
        </p>

        <span className="lc-lbl">Watch officially</span>
        <div className="lic-links">
          {ch.watch.map((w) =>
            w.url ? (
              <a key={w.label} className="lic-link" href={w.url} target="_blank" rel="noopener noreferrer">
                <span><b>{w.label}</b><small>{w.region}</small></span>
                <span className="lic-go">Open ↗</span>
              </a>
            ) : (
              <div key={w.label} className="lic-link static">
                <span><b>{w.label}</b><small>{w.region}</small></span>
              </div>
            ),
          )}
        </div>

        <p className="lic-regions">Available in: <b>{ch.regions.join(', ')}</b></p>
        <p className="lic-note">
          Want this channel inside LiveSports? It needs a distribution licence from the rights holder:{' '}
          <a href={ch.licensing.url} target="_blank" rel="noopener noreferrer">{ch.licensing.label}</a>
          {ch.licensing.email && <> · <a href={`mailto:${ch.licensing.email}`}>{ch.licensing.email}</a></>}
        </p>
      </div>
    </div>
  )
}
