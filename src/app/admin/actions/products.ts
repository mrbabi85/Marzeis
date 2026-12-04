'use server'

import { and, eq, inArray, ne, notInArray } from 'drizzle-orm'
import type { BatchItem } from 'drizzle-orm/batch'
import { z } from 'zod'
import { db } from '@/db'
import { productMedia, products, productVariants } from '@/db/schema'
import { logActivity, refreshStorefront } from '@/lib/activity'
import { requireUser } from '@/lib/auth'
import { DEPARTMENTS } from '@/lib/departments'
import { deleteMedia, isAllowedMediaUrl } from '@/lib/media-store'
import { slugify } from '@/lib/utils'

export type ActionResult = { ok: true; id: string; message?: string } | { ok: false; error: string }

const list = z.array(z.string().trim().min(1).max(80)).max(24)
const lines = z.array(z.string().trim().min(1).max(240)).max(16)

const detailsSchema = z.object({
  notes: z.object({ top: list, heart: list, base: list }).optional(),
  concentration: z.string().trim().max(80).optional(),
  family: z.string().trim().max(80).optional(),
  longevity: z.string().trim().max(80).optional(),
  sillage: z.string().trim().max(80).optional(),
  material: z.string().trim().max(160).optional(),
  threadCount: z.string().trim().max(40).optional(),
  weave: z.string().trim().max(120).optional(),
  dimensions: z.string().trim().max(240).optional(),
  colours: list.optional(),
  highlights: lines.optional(),
  care: lines.optional(),
  origin: z.string().trim().max(120).optional(),
  blend: z.string().trim().max(120).optional(),
  ingredients: list.optional(),
  caffeine: z.string().trim().max(80).optional(),
  brewing: lines.optional(),
  netWeight: z.string().trim().max(60).optional(),
  servings: z.string().trim().max(80).optional(),
})

const mediaSchema = z.object({
  url: z.string().max(1000).refine(isAllowedMediaUrl, 'Media must be uploaded to the store'),
  type: z.enum(['image', 'video']),
  alt: z.string().trim().max(300),
  posterUrl: z.string().max(1000).refine(isAllowedMediaUrl).nullable(),
  width: z.number().int().positive().nullable(),
  height: z.number().int().positive().nullable(),
})

const variantSchema = z.object({
  id: z.uuid().optional(),
  name: z.string().trim().min(1).max(80),
  price: z.number().int().min(0).max(1_000_000_000).nullable(),
  stock: z.number().int().min(0).max(1_000_000),
  sku: z.string().trim().max(60).nullable(),
})

const productSchema = z.object({
  id: z.uuid().optional(),
  name: z.string().trim().min(2, 'Give the product a name').max(140),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(100)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and hyphens in the URL'),
  department: z.enum(DEPARTMENTS),
  categoryId: z.uuid().nullable(),
  tagline: z.string().trim().max(200),
  description: z.string().max(20000),
  price: z.number().int().min(0).max(1_000_000_000),
  compareAtPrice: z.number().int().min(0).max(1_000_000_000).nullable(),
  stock: z.number().int().min(0).max(1_000_000),
  sku: z.string().trim().max(60).nullable(),
  status: z.enum(['draft', 'published', 'archived']),
  featured: z.boolean(),
  isNew: z.boolean(),
  badge: z.string().trim().max(24).nullable(),
  details: detailsSchema,
  seoTitle: z.string().trim().max(90).nullable(),
  seoDescription: z.string().trim().max(200).nullable(),
  media: z.array(mediaSchema).max(30),
  variants: z.array(variantSchema).max(50),
})

export type ProductPayload = z.infer<typeof productSchema>

export async function saveProduct(payload: ProductPayload): Promise<ActionResult> {
  const user = await requireUser(['admin', 'staff'])
  const parsed = productSchema.safeParse(payload)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? 'Please check the form.' }
  const input = parsed.data

  if (input.status === 'published' && input.media.length === 0) {
    return { ok: false, error: 'Add at least one image or video before publishing.' }
  }

  const [clash] = await db
    .select({ id: products.id })
    .from(products)
    .where(input.id ? and(eq(products.slug, input.slug), ne(products.id, input.id)) : eq(products.slug, input.slug))
    .limit(1)
  if (clash) return { ok: false, error: 'Another product already uses this URL. Please adjust the slug.' }

  const stock = input.variants.length ? input.variants.reduce((sum, v) => sum + v.stock, 0) : input.stock
  const values = {
    name: input.name,
    slug: input.slug,
    department: input.department,
    categoryId: input.categoryId,
    tagline: input.tagline,
    description: input.description,
    price: input.price,
    compareAtPrice: input.compareAtPrice && input.compareAtPrice > input.price ? input.compareAtPrice : null,
    stock,
    sku: input.sku || null,
    status: input.status,
    featured: input.featured,
    isNew: input.isNew,
    badge: input.badge || null,
    details: input.details,
    seoTitle: input.seoTitle || null,
    seoDescription: input.seoDescription || null,
    updatedBy: user.id,
    updatedAt: new Date(),
  }

  try {
    let id = input.id
    let removedMedia: string[] = []

    if (id) {
      const existing = await db.query.products.findFirst({ where: eq(products.id, id), with: { media: true } })
      if (!existing) return { ok: false, error: 'This product no longer exists.' }
      const keep = new Set(input.media.flatMap((m) => [m.url, m.posterUrl]))
      removedMedia = existing.media.flatMap((m) => [m.url, m.posterUrl]).filter((u): u is string => !!u && !keep.has(u))
    } else {
      const [created] = await db
        .insert(products)
        .values({ ...values, createdBy: user.id })
        .returning({ id: products.id })
      id = created.id
    }

    const keptVariantIds = input.variants.map((v) => v.id).filter((v): v is string => Boolean(v))
    const statements: BatchItem<'pg'>[] = []
    if (input.id) statements.push(db.update(products).set(values).where(eq(products.id, id)))
    statements.push(db.delete(productMedia).where(eq(productMedia.productId, id)))
    if (input.media.length) {
      statements.push(
        db.insert(productMedia).values(
          input.media.map((m, i) => ({ productId: id!, url: m.url, type: m.type, alt: m.alt, posterUrl: m.posterUrl, width: m.width, height: m.height, sortOrder: i })),
        ),
      )
    }
    statements.push(
      keptVariantIds.length
        ? db.delete(productVariants).where(and(eq(productVariants.productId, id), notInArray(productVariants.id, keptVariantIds)))
        : db.delete(productVariants).where(eq(productVariants.productId, id)),
    )
    input.variants.forEach((v, i) => {
      const row = { name: v.name, price: v.price, stock: v.stock, sku: v.sku || null, sortOrder: i }
      statements.push(
        v.id
          ? db.update(productVariants).set(row).where(and(eq(productVariants.id, v.id), eq(productVariants.productId, id!)))
          : db.insert(productVariants).values({ ...row, productId: id! }),
      )
    })
    const [first, ...rest] = statements
    await db.batch([first, ...rest])

    await deleteMedia(removedMedia)
    await logActivity(user, input.id ? 'updated' : 'created', 'product', id, `${input.id ? 'Updated' : 'Created'} “${input.name}”`)
    refreshStorefront()
    return { ok: true, id, message: input.id ? 'Product saved' : 'Product created' }
  } catch (error) {
    console.error('[admin:saveProduct]', error)
    return { ok: false, error: 'We could not save this product. Please try again.' }
  }
}

export async function deleteProduct(id: string): Promise<ActionResult> {
  const user = await requireUser(['admin', 'staff'])
  const existing = await db.query.products.findFirst({ where: eq(products.id, id), with: { media: true } })
  if (!existing) return { ok: false, error: 'Product not found.' }
  await db.delete(products).where(eq(products.id, id))
  await deleteMedia(existing.media.flatMap((m) => [m.url, m.posterUrl]))
  await logActivity(user, 'deleted', 'product', id, `Deleted “${existing.name}”`)
  refreshStorefront()
  return { ok: true, id, message: 'Product deleted' }
}

export async function duplicateProduct(id: string): Promise<ActionResult> {
  const user = await requireUser(['admin', 'staff'])
  const source = await db.query.products.findFirst({ where: eq(products.id, id), with: { media: true, variants: true } })
  if (!source) return { ok: false, error: 'Product not found.' }

  let slug = `${source.slug}-copy`
  for (let n = 2; ; n++) {
    const [taken] = await db.select({ id: products.id }).from(products).where(eq(products.slug, slug)).limit(1)
    if (!taken) break
    slug = `${source.slug}-copy-${n}`
  }

  const { id: _id, createdAt: _c, updatedAt: _u, media, variants, ...rest } = source
  const [copy] = await db
    .insert(products)
    .values({ ...rest, name: `${source.name} (copy)`, slug, status: 'draft', featured: false, createdBy: user.id, updatedBy: user.id })
    .returning({ id: products.id })
  if (media.length) {
    await db.insert(productMedia).values(media.map(({ id: _m, createdAt: _mc, ...m }) => ({ ...m, productId: copy.id })))
  }
  if (variants.length) {
    await db.insert(productVariants).values(variants.map(({ id: _v, ...v }) => ({ ...v, productId: copy.id, sku: v.sku ? `${v.sku}-C` : null })))
  }
  await logActivity(user, 'created', 'product', copy.id, `Duplicated “${source.name}”`)
  return { ok: true, id: copy.id, message: 'Draft copy created' }
}

export async function setProductStatus(id: string, status: 'draft' | 'published' | 'archived'): Promise<ActionResult> {
  const user = await requireUser(['admin', 'staff'])
  if (status === 'published') {
    const [media] = await db.select({ id: productMedia.id }).from(productMedia).where(eq(productMedia.productId, id)).limit(1)
    if (!media) return { ok: false, error: 'Add at least one image before publishing.' }
  }
  const [row] = await db.update(products).set({ status, updatedAt: new Date(), updatedBy: user.id }).where(eq(products.id, id)).returning({ name: products.name })
  if (!row) return { ok: false, error: 'Product not found.' }
  await logActivity(user, 'updated', 'product', id, `${status === 'published' ? 'Published' : status === 'draft' ? 'Unpublished' : 'Archived'} “${row.name}”`)
  refreshStorefront()
  return { ok: true, id, message: `Product ${status === 'draft' ? 'moved to drafts' : status}` }
}

export async function setProductFeatured(id: string, featured: boolean): Promise<ActionResult> {
  const user = await requireUser(['admin', 'staff'])
  const [row] = await db.update(products).set({ featured, updatedAt: new Date(), updatedBy: user.id }).where(eq(products.id, id)).returning({ name: products.name })
  if (!row) return { ok: false, error: 'Product not found.' }
  await logActivity(user, 'updated', 'product', id, `${featured ? 'Featured' : 'Unfeatured'} “${row.name}”`)
  refreshStorefront()
  return { ok: true, id, message: featured ? 'Added to the featured carousel' : 'Removed from featured' }
}

/** Persists a new manual ordering (used by the storefront's “Curated” sort). */
export async function reorderProducts(ids: string[]): Promise<ActionResult> {
  const user = await requireUser(['admin', 'staff'])
  const valid = z.array(z.uuid()).max(500).safeParse(ids)
  if (!valid.success || !valid.data.length) return { ok: false, error: 'Nothing to reorder.' }
  const existing = await db.select({ id: products.id }).from(products).where(inArray(products.id, valid.data))
  const known = new Set(existing.map((e) => e.id))
  const statements = valid.data.filter((pid) => known.has(pid)).map((pid, i) => db.update(products).set({ sortOrder: i }).where(eq(products.id, pid)))
  if (!statements.length) return { ok: false, error: 'Nothing to reorder.' }
  const [first, ...rest] = statements
  await db.batch([first, ...rest])
  await logActivity(user, 'updated', 'product', null, 'Reordered the catalogue')
  refreshStorefront()
  return { ok: true, id: '', message: 'Order saved' }
}

export async function suggestSlug(name: string) {
  await requireUser()
  return slugify(name)
}
