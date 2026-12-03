import type { Metadata } from 'next'
import Link from 'next/link'
import { asc } from 'drizzle-orm'
import { ProductForm } from '@/components/admin/product-form'
import { PageHeader } from '@/components/admin/ui'
import { IconArrowLeft } from '@/components/ui/icons'
import { db } from '@/db'
import { categories } from '@/db/schema'
import { requireUser } from '@/lib/auth'
import { getSettings } from '@/lib/content'

export const metadata: Metadata = { title: 'New product' }

export default async function NewProductPage() {
  await requireUser()
  const [cats, settings] = await Promise.all([
    db.select({ id: categories.id, name: categories.name, department: categories.department }).from(categories).orderBy(asc(categories.sortOrder)),
    getSettings(),
  ])
  return (
    <>
      <Link href="/admin/products" className="micro mb-6 inline-flex items-center gap-2 text-silver-600 hover:text-body">
        <IconArrowLeft size={14} /> Products
      </Link>
      <PageHeader eyebrow="Catalogue" title="New product" description="Add the essentials, upload imagery or video, then publish when ready." />
      <ProductForm categories={cats} currency={settings.currency} />
    </>
  )
}
