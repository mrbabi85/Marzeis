import type { Metadata } from 'next'
import Image from 'next/image'
import { IconArrowRight, IconCheck } from '@/components/ui/icons'
import { getOrderByReference } from '@/lib/orders'
import { cn, formatDate, formatMoney } from '@/lib/utils'

export const metadata: Metadata = {
  title: 'Track your order',
  description: 'Check the status of your Marzeis order with your reference and email address.',
  robots: { index: false, follow: true },
}

type SearchParams = { searchParams: Promise<{ reference?: string; email?: string }> }

const STEPS = [
  { key: 'paid', label: 'Confirmed' },
  { key: 'processing', label: 'Being prepared' },
  { key: 'shipped', label: 'On its way' },
  { key: 'delivered', label: 'Delivered' },
] as const

export default async function TrackOrderPage({ searchParams }: SearchParams) {
  const sp = await searchParams
  const reference = (sp.reference ?? '').trim().toUpperCase().slice(0, 40)
  const email = (sp.email ?? '').trim().toLowerCase().slice(0, 200)
  const lookedUp = Boolean(reference && email)
  const found = lookedUp ? await getOrderByReference(reference) : null
  // Both the reference and the email must match — the reference alone reveals nothing.
  const order = found && found.email.toLowerCase() === email ? found : null
  const stepIndex = order ? STEPS.findIndex((s) => s.key === order.status) : -1

  return (
    <section className="min-h-[80svh] bg-pearl pt-36 pb-28 md:pt-44">
      <div className="shell grid gap-12 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-20">
        <div>
          <p className="eyebrow text-plum-600">Customer care</p>
          <h1 className="font-display em-amethyst mt-6 text-[clamp(2.8rem,6.5vw,5.2rem)] leading-[0.92] tracking-[-0.03em]">
            Track your <em>order</em>
          </h1>
          <p className="mt-6 max-w-md leading-relaxed text-muted">Enter the reference from your confirmation (it begins with MZ-) and the email you used at checkout.</p>
          <form action="/track-order" className="mt-10 space-y-4">
            <label className="block">
              <span className="label">Order reference</span>
              <input name="reference" defaultValue={reference} required placeholder="MZ-XXXXXXXX" className="input font-mono uppercase" />
            </label>
            <label className="block">
              <span className="label">Email</span>
              <input name="email" type="email" defaultValue={email} required autoComplete="email" className="input" />
            </label>
            <button type="submit" className="btn btn-gloss btn-lg w-full sm:w-auto">
              <span>Find my order</span>
              <IconArrowRight size={16} />
            </button>
          </form>
        </div>

        <div>
          {lookedUp && !order && (
            <div className="rounded-[2rem] bg-white/70 p-8 ring-1 ring-mist">
              <p className="font-display text-2xl">We couldn’t find that order</p>
              <p className="mt-2 text-muted">Please check the reference and email match your confirmation, or contact our concierge for help.</p>
            </div>
          )}
          {order && (
            <div className="rounded-[2rem] bg-white/75 p-6 ring-1 ring-mist md:p-9">
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <p className="font-display text-3xl">{order.reference}</p>
                <p className="micro text-muted">Placed {formatDate(order.createdAt)}</p>
              </div>
              {order.status === 'cancelled' || order.status === 'failed' ? (
                <p className="mt-6 rounded-2xl bg-rose-50 px-5 py-4 text-sm text-rose-800">This order was {order.status}. Contact us if you have any questions.</p>
              ) : order.status === 'pending' ? (
                <p className="mt-6 rounded-2xl bg-amber-50 px-5 py-4 text-sm text-amber-900">We are awaiting payment confirmation for this order.</p>
              ) : (
                <ol className="mt-8 grid gap-3 sm:grid-cols-4">
                  {STEPS.map((step, i) => {
                    const done = i <= stepIndex
                    return (
                      <li key={step.key} className={cn('rounded-2xl border px-4 py-4 transition', done ? 'border-plum-400/60 bg-plum-50' : 'border-mist')}>
                        <span className={cn('grid size-7 place-items-center rounded-full text-white', done ? 'btn-gloss' : 'bg-silver-300')}>
                          {done ? <IconCheck size={14} /> : <span className="micro">{i + 1}</span>}
                        </span>
                        <span className="mt-3 block text-sm">{step.label}</span>
                      </li>
                    )
                  })}
                </ol>
              )}
              <ul className="mt-8 divide-y divide-mist border-t border-mist">
                {order.items.map((item) => (
                  <li key={`${item.productId}-${item.variantId}`} className="flex items-center gap-4 py-4">
                    <span className="relative h-16 w-14 shrink-0 overflow-hidden rounded-xl bg-pearl-2">
                      {item.image && <Image src={item.image} alt="" fill sizes="56px" className="object-cover" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate">{item.name}</span>
                      <span className="micro block text-muted">
                        {item.variantName ? `${item.variantName} · ` : ''}Qty {item.quantity}
                      </span>
                    </span>
                    <span className="text-sm tabular-nums">{formatMoney(item.unitPrice * item.quantity, order.currency)}</span>
                  </li>
                ))}
              </ul>
              {order.discount > 0 && (
                <div className="flex justify-between border-t border-mist pt-4 text-sm text-plum-700">
                  <span>Discount{order.discountCode ? ` · ${order.discountCode}` : ''}</span>
                  <span className="tabular-nums">−{formatMoney(order.discount, order.currency)}</span>
                </div>
              )}
              <div className="flex items-baseline justify-between border-t border-mist pt-5">
                <span className="eyebrow text-muted">Total · {order.deliveryMethod}</span>
                <span className="font-display text-2xl tabular-nums">{formatMoney(order.total, order.currency)}</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
