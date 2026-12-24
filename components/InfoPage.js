import Link from 'next/link'
import { Logo } from './Brand'
import SiteFooter from './SiteFooter'

export default function InfoPage({ title, meta, children }) {
  return (
    <div className="info">
      <header className="info-top"><Link href="/" aria-label="LiveSports home"><Logo size="lg" /></Link><Link href="/" className="btn">Live scores</Link></header>
      <main className="info-main">
        <h1>{title}</h1>
        {meta && <p className="info-meta">{meta}</p>}
        {children}
      </main>
      <SiteFooter />
    </div>
  )
}
