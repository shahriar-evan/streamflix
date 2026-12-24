import Link from 'next/link'
import { CONTACT_EMAIL, SITE_NAME } from '../lib/site'
import { publishedPosts } from '../lib/posts'

// News and Contact are linked only once there is something behind them
export default async function SiteFooter() {
  const hasNews = (await publishedPosts()).length > 0
  return (
    <footer className="site-foot">
      <nav aria-label="Site information">
        {hasNews && <Link href="/news">News</Link>}
        <Link href="/about">About</Link>
        {CONTACT_EMAIL && <Link href="/contact">Contact</Link>}
        <Link href="/privacy">Privacy policy</Link>
        <Link href="/terms">Terms</Link>
      </nav>
      <span>© {new Date().getFullYear()} {SITE_NAME}. Not affiliated with any league, team or broadcaster.</span>
    </footer>
  )
}
