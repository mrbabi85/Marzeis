'use client'

import { useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { IconCheck, IconPlus } from '@/components/ui/icons'
import { useCart } from '@/components/store/cart-context'
import type { ProductCardData } from '@/lib/queries'
import { cn, formatMoney, pad2 } from '@/lib/utils'

type Props = {
  product: ProductCardData
  index?: number
  tone?: 'light' | 'dark'
  priority?: boolean
  sizes?: string
  className?: string
}

export function ProductCard({
  product,
  index,
  tone = 'light',
  priority,
  sizes = '(min-width: 1280px) 25vw, (min-width: 768px) 33vw, 50vw',
  className,
}: Props) {
  const { add, currency } = useCart()
  const [chooser, setChooser] = useState(false)
  const [added, setAdded] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)

  const images = product.media.filter((m) => m.type === 'image')
  const video = product.media.find((m) => m.type === 'video')
  const primary = images[0] ?? null
  const primarySrc = primary?.url ?? video?.posterUrl ?? null
  const secondary = video ?? images[1] ?? null
  const dark = tone === 'dark'
  const href = `/product/${product.slug}`

  const addLine = (variant?: { id: string; name: string; price: number; stock: number }) => {
    add({
      productId: product.id,
      variantId: variant?.id ?? null,
      slug: product.slug,
      name: product.name,
      variantName: variant?.name ?? null,
      image: primarySrc,
      unitPrice: variant?.price ?? product.price,
      maxQuantity: variant ? variant.stock : 99,
    })
    setChooser(false)
    setAdded(true)
    window.setTimeout(() => setAdded(false), 1800)
  }

  const onQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (!product.inStock) return
    if (product.variants.length) setChooser((v) => !v)
    else addLine()
  }

  return (
    <article
      className={cn('group relative', className)}
      onMouseEnter={() => videoRef.current?.play().catch(() => {})}
      onMouseLeave={() => {
        videoRef.current?.pause()
        setChooser(false)
      }}
    >
      <Link
        href={href}
        className={cn(
          'viewfinder relative block aspect-[4/5] overflow-hidden rounded-[1.35rem] [transform:translateZ(0)]',
          dark ? 'bg-ink-3 text-white' : 'img-shimmer text-white',
        )}
        aria-label={`${product.name} — ${product.tagline}`}
      >
        {primarySrc && (
          <Image
            src={primarySrc}
            alt={primary?.alt || product.name}
            fill
            sizes={sizes}
            loading={priority ? 'eager' : undefined}
            fetchPriority={priority ? 'high' : undefined}
            className="object-cover transition-transform duration-[1.8s] ease-[var(--ease-expo)] group-hover:scale-[1.045]"
          />
        )}
        {secondary &&
          (secondary.type === 'video' ? (
            <video
              ref={videoRef}
              src={secondary.url}
              poster={secondary.posterUrl ?? undefined}
              muted
              loop
              playsInline
              preload="none"
              className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-700 group-hover:opacity-100"
            />
          ) : (
            <Image
              src={secondary.url}
              alt=""
              fill
              sizes={sizes}
              className="scale-[1.06] object-cover opacity-0 transition-all duration-[1.2s] ease-[var(--ease-expo)] group-hover:scale-100 group-hover:opacity-100"
            />
          ))}

        {/* specular sweep */}
        <span className="pointer-events-none absolute inset-0 z-[2] -translate-x-full bg-[linear-gradient(115deg,transparent_35%,rgba(255,255,255,0.28)_48%,transparent_62%)] transition-transform duration-[1.4s] ease-[var(--ease-expo)] group-hover:translate-x-full" />
        <span className="pointer-events-none absolute inset-x-0 bottom-0 z-[2] h-1/3 bg-gradient-to-t from-black/35 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />

        <span className="vf tl opacity-0 transition-opacity duration-500 group-hover:opacity-70" />
        <span className="vf br opacity-0 transition-opacity duration-500 group-hover:opacity-70" />

        <div className="absolute top-3 left-3 z-[3] flex flex-wrap gap-1.5">
          {product.badge && (
            <span className="glass-silver rounded-full px-2.5 py-1 text-[0.6rem] font-medium tracking-[0.18em] text-body uppercase">{product.badge}</span>
          )}
          {!product.inStock && (
            <span className="glass-silver rounded-full px-2.5 py-1 text-[0.6rem] tracking-[0.18em] text-body uppercase">Sold out</span>
          )}
        </div>
        {typeof index === 'number' && (
          <span className="micro absolute top-3.5 right-4 z-[3] text-white/80 mix-blend-difference">N°{pad2(index + 1)}</span>
        )}

        {/* quick add */}
        {product.inStock && (
          <div className="absolute inset-x-3 bottom-3 z-[4]">
            <div
              className={cn(
                'glass-light mb-2 flex flex-wrap gap-1.5 rounded-2xl p-2 text-body transition-all duration-500 ease-[var(--ease-expo)]',
                chooser ? 'visible translate-y-0 opacity-100' : 'invisible translate-y-2 opacity-0',
              )}
            >
              {product.variants.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  disabled={v.stock <= 0}
                  onClick={(e) => {
                    e.preventDefault()
                    e.stopPropagation()
                    addLine(v)
                  }}
                  className="rounded-full border border-body/10 bg-white/70 px-3 py-1.5 text-[0.7rem] transition hover:border-plum-500 hover:bg-white disabled:line-through disabled:opacity-40"
                >
                  {v.name}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={onQuickAdd}
              aria-label={product.variants.length ? `Choose an option for ${product.name}` : `Add ${product.name} to bag`}
              className={cn(
                'glass-light ml-auto flex h-11 items-center justify-center gap-2 rounded-full text-body transition-all duration-500 ease-[var(--ease-expo)]',
                'w-11 md:w-full md:translate-y-3 md:opacity-0 md:group-hover:translate-y-0 md:group-hover:opacity-100',
                (chooser || added) && 'md:translate-y-0 md:opacity-100',
              )}
            >
              {added ? <IconCheck size={17} /> : <IconPlus size={17} />}
              <span className="hidden text-[0.66rem] font-medium tracking-[0.2em] uppercase md:inline">
                {added ? 'Added' : product.variants.length ? 'Quick add' : 'Add to bag'}
              </span>
            </button>
          </div>
        )}
      </Link>

      <div className={cn('mt-4 flex items-start justify-between gap-4', dark ? 'text-white' : 'text-body')}>
        <div className="min-w-0">
          <p className={cn('eyebrow mb-2 truncate', dark ? 'text-silver-400' : 'text-muted')}>{product.category?.name ?? product.department}</p>
          <h3 className="font-display text-[1.28rem] leading-tight md:text-[1.4rem]">
            <Link href={href} className="link-underline">
              {product.name}
            </Link>
          </h3>
          <p className={cn('mt-1 line-clamp-1 text-[0.83rem]', dark ? 'text-silver-400' : 'text-muted')}>{product.tagline}</p>
        </div>
        <div className="shrink-0 pt-6 text-right text-[0.9rem] tabular-nums">
          {product.hasVariants && <span className={cn('block text-[0.6rem] tracking-[0.18em] uppercase', dark ? 'text-silver-500' : 'text-muted')}>From</span>}
          <span>{formatMoney(product.fromPrice, currency)}</span>
          {product.compareAtPrice && product.compareAtPrice > product.price && (
            <span className="block text-xs text-muted line-through">{formatMoney(product.compareAtPrice, currency)}</span>
          )}
        </div>
      </div>
    </article>
  )
}
