'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { useCart } from '@/components/store/cart-context'
import { IconCheck, IconMinus, IconPlus, IconWhatsApp } from '@/components/ui/icons'
import type { VariantData } from '@/lib/queries'
import { cn, formatMoney, whatsappLink } from '@/lib/utils'

type PurchaseProduct = {
  id: string
  slug: string
  name: string
  price: number
  compareAtPrice: number | null
  stock: number
  image: string | null
  variants: VariantData[]
  optionLabel: string
}

export function ProductPurchase({
  product,
  currency,
  whatsappNumber,
  lowStockThreshold,
}: {
  product: PurchaseProduct
  currency: string
  whatsappNumber: string
  lowStockThreshold: number
}) {
  const { add } = useCart()
  const router = useRouter()
  const firstAvailable = product.variants.find((v) => v.stock > 0) ?? product.variants[0] ?? null
  const [variantId, setVariantId] = useState<string | null>(firstAvailable?.id ?? null)
  const [qty, setQty] = useState(1)
  const [added, setAdded] = useState(false)
  const [sticky, setSticky] = useState(false)
  const actionsRef = useRef<HTMLDivElement>(null)

  const variant = product.variants.find((v) => v.id === variantId) ?? null
  const price = variant?.price ?? product.price
  const stock = variant ? variant.stock : product.stock
  const available = stock > 0
  const low = available && stock <= lowStockThreshold

  useEffect(() => {
    const el = actionsRef.current
    if (!el) return
    // Visible whenever the main buttons are off-screen (above or below) — robust to instant jumps to the top.
    const io = new IntersectionObserver(([entry]) => setSticky(!entry.isIntersecting))
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    // Phones: the WhatsApp float lifts above the sticky bar, or hides while the main buttons are visible.
    document.body.dataset.pdp = sticky ? 'sticky' : 'actions'
    return () => {
      delete document.body.dataset.pdp
    }
  }, [sticky])

  useEffect(() => {
    setQty((q) => Math.min(Math.max(1, q), Math.max(1, stock)))
  }, [stock])

  const line = {
    productId: product.id,
    variantId: variant?.id ?? null,
    slug: product.slug,
    name: product.name,
    variantName: variant?.name ?? null,
    image: product.image,
    unitPrice: price,
    maxQuantity: stock,
  }

  const addToBag = () => {
    if (!available) return
    add(line, qty)
    setAdded(true)
    window.setTimeout(() => setAdded(false), 2000)
  }

  const buyNow = () => {
    if (!available) return
    add(line, qty, false)
    router.push('/checkout')
  }

  const askLink = whatsappNumber
    ? whatsappLink(whatsappNumber, `Hello Marzeis — I have a question about ${product.name}${variant ? ` (${variant.name})` : ''}.`)
    : ''

  return (
    <div>
      <div className="flex items-baseline gap-3">
        <p className="font-display text-[2rem] tabular-nums" aria-live="polite">
          {formatMoney(price, currency)}
        </p>
        {product.compareAtPrice && product.compareAtPrice > price && (
          <p className="text-muted tabular-nums line-through">{formatMoney(product.compareAtPrice, currency)}</p>
        )}
      </div>

      {product.variants.length > 0 && (
        <fieldset className="mt-8">
          <legend className="label flex w-full justify-between">
            <span>{product.optionLabel}</span>
            <span className="normal-case tracking-normal text-body">{variant?.name}</span>
          </legend>
          <div className="flex flex-wrap gap-2">
            {product.variants.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setVariantId(v.id)}
                aria-pressed={v.id === variantId}
                className={cn(
                  'relative h-12 rounded-full border px-5 text-[0.82rem] transition-all duration-300',
                  v.id === variantId
                    ? 'border-plum-600 bg-white text-body shadow-[0_0_0_3px_color-mix(in_oklab,var(--color-plum-400)_22%,transparent)]'
                    : 'border-body/12 bg-white/50 text-body hover:border-body/40',
                  v.stock <= 0 && 'text-muted line-through opacity-60',
                )}
              >
                {v.name}
              </button>
            ))}
          </div>
        </fieldset>
      )}

      <div className="mt-6 flex items-center gap-2 text-[0.82rem]">
        <span className={cn('relative size-2 rounded-full', available ? (low ? 'bg-amber-500' : 'bg-sage') : 'bg-rose-400')}>
          {available && <span className={cn('absolute inset-0 animate-ping rounded-full', low ? 'bg-amber-500/60' : 'bg-sage/60')} />}
        </span>
        <span className="text-muted">
          {!available ? 'Currently sold out' : low ? `Only ${stock} left — dispatched within 24 hours` : 'In stock — dispatched within 24 hours'}
        </span>
      </div>

      <div ref={actionsRef} className="mt-7 flex flex-col gap-3">
        <div className="flex gap-3">
          <div className="flex h-[3.75rem] items-center rounded-full border border-body/12 bg-white">
            <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} className="grid size-12 place-items-center" aria-label="Decrease quantity">
              <IconMinus size={15} />
            </button>
            <span className="w-7 text-center tabular-nums" aria-live="polite" aria-label={`Quantity ${qty}`}>
              {qty}
            </span>
            <button
              type="button"
              onClick={() => setQty((q) => Math.min(Math.max(1, stock), q + 1))}
              disabled={qty >= stock}
              className="grid size-12 place-items-center disabled:opacity-30"
              aria-label="Increase quantity"
            >
              <IconPlus size={15} />
            </button>
          </div>
          <button type="button" onClick={addToBag} disabled={!available} className="btn btn-gloss btn-lg flex-1">
            {added ? <IconCheck size={17} /> : null}
            <span>{!available ? 'Sold out' : added ? 'Added to bag' : 'Add to bag'}</span>
          </button>
        </div>
        <button type="button" onClick={buyNow} disabled={!available} className="btn btn-chrome btn-lg w-full">
          <span>Buy now</span>
        </button>
        {askLink && (
          <a href={askLink} target="_blank" rel="noopener noreferrer" className="btn btn-outline btn-lg w-full">
            <IconWhatsApp size={17} className="text-[#1ea463]" />
            <span>Ask our concierge</span>
          </a>
        )}
      </div>

      {/* Sticky purchase bar (mobile) */}
      <div
        className={cn(
          'fixed inset-x-3 bottom-3 z-40 transition-all duration-500 ease-[var(--ease-expo)] lg:hidden',
          sticky ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-[130%] opacity-0',
        )}
      >
        <div className="glass-light ring-chrome flex items-center gap-3 rounded-full p-1.5 pl-2">
          <span className="relative size-11 shrink-0 overflow-hidden rounded-full bg-pearl-2">
            {product.image && <Image src={product.image} alt="" fill sizes="44px" className="object-cover" />}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[0.82rem] font-medium">{product.name}</span>
            <span className="micro block text-muted">
              {variant ? `${variant.name} · ` : ''}
              {formatMoney(price, currency)}
            </span>
          </span>
          <button type="button" onClick={addToBag} disabled={!available} className="btn btn-gloss btn-sm h-11 shrink-0">
            <span>{added ? 'Added' : 'Add'}</span>
          </button>
        </div>
      </div>
    </div>
  )
}
