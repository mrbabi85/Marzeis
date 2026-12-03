import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { OrderStatusForm } from '@/components/admin/order-status-form'
import { Card, PageHeader, StatusBadge } from '@/components/admin/ui'
import { IconArrowLeft, IconMail, IconWhatsApp } from '@/components/ui/icons'
import { db } from '@/db'
import { orders } from '@/db/schema'
import { requireUser } from '@/lib/auth'
import { formatDateTime, formatMoney, whatsappLink } from '@/lib/utils'

export const metadata: Metadata = { title: 'Order' }

type Params = { params: Promise<{ id: string }> }

export default async function OrderPage({ params }: Params) {
  await requireUser(['admin'])
  const { id } = await params
  if (!z.uuid().safeParse(id).success) notFound()
  const [order] = await db.select().from(orders).where(eq(orders.id, id)).limit(1)
  if (!order) notFound()

  const a = order.shippingAddress
  const first = order.customerName.split(' ')[0]
  const phone = order.phone.replace(/\D/g, '').replace(/^0/, '234')
  const templates = [
    { label: 'Confirm order', text: `Hello ${first}, thank you for your Marzeis order ${order.reference}. We are preparing it now and will update you when it ships.` },
    { label: 'Shipped', text: `Hello ${first}, your Marzeis order ${order.reference} is on its way! It should reach you within ${order.deliveryMethod.toLowerCase().includes('abuja') ? '1–2' : '3–5'} business days.` },
    { label: 'Payment details', text: `Hello ${first}, thank you for reserving order ${order.reference} (${formatMoney(order.total, order.currency)}). Here are our payment details:` },
  ]

  return (
    <>
      <Link href="/admin/orders" className="micro mb-6 inline-flex items-center gap-2 text-silver-600 hover:text-body">
        <IconArrowLeft size={14} /> Orders
      </Link>
      <PageHeader
        eyebrow={`Placed ${formatDateTime(order.createdAt)}`}
        title={order.reference}
        description={
          <span className="flex flex-wrap items-center gap-3">
            <StatusBadge status={order.status} />
            {order.paidAt && <span>Paid {formatDateTime(order.paidAt)}</span>}
            <span className="capitalize">{(order.channel ?? '').replace('paystack:', 'Paystack · ')}</span>
          </span>
        }
      />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-6">
          <Card title={`Items (${order.items.reduce((s, i) => s + i.quantity, 0)})`} bodyClassName="p-0">
            <ul className="divide-y divide-body/[0.07]">
              {order.items.map((item) => (
                <li key={`${item.productId}-${item.variantId}`} className="flex items-center gap-4 px-6 py-4">
                  <span className="h-16 w-14 shrink-0 overflow-hidden rounded-xl bg-body/[0.045]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {item.image && <img src={item.image} alt="" className="h-full w-full object-cover" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <Link href={`/admin/products/${item.productId}`} className="block truncate hover:text-plum-800">
                      {item.name}
                    </Link>
                    <span className="text-xs text-silver-600">
                      {item.variantName ? `${item.variantName} · ` : ''}
                      {formatMoney(item.unitPrice, order.currency)} × {item.quantity}
                    </span>
                  </span>
                  <span className="tabular-nums">{formatMoney(item.unitPrice * item.quantity, order.currency)}</span>
                </li>
              ))}
            </ul>
            <dl className="space-y-2 border-t border-body/[0.08] px-6 py-5 text-sm">
              <div className="flex justify-between">
                <dt className="text-silver-700">Subtotal</dt>
                <dd className="tabular-nums">{formatMoney(order.subtotal, order.currency)}</dd>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between text-plum-700">
                  <dt>Discount{order.discountCode ? ` · ${order.discountCode}` : ''}</dt>
                  <dd className="tabular-nums">−{formatMoney(order.discount, order.currency)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-silver-700">{order.deliveryMethod}</dt>
                <dd className="tabular-nums">{order.shippingFee ? formatMoney(order.shippingFee, order.currency) : 'Complimentary'}</dd>
              </div>
              <div className="flex justify-between border-t border-body/[0.08] pt-3 text-base">
                <dt>Total</dt>
                <dd className="font-semibold tabular-nums">{formatMoney(order.total, order.currency)}</dd>
              </div>
            </dl>
          </Card>

          <div className="grid gap-6 md:grid-cols-2">
            <Card title="Customer">
              <p className="font-medium">{order.customerName}</p>
              <p className="mt-1 text-sm text-silver-700">{order.email}</p>
              <p className="text-sm text-silver-700">{order.phone}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <a href={`mailto:${order.email}?subject=${encodeURIComponent(`Your Marzeis order ${order.reference}`)}`} className="btn btn-chrome btn-sm">
                  <IconMail size={14} />
                  <span>Email</span>
                </a>
                <a href={whatsappLink(phone, `Hello ${first}, this is Marzeis about your order ${order.reference}.`)} target="_blank" rel="noopener noreferrer" className="btn btn-chrome btn-sm">
                  <IconWhatsApp size={14} />
                  <span>WhatsApp</span>
                </a>
              </div>
            </Card>
            <Card title="Delivery">
              <p className="text-sm">{order.deliveryMethod}</p>
              <address className="mt-2 text-sm leading-relaxed text-silver-700 not-italic">
                {a.line1}
                {a.line2 ? <><br />{a.line2}</> : null}
                {a.city ? <><br />{a.city}</> : null}
                {a.state ? `, ${a.state}` : ''}
                <br />
                {a.country}
              </address>
              {a.notes && <p className="mt-3 rounded-xl bg-body/[0.04] px-3 py-2 text-sm text-silver-800">“{a.notes}”</p>}
            </Card>
          </div>

          <Card title="Message templates" description="Opens WhatsApp with the message ready to send.">
            <div className="flex flex-wrap gap-2">
              {templates.map((t) => (
                <a key={t.label} href={whatsappLink(phone, t.text)} target="_blank" rel="noopener noreferrer" className="btn btn-chrome btn-sm">
                  <span>{t.label}</span>
                </a>
              ))}
            </div>
          </Card>
        </div>

        <aside className="xl:sticky xl:top-8 xl:self-start">
          <Card title="Fulfilment">
            <OrderStatusForm id={order.id} status={order.status} notes={order.internalNotes ?? ''} />
          </Card>
        </aside>
      </div>
    </>
  )
}
