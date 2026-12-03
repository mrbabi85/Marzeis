import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { PostForm } from '@/components/admin/post-form'
import { PageHeader, StatusBadge } from '@/components/admin/ui'
import { IconArrowLeft } from '@/components/ui/icons'
import { db } from '@/db'
import { posts } from '@/db/schema'
import { requireUser } from '@/lib/auth'
import { formatDateTime } from '@/lib/utils'

export const metadata: Metadata = { title: 'Edit story' }

type Params = { params: Promise<{ id: string }> }

export default async function EditPostPage({ params }: Params) {
  await requireUser()
  const { id } = await params
  if (!z.uuid().safeParse(id).success) notFound()
  const [post] = await db.select().from(posts).where(eq(posts.id, id)).limit(1)
  if (!post) notFound()

  return (
    <>
      <Link href="/admin/journal" className="micro mb-6 inline-flex items-center gap-2 text-silver-600 hover:text-body">
        <IconArrowLeft size={14} /> Journal
      </Link>
      <PageHeader
        eyebrow="Editing"
        title={post.title}
        description={
          <span className="flex items-center gap-3">
            <StatusBadge status={post.status} /> Updated {formatDateTime(post.updatedAt)}
          </span>
        }
      />
      <PostForm
        key={post.updatedAt.toISOString()}
        defaultAuthor="Marzeis Atelier"
        post={{
          id: post.id,
          title: post.title,
          slug: post.slug,
          excerpt: post.excerpt,
          coverUrl: post.coverUrl,
          body: post.body,
          status: post.status,
          authorName: post.authorName,
          seoTitle: post.seoTitle,
          seoDescription: post.seoDescription,
        }}
      />
    </>
  )
}
