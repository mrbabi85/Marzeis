'use client'

import { useEffect, useRef } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { Mark } from '@/components/brand/logo'
import { useCart } from '@/components/store/cart-context'
import { IconArrowRight, IconClose, IconMinus, IconPlus, IconShield } from '@/components/ui/icons'
import type { ProductCardData } from '@/lib/queries'
import { cn, formatMoney } from '@/lib/utils'

export type CartSuggestion = Pick<ProductCardData, 'id' | 'name' | 'slug' | 'price' | 'fromPrice' | 'media' | 'variants'>

export function CartDrawer({ suggestions }: { suggestions: CartSuggestion[] }) {
  const { open, setOpen, lines, count, subtotal, setQuantity, remove, add, currency, freeShippingThreshold } = useCart()
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    document.documentElement.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.documentElement.style.overflow = ''
    }
  }, [open, setOpen])

  const remaining = freeShippingThreshold > 0 ? Math.max(0, freeShippingThreshold - subtotal) : 0
  const progress = freeShippingThreshold > 0 ? Math.min(1, subtotal / freeShippingThreshold) : 1
  const inCart = new Set(lines.map((l) => l.productId))
  const upsell = suggestions.filter((p) => !inCart.has(p.id)).slice(0, 2)

  return (
    <div className={cn('fixed inset-0 z-[65]', open ? 'visible' : 'invisible delay-500')} aria-hidden={!open}>
      <button
        type="button"
        tabIndex={-1}
        aria-label="Close bag"
        onClick={() => setOpen(false)}
        className={cn('absolute inset-0 bg-pearl/60 backdrop-blur-md transition-opacity duration-500', open ? 'opacity-100' : 'opacity-0')}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Shopping bag"
        className={cn(
          'absolute top-0 right-0 flex h-full w-full max-w-[28rem] flex-col bg-pearl shadow-[-30px_0_80px_-30px_rgba(10,6,16,0.5)] transition-transform duration-700 ease-[var(--ease-expo)] sm:top-2 sm:right-2 sm:h-[calc(100%-1rem)] sm:rounded-[1.8rem]',
          open ? 'translate-x-0' : 'translate-x-[105%]',
        )}
      >
        <div className="flex items-center justify-between px-6 pt-6 pb-4">
          <div>
            <p className="eyebrow text-plum-600">Your bag</p>
            <p className="font-display mt-2 text-3xl">
              {count} piece{count === 1 ? '' : 's'}
            </p>
          </div>
          <button ref={closeRef} type="button" onClick={() => setOpen(false)} className="icon-btn border border-body/10 bg-white hover:bg-pearl-2" aria-label="Close bag">
            <IconClose size={18} />
          </button>
        </div>

        {freeShippingThreshold > 0 && lines.length > 0 && (
          <div className="mx-6 rounded-2xl border border-mist bg-white/70 p-4">
            <p className="text-[0.8rem] text-body">
              {remaining > 0 ? (
                <>
                  You are <strong className="font-medium">{formatMoney(remaining, currency)}</strong> away from complimentary delivery.
                </>
              ) : (
                <>Complimentary delivery unlocked ✦</>
              )}
            </p>
            <div className="mt-3 h-1 overflow-hidden rounded-full bg-mist">
              <div
                className="h-full rounded-full bg-gradient-to-r from-plum-600 via-plum-400 to-silver-300 transition-[width] duration-700 ease-[var(--ease-expo)]"
                style={{ width: `${progress * 100}%` }}
              />
            </div>
          </div>
        )}

        <div className="mt-4 flex-1 overflow-y-auto px-6">
          {lines.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center pb-16 text-center">
              <Mark tone="ink" className="h-16 w-auto opacity-80" />
              <p className="font-display mt-6 text-2xl">Your bag is waiting</p>
              <p className="mt-2 max-w-xs text-sm text-muted">Begin with something beautiful for the bedroom, a scent for the evening, or chai for the quiet hours.</p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link href="/shop/bedding" onClick={() => setOpen(false)} className="btn btn-gloss btn-sm">
                  <span>Shop bedding</span>
                </Link>
                <Link href="/shop/perfume" onClick={() => setOpen(false)} className="btn btn-outline btn-sm">
                  <span>Shop perfume</span>
                </Link>
              </div>
              <Link href="/shop/chai" onClick={() => setOpen(false)} className="link-underline mt-4 text-xs tracking-[0.18em] text-silver-700 uppercase">
                Discover chai
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-mist">
              {lines.map((line) => (
                <li key={line.key} className="flex gap-4 py-5">
                  <Link
                    href={`/product/${line.slug}`}
                    onClick={() => setOpen(false)}
                    className="relative block h-28 w-[5.4rem] shrink-0 overflow-hidden rounded-xl bg-pearl-2"
                  >
                    {line.image && <Image src={line.image} alt="" fill sizes="96px" className="object-cover" />}
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <Link href={`/product/${line.slug}`} onClick={() => setOpen(false)} className="font-display block truncate text-lg leading-tight">
                          {line.name}
                        </Link>
                        {line.variantName && <p className="micro mt-1 text-muted">{line.variantName}</p>}
                      </div>
                      <p className="text-sm tabular-nums">{formatMoney(line.unitPrice * line.quantity, currency)}</p>
                    </div>
                    <div className="mt-auto flex items-center justify-between pt-3">
                      <div className="flex items-center rounded-full border border-body/10 bg-white">
                        <button
                          type="button"
                          onClick={() => setQuantity(line.key, line.quantity - 1)}
                          className="grid size-9 place-items-center"
                          aria-label={`Decrease quantity of ${line.name}`}
                        >
                          <IconMinus size={14} />
                        </button>
                        <span className="w-6 text-center text-sm tabular-nums" aria-live="polite">
                          {line.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => setQuantity(line.key, line.quantity + 1)}
                          disabled={line.quantity >= (line.maxQuantity || 99)}
                          className="grid size-9 place-items-center disabled:opacity-30"
                          aria-label={`Increase quantity of ${line.name}`}
                        >
                          <IconPlus size={14} />
                        </button>
                      </div>
                      <button type="button" onClick={() => remove(line.key)} className="link-underline text-xs text-muted">
                        Remove
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {lines.length > 0 && upsell.length > 0 && (
            <div className="mt-2 mb-6 rounded-2xl bg-white/70 p-4">
              <p className="eyebrow text-muted">Complete the ritual</p>
              <ul className="mt-4 space-y-3">
                {upsell.map((p) => {
                  const img = p.media.find((m) => m.type === 'image')?.url ?? null
                  const variant = p.variants.find((v) => v.stock > 0)
                  return (
                    <li key={p.id} className="flex items-center gap-3">
                      <span className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-pearl-2">
                        {img && <Image src={img} alt="" fill sizes="56px" className="object-cover" />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm">{p.name}</p>
                        <p className="micro text-muted">{formatMoney(variant?.price ?? p.fromPrice, currency)}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          add(
                            {
                              productId: p.id,
                              variantId: variant?.id ?? null,
                              slug: p.slug,
                              name: p.name,
                              variantName: variant?.name ?? null,
                              image: img,
                              unitPrice: variant?.price ?? p.price,
                              maxQuantity: variant?.stock ?? 99,
                            },
                            1,
                            false,
                          )
                        }
                        className="rounded-full border border-body/12 px-3 py-1.5 text-[0.68rem] tracking-[0.14em] uppercase transition hover:border-plum-500 hover:text-plum-700"
                      >
                        Add
                      </button>
                    </li>
                  )
                })}
              </ul>
            </div>
          )}
        </div>

        {lines.length > 0 && (
          <div className="border-t border-mist px-6 pt-5 pb-6">
            <div className="flex items-baseline justify-between">
              <span className="eyebrow text-muted">Subtotal</span>
              <span className="font-display text-2xl tabular-nums">{formatMoney(subtotal, currency)}</span>
            </div>
            <p className="mt-1 text-xs text-muted">Delivery is calculated at checkout.</p>
            <Link href="/checkout" onClick={() => setOpen(false)} className="btn btn-gloss btn-lg mt-5 w-full">
              <span>Secure checkout</span>
              <IconArrowRight size={16} />
            </Link>
            <div className="mt-3 flex items-center justify-between">
              <Link href="/cart" onClick={() => setOpen(false)} className="link-underline text-xs text-muted">
                View full bag
              </Link>
              <span className="flex items-center gap-1.5 text-xs text-muted">
                <IconShield size={14} /> Secured by Paystack
              </span>
            </div>
          </div>
        )}
      </aside>
    </div>
  )
}
