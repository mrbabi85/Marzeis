import type { Metadata } from 'next'
import Link from 'next/link'
import { and, count, desc, eq, gte, inArray, lt, lte, sql } from 'drizzle-orm'
import { RevenueChart } from '@/components/admin/revenue-chart'
import { Card, Empty, Initials, PageHeader, StatusBadge } from '@/components/admin/ui'
import { IconArrowRight, IconPlus } from '@/components/ui/icons'
import { db } from '@/db'
import { activity, messages, orders, products, subscribers } from '@/db/schema'
import { requireUser } from '@/lib/auth'
import { getSettings } from '@/lib/content'
import { cn, formatDateTime, formatMoney } from '@/lib/utils'

export const metadata: Metadata = { title: 'Dashboard' }

const PAID = ['paid', 'processing', 'shipped', 'delivered'] as const
const DAY = 24 * 60 * 60 * 1000

type SearchParams = { searchParams: Promise<{ denied?: string }> }

function Delta({ now, before }: { now: number; before: number }) {
  if (before === 0 && now === 0) return <span className="text-xs text-silver-600">No change vs previous 30 days</span>
  if (before === 0) return <span className="text-xs text-emerald-700">↑ New vs previous 30 days</span>
  const pct = ((now - before) / before) * 100
  const up = pct >= 0
  return (
    <span className={cn('text-xs', up ? 'text-emerald-700' : 'text-rose-600')}>
      {up ? '↑' : '↓'} {Math.abs(pct).toFixed(pct > -10 && pct < 10 ? 1 : 0)}% <span className="text-silver-600">vs previous 30 days</span>
    </span>
  )
}

function Stat({ label, value, children }: { label: string; value: string; children?: React.ReactNode }) {
  return (
    <div className="a-card p-5">
      <p className="text-xs text-silver-700">{label}</p>
      <p className="mt-2 text-[1.9rem] leading-none font-semibold tracking-tight">{value}</p>
      <div className="mt-2 min-h-4">{children}</div>
    </div>
  )
}

export default async function DashboardPage({ searchParams }: SearchParams) {
  const user = await requireUser()
  const { denied } = await searchParams
  const admin = user.role === 'admin'
  const settings = await getSettings()
  const currency = settings.currency
  const now = Date.now()
  const since30 = new Date(now - 30 * DAY)
  const since60 = new Date(now - 60 * DAY)

  const [productCounts, lowStock, recentActivity, [unread], [subs]] = await Promise.all([
    db.select({ status: products.status, n: count() }).from(products).groupBy(products.status),
    db
      .select({ id: products.id, name: products.name, stock: products.stock })
      .from(products)
      .where(and(eq(products.status, 'published'), lte(products.stock, settings.lowStockThreshold)))
      .orderBy(products.stock)
      .limit(6),
    db.select().from(activity).orderBy(desc(activity.createdAt)).limit(8),
    db.select({ n: count() }).from(messages).where(eq(messages.handled, false)),
    db.select({ n: count() }).from(subscribers),
  ])
  const live = productCounts.find((c) => c.status === 'published')?.n ?? 0
  const drafts = productCounts.find((c) => c.status === 'draft')?.n ?? 0

  let sales: {
    revenue: number
    previous: number
    count: number
    previousCount: number
    awaiting: number
    daily: { day: string; revenue: number; orders: number }[]
    top: { name: string; units: number; revenue: number }[]
    recent: (typeof orders.$inferSelect)[]
  } | null = null

  if (admin) {
    const [[cur], [prev], [awaiting], dailyRows, recentPaid, recent] = await Promise.all([
      db.select({ total: sql<string>`coalesce(sum(${orders.total}), 0)`, n: count() }).from(orders).where(and(inArray(orders.status, [...PAID]), gte(orders.paidAt, since30))),
      db
        .select({ total: sql<string>`coalesce(sum(${orders.total}), 0)`, n: count() })
        .from(orders)
        .where(and(inArray(orders.status, [...PAID]), gte(orders.paidAt, since60), lt(orders.paidAt, since30))),
      db.select({ n: count() }).from(orders).where(eq(orders.status, 'paid')),
      db
        .select({
          day: sql<string>`to_char((${orders.paidAt} at time zone 'Africa/Lagos')::date, 'YYYY-MM-DD')`,
          total: sql<string>`coalesce(sum(${orders.total}), 0)`,
          n: count(),
        })
        .from(orders)
        .where(and(inArray(orders.status, [...PAID]), gte(orders.paidAt, since30)))
        .groupBy(sql`1`),
      db.select({ items: orders.items }).from(orders).where(and(inArray(orders.status, [...PAID]), gte(orders.paidAt, since30))),
      db.select().from(orders).orderBy(desc(orders.createdAt)).limit(6),
    ])

    const byDay = new Map(dailyRows.map((r) => [r.day, { revenue: Number(r.total), orders: r.n }]))
    const lagosToday = new Date(now + 60 * 60 * 1000)
    const daily = Array.from({ length: 30 }, (_, i) => {
      const d = new Date(lagosToday.getTime() - (29 - i) * DAY).toISOString().slice(0, 10)
      return { day: d, revenue: byDay.get(d)?.revenue ?? 0, orders: byDay.get(d)?.orders ?? 0 }
    })

    const tally = new Map<string, { name: string; units: number; revenue: number }>()
    for (const o of recentPaid)
      for (const item of o.items) {
        const t = tally.get(item.productId) ?? { name: item.name, units: 0, revenue: 0 }
        t.units += item.quantity
        t.revenue += item.unitPrice * item.quantity
        tally.set(item.productId, t)
      }

    sales = {
      revenue: Number(cur?.total ?? 0),
      previous: Number(prev?.total ?? 0),
      count: cur?.n ?? 0,
      previousCount: prev?.n ?? 0,
      awaiting: awaiting?.n ?? 0,
      daily,
      top: [...tally.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 5),
      recent,
    }
  }

  const greeting = (() => {
    const h = new Date(now + 60 * 60 * 1000).getUTCHours()
    return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
  })()

  return (
    <>
      <PageHeader
        eyebrow="Atelier console"
        title={`${greeting}, ${user.name.split(' ')[0]}.`}
        description={admin ? 'Here is how the atelier is performing today.' : 'Your catalogue and content at a glance.'}
        actions={
          <>
            <Link href="/admin/products/new" className="btn btn-gloss btn-sm">
              <IconPlus size={15} />
              <span>New product</span>
            </Link>
            <Link href="/admin/content" className="btn btn-chrome btn-sm">
              <span>Edit homepage</span>
            </Link>
          </>
        }
      />

      {denied && <p className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-3 text-sm text-amber-900">That area is reserved for administrators.</p>}

      {sales && (
        <>
          <div className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
            <Card title="Revenue, last 30 days" description="Paid, processing, shipped and delivered orders · Abuja time (WAT)">
              <p className="text-[3.2rem] leading-none font-semibold tracking-tight">{formatMoney(sales.revenue, currency)}</p>
              <div className="mt-2">
                <Delta now={sales.revenue} before={sales.previous} />
              </div>
              <div className="mt-6">
                <RevenueChart data={sales.daily} currency={currency} />
              </div>
            </Card>
            <div className="grid grid-cols-2 content-start gap-4">
              <Stat label="Orders (30 days)" value={sales.count.toLocaleString('en-NG')}>
                <Delta now={sales.count} before={sales.previousCount} />
              </Stat>
              <Stat label="Average order" value={sales.count ? formatMoney(sales.revenue / sales.count, currency) : '—'} />
              <Stat label="Awaiting fulfilment" value={String(sales.awaiting)}>
                {sales.awaiting > 0 && (
                  <Link href="/admin/orders?status=paid" className="text-xs text-plum-700 hover:underline">
                    Prepare orders →
                  </Link>
                )}
              </Stat>
              <Stat label="Newsletter subscribers" value={(subs?.n ?? 0).toLocaleString('en-NG')} />
              <Card title="Top pieces" className="col-span-2" bodyClassName="p-0">
                {sales.top.length === 0 ? (
                  <p className="px-6 py-6 text-sm text-silver-600">Best-sellers will appear here after your first orders.</p>
                ) : (
                  <ol className="divide-y divide-body/[0.07]">
                    {sales.top.map((t, i) => (
                      <li key={t.name} className="flex items-center gap-4 px-6 py-3 text-sm">
                        <span className="micro w-5 text-silver-600">{i + 1}</span>
                        <span className="min-w-0 flex-1 truncate">{t.name}</span>
                        <span className="text-xs text-silver-600 tabular-nums">{t.units} sold</span>
                        <span className="w-28 text-right tabular-nums">{formatMoney(t.revenue, currency)}</span>
                      </li>
                    ))}
                  </ol>
                )}
              </Card>
            </div>
          </div>

          <Card
            title="Recent orders"
            className="mt-4"
            bodyClassName="p-0"
            actions={
              <Link href="/admin/orders" className="text-xs text-plum-700 hover:underline">
                All orders
              </Link>
            }
          >
            {sales.recent.length === 0 ? (
              <Empty title="No orders yet" text="When customers check out, their orders appear here instantly." />
            ) : (
              <div className="overflow-x-auto">
                <table className="a-table min-w-[40rem]">
                  <tbody>
                    {sales.recent.map((o) => (
                      <tr key={o.id}>
                        <td>
                          <Link href={`/admin/orders/${o.id}`} className="font-mono text-[0.82rem] hover:text-plum-800">
                            {o.reference}
                          </Link>
                        </td>
                        <td>{o.customerName}</td>
                        <td className="text-silver-700">{o.items.reduce((s, i) => s + i.quantity, 0)} items</td>
                        <td className="tabular-nums">{formatMoney(o.total, o.currency)}</td>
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
      )}

      <div className={cn('grid gap-4 lg:grid-cols-3', sales && 'mt-4')}>
        {!sales && (
          <div className="grid grid-cols-2 content-start gap-4 lg:col-span-3 lg:grid-cols-4">
            <Stat label="Live products" value={String(live)} />
            <Stat label="Drafts" value={String(drafts)} />
            <Stat label="Low stock" value={String(lowStock.length)} />
            <Stat label="Unread messages" value={String(unread?.n ?? 0)} />
          </div>
        )}
        <Card title="Catalogue health" description={`${live} live · ${drafts} draft${drafts === 1 ? '' : 's'}`} bodyClassName="p-0">
          {lowStock.length === 0 ? (
            <p className="px-6 py-6 text-sm text-silver-600">Every live product is comfortably in stock.</p>
          ) : (
            <ul className="divide-y divide-body/[0.07]">
              {lowStock.map((p) => (
                <li key={p.id}>
                  <Link href={`/admin/products/${p.id}`} className="flex items-center justify-between gap-4 px-6 py-3 text-sm hover:bg-body/[0.02]">
                    <span className="truncate">{p.name}</span>
                    <span className={cn('text-xs tabular-nums', p.stock === 0 ? 'text-rose-600' : 'text-amber-700')}>{p.stock === 0 ? 'Sold out' : `${p.stock} left`}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card
          title="Inbox"
          description={`${unread?.n ?? 0} unread message${(unread?.n ?? 0) === 1 ? '' : 's'}`}
          actions={
            <Link href="/admin/messages" className="text-xs text-plum-700 hover:underline">
              Open
            </Link>
          }
        >
          <p className="text-sm leading-relaxed text-silver-700">Enquiries from the contact page land here. Reply by email or WhatsApp in one click.</p>
          <Link href="/admin/messages" className="btn btn-chrome btn-sm mt-5">
            <span>View messages</span>
            <IconArrowRight size={14} />
          </Link>
        </Card>
        <Card title="Team activity" bodyClassName="p-0">
          {recentActivity.length === 0 ? (
            <p className="px-6 py-6 text-sm text-silver-600">Changes made by the team will be recorded here.</p>
          ) : (
            <ul className="divide-y divide-body/[0.07]">
              {recentActivity.map((a) => (
                <li key={a.id} className="flex items-start gap-3 px-5 py-3">
                  <Initials name={a.userName} className="mt-0.5 size-7 text-[0.6rem]" />
                  <div className="min-w-0">
                    <p className="text-[0.82rem] leading-snug">
                      <span className="text-silver-700">{a.userName.split(' ')[0]}</span> {a.summary.charAt(0).toLowerCase() + a.summary.slice(1)}
                    </p>
                    <p className="micro mt-0.5 text-silver-600">{formatDateTime(a.createdAt)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  )
}
