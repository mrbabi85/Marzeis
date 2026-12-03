'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { IconArrowRight, IconClose, IconSearch } from '@/components/ui/icons'
import { matches, POPULAR_SEARCHES, type SearchItem } from '@/lib/search'
import { cn, formatMoney } from '@/lib/utils'

let cache: SearchItem[] | null = null

export function SearchOverlay({ open, onClose, currency }: { open: boolean; onClose: () => void; currency: string }) {
  const [items, setItems] = useState<SearchItem[] | null>(cache)
  const [query, setQuery] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const router = useRouter()

  useEffect(() => {
    if (!open) return
    const t = window.setTimeout(() => inputRef.current?.focus(), 80)
    if (!cache) {
      fetch('/api/search-index')
        .then((r) => r.json())
        .then((data: SearchItem[]) => {
          cache = data
          setItems(data)
        })
        .catch(() => setItems([]))
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => {
      window.clearTimeout(t)
      window.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])

  const results = useMemo(() => (items && query.trim() ? items.filter((i) => matches(i.keywords, query)).slice(0, 8) : []), [items, query])
  const trending = useMemo(() => (items ?? []).filter((i) => i.featured).slice(0, 4), [items])

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!query.trim()) return
    onClose()
    router.push(`/search?q=${encodeURIComponent(query.trim())}`)
  }

  const list = query.trim() ? results : trending

  return (
    <div
      className={cn('fixed inset-0 z-[70] transition-[visibility] duration-500', open ? 'visible' : 'invisible')}
      aria-hidden={!open}
      role="dialog"
      aria-modal="true"
      aria-label="Search"
    >
      <button
        type="button"
        tabIndex={-1}
        aria-label="Close search"
        onClick={onClose}
        className={cn('absolute inset-0 bg-pearl/70 backdrop-blur-xl transition-opacity duration-500', open ? 'opacity-100' : 'opacity-0')}
      />
      <div
        className={cn(
          'glass-silver frame-plum absolute inset-x-3 top-3 max-h-[calc(100svh-1.5rem)] overflow-y-auto rounded-[2rem] text-body transition-all duration-700 ease-[var(--ease-expo)] md:inset-x-5 md:top-5',
          open ? 'translate-y-0 opacity-100' : '-translate-y-6 opacity-0',
        )}
      >
        <div className="shell py-6 md:py-10">
          <form onSubmit={submit} className="flex items-center gap-4 border-b border-body/12 pb-5">
            <IconSearch size={26} className="shrink-0 text-silver-500" />
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search silk, amber, duvet…"
              aria-label="Search products"
              className="font-display min-w-0 flex-1 bg-transparent text-[clamp(1.7rem,5vw,3.6rem)] leading-none text-body outline-none placeholder:text-body/25"
              enterKeyHint="search"
            />
            <button type="button" onClick={onClose} className="icon-btn shrink-0 border border-body/15 bg-white/60 hover:bg-white" aria-label="Close search">
              <IconClose size={18} />
            </button>
          </form>

          <div className="mt-6 flex flex-wrap items-center gap-2">
            <span className="eyebrow mr-2 text-silver-500">Popular</span>
            {POPULAR_SEARCHES.map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => setQuery(term)}
                className="rounded-full border border-body/12 bg-white/50 px-3.5 py-1.5 text-xs text-body/75 transition hover:border-plum-400/70 hover:text-body"
              >
                {term}
              </button>
            ))}
          </div>

          <div className="mt-10">
            <p className="eyebrow text-silver-500">
              {query.trim() ? (items ? `${results.length} result${results.length === 1 ? '' : 's'}` : 'Searching…') : 'Most coveted'}
            </p>
            {query.trim() && items && results.length === 0 ? (
              <div className="py-12">
                <p className="font-display text-3xl">Nothing found for “{query}”.</p>
                <p className="mt-3 text-muted">Try a note like “vanilla”, a material like “silk”, or browse the full collection.</p>
                <Link href="/shop" onClick={onClose} className="btn btn-chrome mt-6">
                  <span>Browse all</span>
                  <IconArrowRight size={16} />
                </Link>
              </div>
            ) : (
              <ul className="mt-5 grid grid-cols-2 gap-4 md:grid-cols-4">
                {list.map((item) => (
                  <li key={item.slug}>
                    <Link href={`/product/${item.slug}`} onClick={onClose} className="group block">
                      <span className="relative block aspect-[4/5] overflow-hidden rounded-2xl bg-pearl-2">
                        {item.image && (
                          <Image
                            src={item.image}
                            alt=""
                            fill
                            sizes="(min-width: 768px) 22vw, 45vw"
                            className="object-cover transition-transform duration-[1.4s] ease-[var(--ease-expo)] group-hover:scale-105"
                          />
                        )}
                      </span>
                      <span className="font-display mt-3 block text-lg leading-tight">{item.name}</span>
                      <span className="micro mt-1 block text-muted">
                        {item.hasVariants ? 'From ' : ''}
                        {formatMoney(item.fromPrice, currency)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            {query.trim() && results.length > 0 && (
              <button type="button" onClick={submit} className="btn btn-chrome mt-8">
                <span>See all results</span>
                <IconArrowRight size={16} />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
