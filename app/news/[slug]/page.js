import Link from 'next/link'
import { notFound } from 'next/navigation'
import InfoPage from '../../../components/InfoPage'
import PostBody from '../../../components/PostBody'
import { formatDay } from '../../../lib/format'
import { publishedPost } from '../../../lib/posts'
import { SITE_NAME, SITE_URL } from '../../../lib/site'

export const revalidate = 900

export async function generateMetadata({ params }) {
  const p = await publishedPost(params.slug)
  if (!p) return { title: 'Post not found', robots: { index: false } }
  const url = `/news/${p.slug}`
  return {
    title: p.title, description: p.summary || undefined, alternates: { canonical: url },
    openGraph: { type: 'article', url, title: p.title, description: p.summary || undefined, publishedTime: p.publishedAt, modifiedTime: p.updatedAt },
  }
}

export default async function Post({ params }) {
  const p = await publishedPost(params.slug)
  if (!p) notFound()
  const data = {
    '@context': 'https://schema.org', '@type': 'NewsArticle', headline: p.title, datePublished: p.publishedAt, dateModified: p.updatedAt,
    author: p.author ? { '@type': 'Person', name: p.author } : { '@type': 'Organization', name: SITE_NAME },
    publisher: { '@type': 'Organization', name: SITE_NAME }, mainEntityOfPage: `${SITE_URL}/news/${p.slug}`,
  }
  return (
    <InfoPage title={p.title} meta={`${formatDay(p.publishedAt)}${p.author ? ` · ${p.author}` : ''}`}>
      {/* "<" is escaped so a title can't close the script tag */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />
      <PostBody text={p.body} />
      <p><Link href="/news">All news</Link></p>
    </InfoPage>
  )
}
