'use client'

import Image from 'next/image'
import Link from 'next/link'
import { Mark } from '@/components/brand/logo'
import { useCart } from '@/components/store/cart-context'
import { IconArrowRight, IconMinus, IconPlus, IconShield } from '@/components/ui/icons'
import { formatMoney } from '@/lib/utils'

export function CartView() {
  const { lines, subtotal, count, setQuantity, remove, currency, freeShippingThreshold } = useCart()
  const remaining = freeShippingThreshold > 0 ? Math.max(0, freeShippingThreshold - subtotal) : 0
  const progress = freeShippingThreshold > 0 ? Math.min(1, subtotal / freeShippingThreshold) : 1

  if (!lines.length) {
    return (
      <div className="mx-auto max-w-lg py-20 text-center">
        <Mark tone="ink" className="mx-auto h-16 w-auto" />
        <h2 className="font-display mt-8 text-4xl">Your bag is waiting</h2>
        <p className="mt-3 text-muted">Begin with silk for the bedroom, a scent for the evening, or chai for the quiet hours.</p>
        <div className="mt-8 flex justify-center gap-3">
          <Link href="/shop/bedding" className="btn btn-gloss">
            <span>Shop bedding</span>
          </Link>
          <Link href="/shop/perfume" className="btn btn-outline">
            <span>Shop perfume</span>
          </Link>
        </div>
        <Link href="/shop/chai" className="link-underline mt-5 inline-block text-xs tracking-[0.18em] text-silver-700 uppercase">
          Discover chai
        </Link>
      </div>
    )
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,0.7fr)] lg:gap-14">
      <ul className="divide-y divide-mist border-y border-mist">
        {lines.map((line) => (
          <li key={line.key} className="flex gap-5 py-6 md:gap-7">
            <Link href={`/product/${line.slug}`} className="relative h-36 w-28 shrink-0 overflow-hidden rounded-2xl bg-pearl-2 md:h-44 md:w-36">
              {line.image && <Image src={line.image} alt="" fill sizes="144px" className="object-cover" />}
            </Link>
            <div className="flex min-w-0 flex-1 flex-col">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <Link href={`/product/${line.slug}`} className="font-display block text-2xl leading-tight">
                    {line.name}
                  </Link>
                  {line.variantName && <p className="micro mt-2 text-muted">{line.variantName}</p>}
                  <p className="mt-2 text-sm text-muted tabular-nums">{formatMoney(line.unitPrice, currency)} each</p>
                </div>
                <p className="font-display text-xl tabular-nums">{formatMoney(line.unitPrice * line.quantity, currency)}</p>
              </div>
              <div className="mt-auto flex items-center justify-between pt-4">
                <div className="flex items-center rounded-full border border-body/12 bg-white">
                  <button type="button" onClick={() => setQuantity(line.key, line.quantity - 1)} className="grid size-10 place-items-center" aria-label={`Decrease ${line.name}`}>
                    <IconMinus size={14} />
                  </button>
                  <span className="w-8 text-center tabular-nums">{line.quantity}</span>
                  <button
                    type="button"
                    onClick={() => setQuantity(line.key, line.quantity + 1)}
                    disabled={line.quantity >= (line.maxQuantity || 99)}
                    className="grid size-10 place-items-center disabled:opacity-30"
                    aria-label={`Increase ${line.name}`}
                  >
                    <IconPlus size={14} />
                  </button>
                </div>
                <button type="button" onClick={() => remove(line.key)} className="link-underline text-sm text-muted">
                  Remove
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <aside className="self-start lg:sticky lg:top-28">
        <div className="glass-light ring-chrome rounded-[2rem] p-6 md:p-8">
          <p className="font-display text-2xl">Summary</p>
          {freeShippingThreshold > 0 && (
            <div className="mt-5">
              <p className="text-sm">
                {remaining > 0 ? (
                  <>
                    Add <strong className="font-medium">{formatMoney(remaining, currency)}</strong> for complimentary delivery.
                  </>
                ) : (
                  'Complimentary delivery unlocked ✦'
                )}
              </p>
              <div className="mt-3 h-1 overflow-hidden rounded-full bg-mist">
                <div className="h-full rounded-full bg-gradient-to-r from-plum-600 via-plum-400 to-silver-300" style={{ width: `${progress * 100}%` }} />
              </div>
            </div>
          )}
          <dl className="mt-6 space-y-2.5 border-t border-mist pt-5 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">
                Subtotal · {count} item{count === 1 ? '' : 's'}
              </dt>
              <dd className="tabular-nums">{formatMoney(subtotal, currency)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Delivery</dt>
              <dd>Calculated at checkout</dd>
            </div>
          </dl>
          <div className="mt-5 flex items-baseline justify-between border-t border-mist pt-5">
            <span className="eyebrow text-muted">Estimated total</span>
            <span className="font-display text-3xl tabular-nums">{formatMoney(subtotal, currency)}</span>
          </div>
          <Link href="/checkout" className="btn btn-gloss btn-lg mt-6 w-full">
            <span>Secure checkout</span>
            <IconArrowRight size={16} />
          </Link>
          <p className="mt-4 flex items-center justify-center gap-2 text-xs text-muted">
            <IconShield size={14} /> Card, transfer &amp; USSD via Paystack
          </p>
        </div>
      </aside>
    </div>
  )
}
