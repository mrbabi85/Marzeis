import 'server-only'
import { cache } from 'react'
import { and, asc, desc, eq } from 'drizzle-orm'
import { db } from '@/db'
import { categories, posts, productMedia, products, productVariants, type ProductDetails } from '@/db/schema'
import type { Department } from './departments'

export type { Department }

export type MediaItem = {
  id: string
  url: string
  type: 'image' | 'video'
  alt: string
  posterUrl: string | null
  width: number | null
  height: number | null
}

export type ProductCardData = {
  id: string
  name: string
  slug: string
  department: Department
  tagline: string
  price: number
  compareAtPrice: number | null
  /** Lowest purchasable price across variants. */
  fromPrice: number
  hasVariants: boolean
  badge: string | null
  isNew: boolean
  featured: boolean
  inStock: boolean
  category: { name: string; slug: string } | null
  media: MediaItem[]
  /** Purchasable options (sizes, colours, scents) — used for quick add. */
  variants: { id: string; name: string; price: number; stock: number }[]
  notes: { top: string[]; heart: string[]; base: string[] } | null
  family: string | null
  concentration: string | null
  /** For client-side search. */
  keywords: string
  createdAt: string
}

export type VariantData = { id: string; name: string; price: number; stock: number; sku: string | null }

export type ProductFull = Omit<ProductCardData, 'variants'> & {
  description: string
  details: ProductDetails
  sku: string | null
  stock: number
  seoTitle: string | null
  seoDescription: string | null
  variants: VariantData[]
  updatedAt: string
}

type Row = typeof products.$inferSelect & {
  category: { name: string; slug: string } | null
  media: (typeof productMedia.$inferSelect)[]
  variants: (typeof productVariants.$inferSelect)[]
}

function toMedia(m: typeof productMedia.$inferSelect): MediaItem {
  return { id: m.id, url: m.url, type: m.type, alt: m.alt, posterUrl: m.posterUrl, width: m.width, height: m.height }
}

function toCard(row: Row, mediaLimit = 3): ProductCardData {
  const variantPrices = row.variants.map((v) => v.price ?? row.price)
  const inStock = row.variants.length ? row.variants.some((v) => v.stock > 0) : row.stock > 0
  const details = row.details ?? {}
  const noteWords = details.notes ? [...details.notes.top, ...details.notes.heart, ...details.notes.base].join(' ') : ''
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    department: row.department,
    tagline: row.tagline,
    price: row.price,
    compareAtPrice: row.compareAtPrice,
    fromPrice: variantPrices.length ? Math.min(...variantPrices) : row.price,
    hasVariants: row.variants.length > 0,
    badge: row.badge,
    isNew: row.isNew,
    featured: row.featured,
    inStock,
    category: row.category,
    media: row.media.slice(0, mediaLimit).map(toMedia),
    variants: row.variants.map((v) => ({ id: v.id, name: v.name, price: v.price ?? row.price, stock: v.stock })),
    notes: details.notes ?? null,
    family: details.family ?? null,
    concentration: details.concentration ?? null,
    keywords: [row.name, row.tagline, row.category?.name ?? '', row.department, details.family ?? '', details.material ?? '', details.blend ?? '', (details.ingredients ?? []).join(' '), noteWords]
      .join(' ')
      .toLowerCase(),
    createdAt: row.createdAt.toISOString(),
  }
}

const withRelations = {
  category: { columns: { name: true as const, slug: true as const } },
  media: { orderBy: [asc(productMedia.sortOrder)] },
  variants: { orderBy: [asc(productVariants.sortOrder)] },
}

/** Every published product, lightweight card shape. One query per render. */
export const getCatalog = cache(async (): Promise<ProductCardData[]> => {
  try {
    const rows = await db.query.products.findMany({
      where: eq(products.status, 'published'),
      with: withRelations,
      orderBy: [asc(products.sortOrder), desc(products.createdAt)],
    })
    return (rows as Row[]).map((row) => toCard(row))
  } catch (error) {
    console.error('[queries] catalog failed:', error)
    return []
  }
})

export const getProductBySlug = cache(async (slug: string): Promise<ProductFull | null> => {
  try {
    const row = (await db.query.products.findFirst({
      where: and(eq(products.slug, slug), eq(products.status, 'published')),
      with: withRelations,
    })) as Row | undefined
    if (!row) return null
    return {
      ...toCard(row, 24),
      description: row.description,
      details: row.details ?? {},
      sku: row.sku,
      stock: row.stock,
      seoTitle: row.seoTitle,
      seoDescription: row.seoDescription,
      variants: row.variants.map((v) => ({ id: v.id, name: v.name, price: v.price ?? row.price, stock: v.stock, sku: v.sku })),
      updatedAt: row.updatedAt.toISOString(),
    }
  } catch (error) {
    console.error('[queries] product failed:', error)
    return null
  }
})

export const getCategories = cache(async () => {
  try {
    return await db.select().from(categories).orderBy(asc(categories.department), asc(categories.sortOrder), asc(categories.name))
  } catch (error) {
    console.error('[queries] categories failed:', error)
    return []
  }
})

export async function getCategoryBySlug(slug: string) {
  const all = await getCategories()
  return all.find((c) => c.slug === slug) ?? null
}

/** Ranks the catalog by affinity to a product: same category, then department, then featured. */
export function relatedProducts(product: Pick<ProductCardData, 'id' | 'department' | 'category'>, catalog: ProductCardData[], limit = 12) {
  return catalog
    .filter((p) => p.id !== product.id)
    .map((p, index) => {
      let score = 0
      if (product.category && p.category?.slug === product.category.slug) score += 4
      if (p.department === product.department) score += 2
      if (p.featured) score += 1
      if (p.inStock) score += 1
      return { p, score, index }
    })
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, limit)
    .map(({ p }) => p)
}

export const getPublishedPosts = cache(async () => {
  try {
    return await db.select().from(posts).where(eq(posts.status, 'published')).orderBy(desc(posts.publishedAt))
  } catch (error) {
    console.error('[queries] posts failed:', error)
    return []
  }
})

export const getPostBySlug = cache(async (slug: string) => {
  try {
    const [post] = await db
      .select()
      .from(posts)
      .where(and(eq(posts.slug, slug), eq(posts.status, 'published')))
      .limit(1)
    return post ?? null
  } catch (error) {
    console.error('[queries] post failed:', error)
    return null
  }
})
