import type { Metadata } from 'next'
import Link from 'next/link'
import { and, asc, count, desc, eq, ilike, or, type SQL } from 'drizzle-orm'
import { ProductRowActions } from '@/components/admin/product-row-actions'
import { Badge, Card, Empty, PageHeader, StatusBadge } from '@/components/admin/ui'
import { IconPlus, IconSearch } from '@/components/ui/icons'
import { db } from '@/db'
import { productMedia, products } from '@/db/schema'
import { requireUser } from '@/lib/auth'
import { getSettings } from '@/lib/content'
import { DEPARTMENTS, isDepartment } from '@/lib/departments'
import { cn, formatDate, formatMoney } from '@/lib/utils'

export const metadata: Metadata = { title: 'Products' }

type SearchParams = { searchParams: Promise<{ q?: string; status?: string; dept?: string }> }

export default async function ProductsPage({ searchParams }: SearchParams) {
  await requireUser()
  const { q = '', status = 'all', dept = 'all' } = await searchParams
  const query = q.trim().slice(0, 80)

  const conditions: SQL[] = []
  if (status === 'draft' || status === 'published' || status === 'archived') conditions.push(eq(products.status, status))
  if (isDepartment(dept)) conditions.push(eq(products.department, dept))
  if (query) conditions.push(or(ilike(products.name, `%${query}%`), ilike(products.sku, `%${query}%`), ilike(products.tagline, `%${query}%`))!)

  const [rows, counts, settings] = await Promise.all([
    db.query.products.findMany({
      where: conditions.length ? and(...conditions) : undefined,
      with: {
        category: { columns: { name: true } },
        media: { orderBy: [asc(productMedia.sortOrder)], limit: 1 },
        variants: { columns: { stock: true, price: true } },
      },
      orderBy: [asc(products.sortOrder), desc(products.updatedAt)],
    }),
    db.select({ status: products.status, n: count() }).from(products).groupBy(products.status),
    getSettings(),
  ])
  const total = counts.reduce((s, c) => s + c.n, 0)
  const countOf = (s: string) => counts.find((c) => c.status === s)?.n ?? 0

  const tabs = [
    { value: 'all', label: 'All', n: total },
    { value: 'published', label: 'Live', n: countOf('published') },
    { value: 'draft', label: 'Drafts', n: countOf('draft') },
    { value: 'archived', label: 'Archived', n: countOf('archived') },
  ]
  const href = (next: Record<string, string>) => {
    const p = new URLSearchParams({ ...(query ? { q: query } : {}), ...(status !== 'all' ? { status } : {}), ...(dept !== 'all' ? { dept } : {}), ...next })
    for (const [k, v] of [...p.entries()]) if (v === 'all' || !v) p.delete(k)
    const s = p.toString()
    return `/admin/products${s ? `?${s}` : ''}`
  }

  return (
    <>
      <PageHeader
        eyebrow="Catalogue"
        title="Products"
        description="Everything in the atelier — publish, feature, and edit pieces. Changes appear on the storefront immediately."
        actions={
          <Link href="/admin/products/new" className="btn btn-gloss btn-sm">
            <IconPlus size={15} />
            <span>New product</span>
          </Link>
        }
      />

      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="no-scrollbar flex gap-1 overflow-x-auto rounded-xl bg-body/[0.03] p-1 ring-1 ring-body/[0.08]">
          {tabs.map((t) => (
            <Link
              key={t.value}
              href={href({ status: t.value })}
              className={cn(
                'flex h-9 shrink-0 items-center gap-2 rounded-lg px-3.5 text-[0.8rem] transition',
                status === t.value ? 'bg-white text-body shadow-[0_1px_2px_rgba(23,18,31,0.08)] ring-1 ring-plum-300/60' : 'text-silver-700 hover:text-body',
              )}
            >
              {t.label}
              <span className="micro text-silver-600">{t.n}</span>
            </Link>
          ))}
        </div>
        <div className="flex gap-2">
          <div className="flex gap-1 rounded-xl bg-body/[0.03] p-1 ring-1 ring-body/[0.08]">
            {['all', ...DEPARTMENTS].map((d) => (
              <Link
                key={d}
                href={href({ dept: d })}
                className={cn('flex h-9 items-center rounded-lg px-3 text-[0.8rem] capitalize transition', dept === d ? 'bg-white text-body shadow-[0_1px_2px_rgba(23,18,31,0.08)] ring-1 ring-plum-300/60' : 'text-silver-700 hover:text-body')}
              >
                {d}
              </Link>
            ))}
          </div>
          <form action="/admin/products" className="relative min-w-0 flex-1 lg:w-72 lg:flex-none">
            {status !== 'all' && <input type="hidden" name="status" value={status} />}
            {dept !== 'all' && <input type="hidden" name="dept" value={dept} />}
            <IconSearch size={16} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-silver-600" />
            <input name="q" defaultValue={query} placeholder="Search name or SKU" className="a-input h-11 pl-9" />
          </form>
        </div>
      </div>

      <Card bodyClassName="p-0">
        {rows.length === 0 ? (
          <Empty
            title={query ? 'No matches' : 'No products yet'}
            text={query ? `Nothing matches “${query}”.` : 'Create your first piece to begin.'}
            action={
              <Link href="/admin/products/new" className="btn btn-gloss btn-sm">
                <span>New product</span>
              </Link>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="a-table min-w-[56rem]">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Status</th>
                  <th>Updated</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((p) => {
                  const cover = p.media[0]
                  const thumb = cover ? (cover.type === 'video' ? cover.posterUrl : cover.url) : null
                  const stock = p.variants.length ? p.variants.reduce((s, v) => s + v.stock, 0) : p.stock
                  const from = p.variants.length ? Math.min(...p.variants.map((v) => v.price ?? p.price)) : p.price
                  const low = stock > 0 && stock <= settings.lowStockThreshold
                  return (
                    <tr key={p.id}>
                      <td>
                        <Link href={`/admin/products/${p.id}`} className="group flex items-center gap-3">
                          <span className="relative size-12 shrink-0 overflow-hidden rounded-xl bg-body/[0.045] ring-1 ring-body/10">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            {thumb && <img src={thumb} alt="" className="h-full w-full object-cover" loading="lazy" />}
                          </span>
                          <span className="min-w-0">
                            <span className="flex items-center gap-2">
                              <span className="truncate font-medium group-hover:text-plum-800">{p.name}</span>
                              {p.featured && <Badge tone="paid">Featured</Badge>}
                            </span>
                            <span className="micro block truncate text-silver-600">{p.sku || p.slug}</span>
                          </span>
                        </Link>
                      </td>
                      <td className="text-silver-800">
                        <span className="block capitalize">{p.department}</span>
                        <span className="text-xs text-silver-600">{p.category?.name ?? 'Uncategorised'}</span>
                      </td>
                      <td className="tabular-nums">
                        {p.variants.length ? <span className="text-xs text-silver-600">from </span> : null}
                        {formatMoney(from, settings.currency)}
                      </td>
                      <td>
                        <span className={cn('tabular-nums', stock === 0 ? 'text-rose-600' : low ? 'text-amber-700' : '')}>{stock}</span>
                        {stock === 0 ? <span className="ml-2 text-xs text-rose-600/80">Sold out</span> : low ? <span className="ml-2 text-xs text-amber-700/80">Low</span> : null}
                      </td>
                      <td>
                        <StatusBadge status={p.status} />
                      </td>
                      <td className="text-xs text-silver-600">{formatDate(p.updatedAt)}</td>
                      <td>
                        <ProductRowActions id={p.id} name={p.name} status={p.status} featured={p.featured} />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  )
}
