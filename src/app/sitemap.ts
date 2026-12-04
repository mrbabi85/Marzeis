import type { MetadataRoute } from 'next'
import { desc, eq } from 'drizzle-orm'
import { db } from '@/db'
import { products } from '@/db/schema'
import { getCatalog, getCategories, getPublishedPosts } from '@/lib/queries'
import { absoluteUrl } from '@/lib/site'

export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [catalog, categories, posts, updates] = await Promise.all([
    getCatalog(),
    getCategories(),
    getPublishedPosts(),
    db
      .select({ slug: products.slug, updatedAt: products.updatedAt })
      .from(products)
      .where(eq(products.status, 'published'))
      .orderBy(desc(products.updatedAt))
      .catch(() => [] as { slug: string; updatedAt: Date }[]),
  ])
  const updatedBySlug = new Map(updates.map((u) => [u.slug, u.updatedAt]))
  const latest = updates[0]?.updatedAt ?? new Date()

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: absoluteUrl('/'), lastModified: latest, changeFrequency: 'daily', priority: 1 },
    { url: absoluteUrl('/shop'), lastModified: latest, changeFrequency: 'daily', priority: 0.9 },
    { url: absoluteUrl('/shop/bedding'), lastModified: latest, changeFrequency: 'weekly', priority: 0.9 },
    { url: absoluteUrl('/shop/perfume'), lastModified: latest, changeFrequency: 'weekly', priority: 0.9 },
    { url: absoluteUrl('/shop/chai'), lastModified: latest, changeFrequency: 'weekly', priority: 0.8 },
    { url: absoluteUrl('/journal'), changeFrequency: 'weekly', priority: 0.7 },
    { url: absoluteUrl('/about'), changeFrequency: 'monthly', priority: 0.6 },
    { url: absoluteUrl('/faq'), changeFrequency: 'monthly', priority: 0.5 },
    { url: absoluteUrl('/contact'), changeFrequency: 'yearly', priority: 0.5 },
    { url: absoluteUrl('/shipping-returns'), changeFrequency: 'yearly', priority: 0.4 },
    { url: absoluteUrl('/privacy'), changeFrequency: 'yearly', priority: 0.2 },
    { url: absoluteUrl('/terms'), changeFrequency: 'yearly', priority: 0.2 },
  ]

  const categoryRoutes: MetadataRoute.Sitemap = categories
    .filter((c) => catalog.some((p) => p.category?.slug === c.slug))
    .map((c) => ({ url: absoluteUrl(`/shop/${c.slug}`), lastModified: c.updatedAt, changeFrequency: 'weekly', priority: 0.8 }))

  const productRoutes: MetadataRoute.Sitemap = catalog.map((p) => ({
    url: absoluteUrl(`/product/${p.slug}`),
    lastModified: updatedBySlug.get(p.slug) ?? new Date(p.createdAt),
    changeFrequency: 'weekly',
    priority: p.featured ? 0.9 : 0.8,
    images: p.media.filter((m) => m.type === 'image').map((m) => absoluteUrl(m.url)),
  }))

  const postRoutes: MetadataRoute.Sitemap = posts.map((post) => ({
    url: absoluteUrl(`/journal/${post.slug}`),
    lastModified: post.updatedAt,
    changeFrequency: 'monthly',
    priority: 0.6,
    images: post.coverUrl ? [absoluteUrl(post.coverUrl)] : undefined,
  }))

  return [...staticRoutes, ...categoryRoutes, ...productRoutes, ...postRoutes]
}
