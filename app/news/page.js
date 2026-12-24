import Link from 'next/link'
import InfoPage from '../../components/InfoPage'
import { publishedPosts } from '../../lib/posts'
import { SITE_NAME } from '../../lib/site'
import { formatDay } from '../../lib/format'

export const revalidate = 900

export async function generateMetadata() {
  const empty = !(await publishedPosts()).length
  return {
    title: 'Sports news', description: `Match previews, reports and sports news from ${SITE_NAME}.`,
    alternates: { canonical: '/news' }, ...(empty && { robots: { index: false } }),
  }
}

export default async function News() {
  const posts = await publishedPosts()
  return (
    <InfoPage title="Sports news">
      {posts.length === 0 && <p className="info-meta">No posts yet.</p>}
      {posts.map((p) => (
        <Link key={p.slug} href={`/news/${p.slug}`} className="news-item">
          <h2>{p.title}</h2>
          {p.summary && <p>{p.summary}</p>}
          <small>{formatDay(p.publishedAt)}{p.author && ` · ${p.author}`}</small>
        </Link>
      ))}
    </InfoPage>
  )
}
