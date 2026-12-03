'use server'

import { and, eq, ne } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@/db'
import { posts } from '@/db/schema'
import { logActivity, refreshStorefront } from '@/lib/activity'
import { requireUser } from '@/lib/auth'
import { deleteMedia, isAllowedMediaUrl } from '@/lib/media-store'
import type { ActionResult } from './products'

const schema = z.object({
  id: z.uuid().optional(),
  title: z.string().trim().min(3, 'Give the story a title').max(160),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(100)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and hyphens in the URL'),
  excerpt: z.string().trim().max(320),
  coverUrl: z.string().max(1000).refine(isAllowedMediaUrl).nullable(),
  body: z.string().max(60000),
  status: z.enum(['draft', 'published']),
  authorName: z.string().trim().min(1).max(80),
  seoTitle: z.string().trim().max(90).nullable(),
  seoDescription: z.string().trim().max(200).nullable(),
})

export type PostPayload = z.infer<typeof schema>

export async function savePost(payload: PostPayload): Promise<ActionResult> {
  const user = await requireUser(['admin', 'staff'])
  const parsed = schema.safeParse(payload)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? 'Please check the form.' }
  const input = parsed.data

  const [clash] = await db
    .select({ id: posts.id })
    .from(posts)
    .where(input.id ? and(eq(posts.slug, input.slug), ne(posts.id, input.id)) : eq(posts.slug, input.slug))
    .limit(1)
  if (clash) return { ok: false, error: 'Another story already uses this URL.' }

  const base = {
    title: input.title,
    slug: input.slug,
    excerpt: input.excerpt,
    coverUrl: input.coverUrl,
    body: input.body,
    status: input.status,
    authorName: input.authorName,
    seoTitle: input.seoTitle || null,
    seoDescription: input.seoDescription || null,
    updatedAt: new Date(),
  }

  if (input.id) {
    const [previous] = await db.select({ coverUrl: posts.coverUrl, publishedAt: posts.publishedAt }).from(posts).where(eq(posts.id, input.id))
    if (!previous) return { ok: false, error: 'Story not found.' }
    await db
      .update(posts)
      .set({ ...base, publishedAt: input.status === 'published' ? (previous.publishedAt ?? new Date()) : previous.publishedAt })
      .where(eq(posts.id, input.id))
    if (previous.coverUrl && previous.coverUrl !== input.coverUrl) await deleteMedia([previous.coverUrl])
    await logActivity(user, 'updated', 'post', input.id, `Updated journal story “${input.title}”`)
    refreshStorefront()
    return { ok: true, id: input.id, message: input.status === 'published' ? 'Story published' : 'Draft saved' }
  }

  const [row] = await db
    .insert(posts)
    .values({ ...base, publishedAt: input.status === 'published' ? new Date() : null })
    .returning({ id: posts.id })
  await logActivity(user, 'created', 'post', row.id, `Created journal story “${input.title}”`)
  refreshStorefront()
  return { ok: true, id: row.id, message: input.status === 'published' ? 'Story published' : 'Draft created' }
}

export async function deletePost(id: string): Promise<ActionResult> {
  const user = await requireUser(['admin', 'staff'])
  const [row] = await db.delete(posts).where(eq(posts.id, id)).returning({ title: posts.title, coverUrl: posts.coverUrl })
  if (!row) return { ok: false, error: 'Story not found.' }
  await deleteMedia([row.coverUrl])
  await logActivity(user, 'deleted', 'post', id, `Deleted journal story “${row.title}”`)
  refreshStorefront()
  return { ok: true, id, message: 'Story deleted' }
}
