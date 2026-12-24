import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { isAdmin } from '../../../../lib/adminAuth'
import { storageMode } from '../../../../lib/jsonStore'
import { allPosts, deletePost, savePost } from '../../../../lib/posts'

export const dynamic = 'force-dynamic'

async function handle(work) {
  if (!isAdmin()) return NextResponse.json({ error: 'Not signed in.' }, { status: 401 })
  try {
    const extra = await work()
    return NextResponse.json({ posts: await allPosts(), storage: storageMode(), ...extra })
  } catch (e) {
    return NextResponse.json({ error: e.message || 'Something went wrong' }, { status: 400 })
  }
}
const refresh = () => revalidatePath('/', 'layout') // news pages and footer links; the sitemap follows within 10 minutes

export const GET = () => handle(async () => ({}))
export const PUT = (req) => handle(async () => {
  const { post, original } = await req.json()
  const saved = await savePost(post || {}, original)
  refresh()
  return { saved: saved.slug }
})
export const DELETE = (req) => handle(async () => {
  await deletePost(new URL(req.url).searchParams.get('slug') || '')
  refresh()
  return {}
})
