import type { Metadata } from 'next'
import Link from 'next/link'
import { ProductCard } from '@/components/store/product-card'
import { IconSearch } from '@/components/ui/icons'
import { getCatalog } from '@/lib/queries'
import { matches, POPULAR_SEARCHES } from '@/lib/search'

export const metadata: Metadata = {
  title: 'Search',
  robots: { index: false, follow: true },
}

type SearchParams = { searchParams: Promise<{ q?: string }> }

export default async function SearchPage({ searchParams }: SearchParams) {
  const { q = '' } = await searchParams
  const query = q.trim().slice(0, 80)
  const catalog = await getCatalog()
  const results = query ? catalog.filter((p) => matches(p.keywords, query)) : []

  return (
    <section className="min-h-[70svh] bg-pearl pt-36 pb-28 md:pt-44">
      <div className="shell">
        <p className="eyebrow text-plum-600">Search</p>
        <form action="/search" className="mt-6 flex items-center gap-4 border-b border-body/15 pb-5" role="search">
          <IconSearch size={28} className="shrink-0 text-muted" />
          <input
            name="q"
            defaultValue={query}
            placeholder="Search silk, amber, duvet…"
            aria-label="Search products"
            className="font-display min-w-0 flex-1 bg-transparent text-[clamp(2rem,6vw,4.6rem)] leading-none outline-none placeholder:text-body/20"
          />
          <button type="submit" className="btn btn-chrome btn-sm shrink-0">
            <span>Search</span>
          </button>
        </form>
        <div className="mt-6 flex flex-wrap items-center gap-2">
          <span className="eyebrow mr-2 text-muted">Popular</span>
          {POPULAR_SEARCHES.map((term) => (
            <Link key={term} href={`/search?q=${encodeURIComponent(term)}`} className="rounded-full border border-body/12 bg-white/50 px-3.5 py-1.5 text-xs transition hover:border-plum-500">
              {term}
            </Link>
          ))}
        </div>

        {query && (
          <p className="eyebrow mt-14 text-muted" aria-live="polite">
            {results.length} result{results.length === 1 ? '' : 's'} for “{query}”
          </p>
        )}
        {query && results.length === 0 && (
          <div className="py-16">
            <p className="font-display text-3xl">Nothing matched — yet.</p>
            <p className="mt-3 text-muted">Try a note such as “vanilla”, a material such as “linen”, or browse the collection.</p>
            <Link href="/shop" className="btn btn-chrome mt-8">
              <span>Browse all</span>
            </Link>
          </div>
        )}
        {results.length > 0 && (
          <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-12 md:grid-cols-3 md:gap-x-6 xl:grid-cols-4">
            {results.map((p, i) => (
              <li key={p.id}>
                <ProductCard product={p} priority={i < 4} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
