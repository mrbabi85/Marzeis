import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { Mark } from '@/components/brand/logo'
import { ClearCart, PollOrder } from '@/components/store/order-effects'
import { IconArrowRight, IconCheck, IconClock, IconWhatsApp } from '@/components/ui/icons'
import { getSettings } from '@/lib/content'
import { finalizePaidOrder, getOrderByReference, orderSummaryText } from '@/lib/orders'
import { paystackEnabled, verifyTransaction } from '@/lib/paystack'
import { cn, formatMoney, whatsappLink } from '@/lib/utils'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Order confirmation',
  robots: { index: false, follow: false },
}

type SearchParams = { searchParams: Promise<{ reference?: string; trxref?: string }> }

const PAID = ['paid', 'processing', 'shipped', 'delivered']

export default async function SuccessPage({ searchParams }: SearchParams) {
  const sp = await searchParams
  const reference = (sp.reference || sp.trxref || '').trim().slice(0, 40)
  if (!reference) redirect('/cart')

  let order = await getOrderByReference(reference)
  if (!order) notFound()

  if (order.status === 'pending' && order.channel === 'paystack' && paystackEnabled()) {
    try {
      const tx = await verifyTransaction(reference)
      if (tx.status === 'success') order = (await finalizePaidOrder(reference, tx)) ?? order
    } catch (error) {
      console.error('[success] verify failed', error)
    }
  }

  const settings = await getSettings()
  const currency = order.currency
  const paid = PAID.includes(order.status)
  const viaWhatsApp = order.channel === 'whatsapp'
  const settling = !paid && !viaWhatsApp && order.status === 'pending'
  const firstName = order.customerName.split(' ')[0]

  const title = paid ? `Thank you, ${firstName}.` : viaWhatsApp ? `Reserved for you, ${firstName}.` : settling ? 'Confirming your payment…' : 'Payment not completed'
  const lead = paid
    ? 'Your order is confirmed. We are preparing it with care and will send tracking details as soon as it leaves the studio.'
    : viaWhatsApp
      ? 'Your pieces are reserved. Continue on WhatsApp so our concierge can confirm payment and delivery with you.'
      : settling
        ? 'This usually takes a few seconds. If you paid by bank transfer it can take a little longer — this page will update automatically.'
        : 'Your payment was not completed and you have not been charged. Your bag is still saved.'

  const waText = orderSummaryText(order, (n) => formatMoney(n, currency))

  return (
    <section className="min-h-svh bg-pearl px-2.5 pt-29 pb-16 md:px-4 md:pt-31">
      {(paid || viaWhatsApp) && <ClearCart />}
      {settling && <PollOrder />}
      <div className="panel-silver frame-plum relative isolate overflow-hidden rounded-[2rem] md:rounded-[2.75rem]">
        <div className="shell grid gap-14 pt-12 pb-14 md:pt-16 md:pb-20 lg:grid-cols-[1fr_0.9fr] lg:gap-20">
          <div>
            <div className="relative grid size-24 place-items-center">
              <span className={cn('absolute inset-0 rounded-full', paid ? 'animate-pulse-soft bg-plum-400/20' : 'bg-body/[0.04]')} />
              <span className="glass-silver frame-plum relative grid size-20 place-items-center rounded-full text-plum-700">
                {paid ? (
                  <IconCheck size={32} />
                ) : viaWhatsApp ? (
                  <IconWhatsApp size={30} className="text-[#1ea463]" />
                ) : settling ? (
                  <IconClock size={30} />
                ) : (
                  <Mark tone="ink" className="h-9 w-auto" />
                )}
              </span>
            </div>
            <p className="eyebrow mt-10 text-plum-700">Order {order.reference}</p>
            <h1 className="font-display mt-5 text-[clamp(2.6rem,6.5vw,5.4rem)] leading-[0.95] tracking-[-0.03em]">
              <span className="text-chrome-dark">{title}</span>
            </h1>
            <p className="mt-6 max-w-lg leading-relaxed text-silver-700">{lead}</p>

            <div className="mt-10 flex flex-wrap gap-3">
              {viaWhatsApp && settings.whatsappNumber && (
                <a href={whatsappLink(settings.whatsappNumber, waText)} target="_blank" rel="noopener noreferrer" className="btn btn-chrome btn-lg">
                  <IconWhatsApp size={18} className="text-[#1ea463]" />
                  <span>Continue on WhatsApp</span>
                </a>
              )}
              {!paid && !viaWhatsApp && !settling && (
                <Link href="/checkout" className="btn btn-gloss btn-lg">
                  <span>Return to checkout</span>
                  <IconArrowRight size={16} />
                </Link>
              )}
              <Link href="/shop" className="btn btn-chrome btn-lg">
                <span>Continue shopping</span>
              </Link>
              <Link href={`/track-order?reference=${encodeURIComponent(order.reference)}`} className="btn btn-chrome btn-lg">
                <span>Track order</span>
              </Link>
            </div>

            {paid && (
              <ol className="mt-14 grid gap-3 sm:grid-cols-4">
                {['Confirmed', 'Prepared', 'Dispatched', 'Delivered'].map((step, i) => (
                  <li key={step} className={cn('rounded-2xl border px-4 py-4', i === 0 ? 'border-plum-400/60 bg-plum-50' : 'border-body/10 bg-white/40')}>
                    <span className="micro text-silver-500">0{i + 1}</span>
                    <span className="mt-2 block text-sm">{step}</span>
                  </li>
                ))}
              </ol>
            )}
          </div>

          <div className="self-start rounded-[2rem] bg-white/70 p-6 text-body ring-1 ring-body/5 md:p-8">
            <p className="font-display text-2xl">Your order</p>
            <ul className="mt-6 space-y-4">
              {order.items.map((item) => (
                <li key={`${item.productId}-${item.variantId}`} className="flex items-center gap-4">
                  <span className="relative h-20 w-16 shrink-0 overflow-hidden rounded-xl bg-pearl-2">
                    {item.image && <Image src={item.image} alt="" fill sizes="64px" className="object-cover" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">{item.name}</span>
                    <span className="micro block text-muted">
                      {item.variantName ? `${item.variantName} · ` : ''}Qty {item.quantity}
                    </span>
                  </span>
                  <span className="text-sm tabular-nums">{formatMoney(item.unitPrice * item.quantity, currency)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-6 space-y-2.5 border-t border-body/10 pt-5 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted">Subtotal</dt>
                <dd className="tabular-nums">{formatMoney(order.subtotal, currency)}</dd>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between text-plum-700">
                  <dt>Discount{order.discountCode ? ` · ${order.discountCode}` : ''}</dt>
                  <dd className="tabular-nums">−{formatMoney(order.discount, currency)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-muted">{order.deliveryMethod}</dt>
                <dd className="tabular-nums">{order.shippingFee ? formatMoney(order.shippingFee, currency) : 'Complimentary'}</dd>
              </div>
              <div className="flex items-baseline justify-between border-t border-body/10 pt-4">
                <dt className="eyebrow text-muted">Total</dt>
                <dd className="font-display text-3xl tabular-nums">{formatMoney(order.total, currency)}</dd>
              </div>
            </dl>
            <p className="mt-6 text-xs leading-relaxed text-muted">A confirmation has been recorded for {order.email}. Keep your reference handy to track your order.</p>
          </div>
        </div>
      </div>
    </section>
  )
}
