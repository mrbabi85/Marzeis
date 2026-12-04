'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { ProductCard } from '@/components/store/product-card'
import { IconGrid, IconLayers } from '@/components/ui/icons'
import { DEPARTMENT_LABELS, DEPARTMENTS, isDepartment, type Department } from '@/lib/departments'
import type { ProductCardData } from '@/lib/queries'
import { cn } from '@/lib/utils'

type Dept = Department
type Sort = 'featured' | 'new' | 'price-asc' | 'price-desc'

const SORTS: { value: Sort; label: string }[] = [
  { value: 'featured', label: 'Curated' },
  { value: 'new', label: 'Newest' },
  { value: 'price-asc', label: 'Price — low to high' },
  { value: 'price-desc', label: 'Price — high to low' },
]

export function ShopExplorer({
  products,
  categories,
  department = null,
  category = null,
  lockDepartment = false,
}: {
  products: ProductCardData[]
  categories: { name: string; slug: string; department: Dept }[]
  department?: Dept | null
  category?: string | null
  lockDepartment?: boolean
}) {
  const [dept, setDept] = useState<Dept | null>(department)
  const [cat, setCat] = useState<string | null>(category)
  const [sort, setSort] = useState<Sort>('featured')
  const [inStock, setInStock] = useState(false)
  const [dense, setDense] = useState(false)

  // Hydrate from the URL (e.g. /shop?sort=new) without making the page dynamic.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const s = params.get('sort') as Sort | null
    if (s && SORTS.some((o) => o.value === s)) setSort(s)
    if (!lockDepartment) {
      const d = params.get('department')
      if (isDepartment(d)) setDept(d)
    }
    const c = params.get('category')
    if (c) setCat(c)
    if (params.get('stock') === '1') setInStock(true)
  }, [lockDepartment])

  useEffect(() => {
    const params = new URLSearchParams()
    if (sort !== 'featured') params.set('sort', sort)
    if (!lockDepartment && dept) params.set('department', dept)
    if (cat && cat !== category) params.set('category', cat)
    if (inStock) params.set('stock', '1')
    const qs = params.toString()
    const url = `${window.location.pathname}${qs ? `?${qs}` : ''}`
    if (url !== window.location.pathname + window.location.search) window.history.replaceState(window.history.state, '', url)
  }, [sort, dept, cat, inStock, lockDepartment, category])

  const visibleCategories = categories.filter((c) => !dept || c.department === dept)

  const list = useMemo(() => {
    let out = products.filter((p) => (!dept || p.department === dept) && (!cat || p.category?.slug === cat) && (!inStock || p.inStock))
    if (sort === 'new') out = [...out].sort((a, b) => Number(b.isNew) - Number(a.isNew) || b.createdAt.localeCompare(a.createdAt))
    if (sort === 'price-asc') out = [...out].sort((a, b) => a.fromPrice - b.fromPrice)
    if (sort === 'price-desc') out = [...out].sort((a, b) => b.fromPrice - a.fromPrice)
    return out
  }, [products, dept, cat, inStock, sort])

  const filterKey = `${dept}-${cat}-${sort}-${inStock}`

  return (
    <div>
      <div className="sticky top-[5.2rem] z-20 -mx-2 md:top-[5.6rem]">
        <div className="glass-light flex flex-col gap-3 rounded-[1.6rem] p-2 md:flex-row md:items-center md:justify-between md:rounded-full">
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto">
            {!lockDepartment && (
              <>
                {[{ label: 'All', value: null as Dept | null }, ...DEPARTMENTS.map((d) => ({ label: DEPARTMENT_LABELS[d], value: d as Dept | null }))].map((o) => (
                  <button
                    key={o.label}
                    type="button"
                    onClick={() => {
                      setDept(o.value)
                      setCat(null)
                    }}
                    className={cn(
                      'h-10 shrink-0 rounded-full px-4 text-[0.68rem] tracking-[0.18em] uppercase transition-all',
                      dept === o.value ? 'btn-gloss text-white' : 'text-body hover:bg-white',
                    )}
                  >
                    {o.label}
                  </button>
                ))}
                <span className="mx-1 h-6 w-px shrink-0 bg-body/10" />
              </>
            )}
            <button
              type="button"
              onClick={() => setCat(null)}
              className={cn(
                'h-10 shrink-0 rounded-full px-4 text-[0.72rem] transition-all',
                !cat ? 'bg-white text-body shadow-[0_4px_14px_-6px_rgba(40,20,70,0.3)] ring-1 ring-mist' : 'text-muted hover:text-body',
              )}
            >
              All categories
            </button>
            {visibleCategories.map((c) => (
              <button
                key={c.slug}
                type="button"
                onClick={() => setCat(c.slug === cat ? null : c.slug)}
                className={cn(
                  'h-10 shrink-0 rounded-full px-4 text-[0.72rem] transition-all',
                  cat === c.slug ? 'bg-white text-body shadow-[0_4px_14px_-6px_rgba(40,20,70,0.3)] ring-1 ring-mist' : 'text-muted hover:text-body',
                )}
              >
                {c.name}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2 px-1 md:px-0">
            <label className="flex h-10 shrink-0 cursor-pointer items-center gap-2 rounded-full px-3 text-[0.72rem] text-muted">
              <input type="checkbox" className="check" checked={inStock} onChange={(e) => setInStock(e.target.checked)} />
              In stock
            </label>
            <label className="sr-only" htmlFor="sort">
              Sort by
            </label>
            <select
              id="sort"
              value={sort}
              onChange={(e) => setSort(e.target.value as Sort)}
              className="select h-10 min-w-0 flex-1 rounded-full border-transparent bg-white/80 py-0 text-[0.75rem] md:w-52 md:flex-none"
            >
              {SORTS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setDense((v) => !v)}
              className="icon-btn hidden size-10 shrink-0 bg-white/80 text-body hover:bg-white md:inline-grid"
              aria-label={dense ? 'Show larger products' : 'Show more products per row'}
              aria-pressed={dense}
            >
              {dense ? <IconLayers size={17} /> : <IconGrid size={17} />}
            </button>
          </div>
        </div>
      </div>

      <div className="mt-8 flex items-baseline justify-between">
        <p className="eyebrow text-muted" aria-live="polite">
          {list.length} piece{list.length === 1 ? '' : 's'}
        </p>
      </div>

      {list.length === 0 ? (
        dept && !products.some((p) => p.department === dept) ? (
          <div className="py-24 text-center">
            <p className="eyebrow text-plum-600">Coming soon</p>
            <p className="font-display mt-4 text-3xl">The {DEPARTMENT_LABELS[dept].toLowerCase()} collection is being composed.</p>
            <p className="mt-3 text-muted">Ask our concierge to be the first to know when it arrives.</p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link href="/contact" className="btn btn-gloss">
                <span>Contact the atelier</span>
              </Link>
              <Link href="/shop" className="btn btn-chrome">
                <span>View all</span>
              </Link>
            </div>
          </div>
        ) : (
          <div className="py-24 text-center">
            <p className="font-display text-3xl">Nothing here — yet.</p>
            <p className="mt-3 text-muted">Try another category, or explore everything.</p>
            <Link href="/shop" className="btn btn-chrome mt-8">
              <span>View all</span>
            </Link>
          </div>
        )
      ) : (
        <ul
          key={filterKey}
          className={cn(
            'mt-6 grid grid-cols-2 gap-x-4 gap-y-12 md:gap-x-6 md:gap-y-16',
            dense ? 'md:grid-cols-3 xl:grid-cols-5' : 'md:grid-cols-3 xl:grid-cols-4',
          )}
        >
          {list.map((p, i) => (
            <li key={p.id} className="animate-[fade-up_0.8s_var(--ease-expo)_both]" style={{ animationDelay: `${Math.min(i, 12) * 45}ms` }}>
              <ProductCard product={p} priority={i < 4} sizes={dense ? '(min-width: 1280px) 20vw, (min-width: 768px) 33vw, 50vw' : undefined} />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
