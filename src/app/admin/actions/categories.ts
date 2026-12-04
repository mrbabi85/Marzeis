'use server'

import { and, eq, ne } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@/db'
import { categories } from '@/db/schema'
import { logActivity, refreshStorefront } from '@/lib/activity'
import { requireUser } from '@/lib/auth'
import { DEPARTMENTS } from '@/lib/departments'
import { deleteMedia, isAllowedMediaUrl } from '@/lib/media-store'
import type { ActionResult } from './products'

/** Slugs that /shop/[category] resolves as departments or that the shop uses itself. */
const RESERVED = new Set<string>([...DEPARTMENTS, 'all', 'new'])

const schema = z.object({
  id: z.uuid().optional(),
  name: z.string().trim().min(2, 'Give the category a name').max(80),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and hyphens'),
  department: z.enum(DEPARTMENTS),
  description: z.string().trim().max(400),
  imageUrl: z.string().max(1000).refine(isAllowedMediaUrl).nullable(),
  sortOrder: z.number().int().min(0).max(1000),
})

export type CategoryPayload = z.infer<typeof schema>

export async function saveCategory(payload: CategoryPayload): Promise<ActionResult> {
  const user = await requireUser(['admin', 'staff'])
  const parsed = schema.safeParse(payload)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? 'Please check the form.' }
  const input = parsed.data
  if (RESERVED.has(input.slug)) return { ok: false, error: `“${input.slug}” is reserved — please choose another URL.` }

  const [clash] = await db
    .select({ id: categories.id })
    .from(categories)
    .where(input.id ? and(eq(categories.slug, input.slug), ne(categories.id, input.id)) : eq(categories.slug, input.slug))
    .limit(1)
  if (clash) return { ok: false, error: 'Another category already uses this URL.' }

  const values = { name: input.name, slug: input.slug, department: input.department, description: input.description, imageUrl: input.imageUrl, sortOrder: input.sortOrder, updatedAt: new Date() }

  if (input.id) {
    const [previous] = await db.select({ imageUrl: categories.imageUrl }).from(categories).where(eq(categories.id, input.id))
    const [row] = await db.update(categories).set(values).where(eq(categories.id, input.id)).returning({ id: categories.id })
    if (!row) return { ok: false, error: 'Category not found.' }
    if (previous?.imageUrl && previous.imageUrl !== input.imageUrl) await deleteMedia([previous.imageUrl])
    await logActivity(user, 'updated', 'category', row.id, `Updated category “${input.name}”`)
    refreshStorefront()
    return { ok: true, id: row.id, message: 'Category saved' }
  }

  const [row] = await db.insert(categories).values(values).returning({ id: categories.id })
  await logActivity(user, 'created', 'category', row.id, `Created category “${input.name}”`)
  refreshStorefront()
  return { ok: true, id: row.id, message: 'Category created' }
}

export async function deleteCategory(id: string): Promise<ActionResult> {
  const user = await requireUser(['admin', 'staff'])
  const [row] = await db.delete(categories).where(eq(categories.id, id)).returning({ name: categories.name, imageUrl: categories.imageUrl })
  if (!row) return { ok: false, error: 'Category not found.' }
  await deleteMedia([row.imageUrl])
  await logActivity(user, 'deleted', 'category', id, `Deleted category “${row.name}” (its products are now uncategorised)`)
  refreshStorefront()
  return { ok: true, id, message: 'Category deleted' }
}
