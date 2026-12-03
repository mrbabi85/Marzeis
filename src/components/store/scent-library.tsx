'use client'

import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { IconArrowUpRight } from '@/components/ui/icons'
import type { ProductCardData } from '@/lib/queries'
import { cn, formatMoney, pad2 } from '@/lib/utils'

const TIERS = [
  { key: 'top', label: 'Top', hint: 'First impression' },
  { key: 'heart', label: 'Heart', hint: 'The character' },
  { key: 'base', label: 'Base', hint: 'What lingers' },
] as const

export function ScentLibrary({ perfumes, currency }: { perfumes: ProductCardData[]; currency: string }) {
  const [active, setActive] = useState(0)
  const current = perfumes[active]
  if (!current) return null

  return (
    <div className="mt-14 grid gap-12 lg:mt-20 lg:grid-cols-[1fr_1.05fr] lg:gap-20">
      <div className="order-2 min-w-0 lg:order-1">
        <ul className="border-y border-body/10" role="tablist" aria-label="Fragrances">
          {perfumes.map((item, i) => (
            <li key={item.id} className="border-b border-body/10 last:border-b-0">
              <button
                type="button"
                role="tab"
                aria-selected={i === active}
                onMouseEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                onClick={() => setActive(i)}
                className="group flex w-full items-center gap-5 py-5 text-left md:py-6"
              >
                <span className={cn('micro w-8 transition-colors', i === active ? 'text-plum-700' : 'text-silver-400')}>{pad2(i + 1)}</span>
                <span
                  className={cn(
                    'font-display flex-1 text-[clamp(1.9rem,3.8vw,3.2rem)] leading-none transition-all duration-700 ease-[var(--ease-expo)]',
                    i === active ? 'translate-x-2 text-body' : 'text-silver-400 group-hover:text-silver-700',
                  )}
                >
                  {item.name}
                </span>
                <span className="micro hidden text-right text-silver-500 sm:block">{item.family}</span>
                <span
                  className={cn(
                    'grid size-9 shrink-0 place-items-center rounded-full border transition-all duration-500',
                    i === active ? 'border-plum-500/60 bg-plum-100 text-plum-800' : 'border-body/10 text-silver-400',
                  )}
                  aria-hidden
                >
                  <IconArrowUpRight size={14} />
                </span>
              </button>
            </li>
          ))}
        </ul>
        <Link href="/shop/perfume" className="btn btn-chrome mt-10">
          <span>Explore the perfume library</span>
          <IconArrowUpRight size={15} />
        </Link>
      </div>

      <div className="order-1 min-w-0 self-start lg:sticky lg:top-28 lg:order-2" role="tabpanel" aria-live="polite">
        <div className="relative mx-auto aspect-square w-full max-w-[32rem]">
          <svg className="absolute inset-0 h-full w-full animate-spin-slow text-plum-400/50" viewBox="0 0 100 100" fill="none" aria-hidden>
            <circle cx="50" cy="50" r="49.4" stroke="currentColor" strokeWidth="0.22" strokeDasharray="0.5 1.4" />
          </svg>
          <svg className="absolute inset-[6%] h-[88%] w-[88%] animate-[spin_40s_linear_infinite_reverse] text-silver-400/60" viewBox="0 0 100 100" fill="none" aria-hidden>
            <circle cx="50" cy="50" r="49.5" stroke="currentColor" strokeWidth="0.2" strokeDasharray="14 5 1 5" />
            <circle cx="50" cy="0.8" r="0.9" fill="currentColor" />
          </svg>
          <div className="frame-plum absolute inset-[13%] overflow-hidden rounded-full bg-pearl-2 shadow-[0_40px_100px_-40px_rgba(98,54,163,0.55)]">
            {perfumes.map((item, i) => {
              const img = item.media.find((m) => m.type === 'image')?.url
              return img ? (
                <Image
                  key={item.id}
                  src={img}
                  alt={i === active ? item.name : ''}
                  fill
                  sizes="(min-width: 1024px) 30vw, 80vw"
                  className={cn(
                    'object-cover transition-all duration-[1.3s] ease-[var(--ease-expo)]',
                    i === active ? 'scale-100 opacity-100' : 'scale-110 opacity-0',
                  )}
                />
              ) : null
            })}
            <span className="absolute inset-0 rounded-full bg-[radial-gradient(55%_40%_at_32%_18%,rgba(255,255,255,0.5),transparent_62%)]" />
          </div>
          {current.concentration && (
            <span className="glass-silver absolute top-[9%] right-[2%] rounded-full px-3.5 py-1.5 text-[0.6rem] tracking-[0.18em] text-body uppercase">
              {current.concentration}
            </span>
          )}
          <span className="glass-silver absolute bottom-[10%] left-[1%] rounded-full px-3.5 py-1.5 text-[0.6rem] tracking-[0.18em] text-body uppercase">
            N°{pad2(active + 1)} · {current.family ?? 'Parfum'}
          </span>
        </div>

        <div key={current.id} className="mt-10 animate-[fade-up_0.9s_var(--ease-expo)_both]">
          <div className="grid gap-2.5">
            {TIERS.map((tier) => (
              <div key={tier.key} className="flex items-start gap-4 rounded-2xl border border-body/[0.08] bg-white/65 px-4 py-3.5">
                <div className="w-20 shrink-0 pt-0.5">
                  <p className="eyebrow text-plum-700">{tier.label}</p>
                  <p className="mt-1.5 text-[0.65rem] text-silver-500">{tier.hint}</p>
                </div>
                <div className="flex min-w-0 flex-wrap gap-1.5">
                  {(current.notes?.[tier.key] ?? []).map((note) => (
                    <span key={note} className="rounded-full bg-pearl-2 px-3 py-1 text-xs text-body/80 ring-1 ring-body/5">
                      {note}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="mt-6 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="font-display truncate text-2xl">{current.name}</p>
              <p className="truncate text-sm text-muted">
                {current.tagline} · {current.hasVariants ? 'from ' : ''}
                {formatMoney(current.fromPrice, currency)}
              </p>
            </div>
            <Link href={`/product/${current.slug}`} className="btn btn-gloss btn-sm shrink-0">
              <span>Discover</span>
              <IconArrowUpRight size={14} />
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
