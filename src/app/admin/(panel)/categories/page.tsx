import type { Metadata } from 'next'
import { asc, count, eq } from 'drizzle-orm'
import { CategoryManager } from '@/components/admin/category-manager'
import { PageHeader } from '@/components/admin/ui'
import { db } from '@/db'
import { categories, products } from '@/db/schema'
import { requireUser } from '@/lib/auth'

export const metadata: Metadata = { title: 'Categories' }

export default async function CategoriesPage() {
  await requireUser()
  const [rows, counts] = await Promise.all([
    db.select().from(categories).orderBy(asc(categories.department), asc(categories.sortOrder), asc(categories.name)),
    db.select({ categoryId: products.categoryId, n: count() }).from(products).where(eq(products.status, 'published')).groupBy(products.categoryId),
  ])
  const countBy = new Map(counts.map((c) => [c.categoryId, c.n]))

  return (
    <>
      <PageHeader eyebrow="Catalogue" title="Categories" description="Group pieces into collections. Each category gets its own page at /shop/<address>, its own navigation link and a place in the sitemap." />
      <CategoryManager
        rows={rows.map((r) => ({
          id: r.id,
          name: r.name,
          slug: r.slug,
          department: r.department,
          description: r.description,
          imageUrl: r.imageUrl,
          sortOrder: r.sortOrder,
          count: countBy.get(r.id) ?? 0,
        }))}
      />
    </>
  )
}
