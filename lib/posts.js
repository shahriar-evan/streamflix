// Server-only: news posts written in /admin/news.
import 'server-only'
import { readJson, writeJson } from './jsonStore'

export const slugify = (s) =>
  String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80).replace(/-+$/, '')

const text = (v, max) => String(v ?? '').trim().slice(0, max)
const newest = (a, b) => String(b.publishedAt || b.updatedAt).localeCompare(String(a.publishedAt || a.updatedAt))

export const allPosts = async () => ((await readJson('posts', { fresh: true })) || []).sort(newest)

export async function publishedPosts() {
  try { return ((await readJson('posts')) || []).filter((p) => p.published).sort(newest) } catch (e) {
    console.error('[posts]', e.message)
    return []
  }
}
export const publishedPost = async (slug) => (await publishedPosts()).find((p) => p.slug === slug) || null

// `original` is the slug being edited, or empty for a new post
export async function savePost(input, original = '') {
  const posts = await allPosts()
  const old = original ? posts.find((p) => p.slug === original) : null
  if (original && !old) throw new Error('This post no longer exists.')
  const title = text(input.title, 160)
  const body = text(input.body, 60000)
  if (!title) throw new Error('Add a title.')
  const published = !!input.published
  if (published && !body) throw new Error('Write the post before publishing it.')
  // The address stays the same after publishing, so shared links keep working
  const slug = old?.publishedAt ? old.slug : slugify(input.slug || title)
  if (!slug) throw new Error('Add an address (English letters or numbers).')
  if (posts.some((p) => p.slug === slug && p !== old)) throw new Error(`The address "${slug}" is already used.`)
  const now = new Date().toISOString()
  const post = {
    slug, title, body, published,
    summary: text(input.summary, 300),
    author: text(input.author, 80),
    createdAt: old?.createdAt || now,
    publishedAt: old?.publishedAt || (published ? now : ''),
    updatedAt: now,
  }
  await writeJson('posts', [post, ...posts.filter((p) => p !== old)])
  return post
}

export async function deletePost(slug) {
  await writeJson('posts', (await allPosts()).filter((p) => p.slug !== slug))
}
