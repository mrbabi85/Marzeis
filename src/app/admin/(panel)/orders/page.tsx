import type { Metadata } from 'next'
import Link from 'next/link'
import { and, count, desc, eq, ilike, or, type SQL } from 'drizzle-orm'
import { Card, Empty, PageHeader, StatusBadge } from '@/components/admin/ui'
import { IconSearch } from '@/components/ui/icons'
import { db } from '@/db'
import { orders } from '@/db/schema'
import { requireUser } from '@/lib/auth'
import { cn, formatDateTime, formatMoney } from '@/lib/utils'

export const metadata: Metadata = { title: 'Orders' }

const STATUSES = ['paid', 'processing', 'shipped', 'delivered', 'pending', 'cancelled', 'failed'] as const
type Status = (typeof STATUSES)[number]

type SearchParams = { searchParams: Promise<{ status?: string; q?: string }> }

export default async function OrdersPage({ searchParams }: SearchParams) {
  await requireUser(['admin'])
  const { status = 'all', q = '' } = await searchParams
  const query = q.trim().slice(0, 80)

  const conditions: SQL[] = []
  if ((STATUSES as readonly string[]).includes(status)) conditions.push(eq(orders.status, status as Status))
  if (query) conditions.push(or(ilike(orders.reference, `%${query}%`), ilike(orders.email, `%${query}%`), ilike(orders.customerName, `%${query}%`), ilike(orders.phone, `%${query}%`))!)

  const [rows, counts] = await Promise.all([
    db
      .select()
      .from(orders)
      .where(conditions.length ? and(...conditions) : undefined)
      .orderBy(desc(orders.createdAt))
      .limit(200),
    db.select({ status: orders.status, n: count() }).from(orders).groupBy(orders.status),
  ])
  const countOf = (s: string) => counts.find((c) => c.status === s)?.n ?? 0
  const tabs = [
    { value: 'all', label: 'All', n: counts.reduce((s, c) => s + c.n, 0) },
    { value: 'paid', label: 'To prepare', n: countOf('paid') },
    { value: 'processing', label: 'Processing', n: countOf('processing') },
    { value: 'shipped', label: 'Shipped', n: countOf('shipped') },
    { value: 'delivered', label: 'Delivered', n: countOf('delivered') },
    { value: 'pending', label: 'Awaiting payment', n: countOf('pending') },
    { value: 'cancelled', label: 'Cancelled', n: countOf('cancelled') + countOf('failed') },
  ]

  return (
    <>
      <PageHeader eyebrow="Customers" title="Orders" description="Paystack payments are confirmed automatically. Orders placed on WhatsApp stay “awaiting payment” until you mark them paid." />
      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="no-scrollbar flex gap-1 overflow-x-auto rounded-xl bg-body/[0.03] p-1 ring-1 ring-body/[0.08]">
          {tabs.map((t) => (
            <Link
              key={t.value}
              href={`/admin/orders${t.value === 'all' ? '' : `?status=${t.value}`}`}
              className={cn('flex h-9 shrink-0 items-center gap-2 rounded-lg px-3.5 text-[0.8rem] transition', status === t.value ? 'bg-white text-body shadow-[0_1px_2px_rgba(23,18,31,0.08)] ring-1 ring-plum-300/60' : 'text-silver-700 hover:text-body')}
            >
              {t.label}
              <span className="micro text-silver-600">{t.n}</span>
            </Link>
          ))}
        </div>
        <form action="/admin/orders" className="relative lg:w-80">
          {status !== 'all' && <input type="hidden" name="status" value={status} />}
          <IconSearch size={16} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-silver-600" />
          <input name="q" defaultValue={query} placeholder="Reference, name, email or phone" className="a-input h-11 pl-9" />
        </form>
      </div>
      <Card bodyClassName="p-0">
        {rows.length === 0 ? (
          <Empty title="No orders here" text={query ? `Nothing matches “${query}”.` : 'Orders will appear the moment customers check out.'} />
        ) : (
          <div className="overflow-x-auto">
            <table className="a-table min-w-[54rem]">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Channel</th>
                  <th>Status</th>
                  <th className="text-right">Placed</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((o) => (
                  <tr key={o.id}>
                    <td>
                      <Link href={`/admin/orders/${o.id}`} className="font-mono text-[0.82rem] text-body hover:text-plum-800">
                        {o.reference}
                      </Link>
                    </td>
                    <td>
                      <span className="block">{o.customerName}</span>
                      <span className="text-xs text-silver-600">{o.email}</span>
                    </td>
                    <td className="text-silver-800">{o.items.reduce((s, i) => s + i.quantity, 0)}</td>
                    <td className="tabular-nums">{formatMoney(o.total, o.currency)}</td>
                    <td className="text-xs text-silver-700 capitalize">{(o.channel ?? '—').replace('paystack:', 'Paystack · ')}</td>
                    <td>
                      <StatusBadge status={o.status} />
                    </td>
                    <td className="text-right text-xs text-silver-600">{formatDateTime(o.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  )
}
