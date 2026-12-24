import { getMatches } from '../lib/matches'
import { matchPath } from '../lib/format'
import { publishedPosts } from '../lib/posts'
import { CONTACT_EMAIL, SITE_URL } from '../lib/site'

export const revalidate = 600 // refresh the sitemap every 10 minutes

export default async function sitemap() {
  let matches = []
  try { matches = await getMatches() } catch {}
  const now = new Date()
  const posts = await publishedPosts()
  const info = ['/about', '/privacy', '/terms', ...(CONTACT_EMAIL ? ['/contact'] : []), ...(posts.length ? ['/news'] : [])]
  return [
    { url: SITE_URL, lastModified: now, changeFrequency: 'always', priority: 1 },
    ...info.map((p) => ({ url: `${SITE_URL}${p}`, changeFrequency: p === '/news' ? 'daily' : 'monthly', priority: p === '/news' ? 0.8 : 0.3 })),
    ...posts.map((p) => ({ url: `${SITE_URL}/news/${p.slug}`, lastModified: new Date(p.updatedAt), priority: 0.7 })),
    ...matches.map((m) => ({
      url: `${SITE_URL}${matchPath(m)}`,
      lastModified: now,
      changeFrequency: m.status === 'finished' ? 'daily' : 'hourly',
      priority: m.status === 'live' ? 0.9 : m.status === 'upcoming' ? 0.8 : 0.6,
    })),
  ]
}
