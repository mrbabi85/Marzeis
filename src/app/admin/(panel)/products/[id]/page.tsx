import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { asc, eq } from 'drizzle-orm'
import { z } from 'zod'
import { ProductForm } from '@/components/admin/product-form'
import { PageHeader, StatusBadge } from '@/components/admin/ui'
import { IconArrowLeft } from '@/components/ui/icons'
import { db } from '@/db'
import { categories, productMedia, products, productVariants } from '@/db/schema'
import { requireUser } from '@/lib/auth'
import { getSettings } from '@/lib/content'
import { formatDateTime } from '@/lib/utils'

export const metadata: Metadata = { title: 'Edit product' }

type Params = { params: Promise<{ id: string }> }

export default async function EditProductPage({ params }: Params) {
  await requireUser()
  const { id } = await params
  if (!z.uuid().safeParse(id).success) notFound()

  const [product, cats, settings] = await Promise.all([
    db.query.products.findFirst({
      where: eq(products.id, id),
      with: { media: { orderBy: [asc(productMedia.sortOrder)] }, variants: { orderBy: [asc(productVariants.sortOrder)] } },
    }),
    db.select({ id: categories.id, name: categories.name, department: categories.department }).from(categories).orderBy(asc(categories.sortOrder)),
    getSettings(),
  ])
  if (!product) notFound()

  return (
    <>
      <Link href="/admin/products" className="micro mb-6 inline-flex items-center gap-2 text-silver-600 hover:text-body">
        <IconArrowLeft size={14} /> Products
      </Link>
      <PageHeader
        eyebrow="Editing"
        title={product.name}
        description={
          <span className="flex flex-wrap items-center gap-3">
            <StatusBadge status={product.status} /> Last updated {formatDateTime(product.updatedAt)}
          </span>
        }
      />
      <ProductForm
        key={product.updatedAt.toISOString()}
        categories={cats}
        currency={settings.currency}
        product={{
          id: product.id,
          name: product.name,
          slug: product.slug,
          department: product.department,
          categoryId: product.categoryId,
          tagline: product.tagline,
          description: product.description,
          price: product.price,
          compareAtPrice: product.compareAtPrice,
          stock: product.stock,
          sku: product.sku,
          status: product.status,
          featured: product.featured,
          isNew: product.isNew,
          badge: product.badge,
          details: product.details ?? {},
          seoTitle: product.seoTitle,
          seoDescription: product.seoDescription,
          media: product.media.map((m) => ({ id: m.id, url: m.url, type: m.type, alt: m.alt, posterUrl: m.posterUrl, width: m.width, height: m.height })),
          variants: product.variants.map((v) => ({ id: v.id, name: v.name, price: v.price, stock: v.stock, sku: v.sku })),
        }}
      />
    </>
  )
}
