import type { Metadata } from 'next'
import { count, desc, gte } from 'drizzle-orm'
import { SubscriberDelete } from '@/components/admin/message-actions'
import { Card, Empty, PageHeader } from '@/components/admin/ui'
import { IconArrowRight } from '@/components/ui/icons'
import { db } from '@/db'
import { subscribers } from '@/db/schema'
import { requireUser } from '@/lib/auth'
import { formatDate } from '@/lib/utils'

export const metadata: Metadata = { title: 'Subscribers' }

export default async function SubscribersPage() {
  await requireUser(['admin'])
  const monthAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
  const [rows, [recent]] = await Promise.all([
    db.select().from(subscribers).orderBy(desc(subscribers.createdAt)).limit(1000),
    db.select({ n: count() }).from(subscribers).where(gte(subscribers.createdAt, monthAgo)),
  ])

  return (
    <>
      <PageHeader
        eyebrow="Customers"
        title="Subscribers"
        description={`${rows.length} people receive the Atelier Letter · ${recent?.n ?? 0} joined in the last 30 days.`}
        actions={
          <a href="/api/admin/subscribers" className="btn btn-chrome btn-sm">
            <span>Export CSV</span>
            <IconArrowRight size={14} />
          </a>
        }
      />
      <Card bodyClassName="p-0">
        {rows.length === 0 ? (
          <Empty title="No subscribers yet" text="Sign-ups from the footer newsletter form will appear here." />
        ) : (
          <div className="overflow-x-auto">
            <table className="a-table min-w-[36rem]">
              <thead>
                <tr>
                  <th>Email</th>
                  <th>Source</th>
                  <th>Joined</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map((s) => (
                  <tr key={s.id}>
                    <td>{s.email}</td>
                    <td className="text-silver-700 capitalize">{s.source}</td>
                    <td className="text-silver-700">{formatDate(s.createdAt)}</td>
                    <td className="text-right">
                      <SubscriberDelete id={s.id} email={s.email} />
                    </td>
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
