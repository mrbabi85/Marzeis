import { count, eq } from 'drizzle-orm'
import { AdminShell } from '@/components/admin/admin-shell'
import { db } from '@/db'
import { messages, orders } from '@/db/schema'
import { requireUser } from '@/lib/auth'

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser()
  const [[unread], [pending]] = await Promise.all([
    db.select({ n: count() }).from(messages).where(eq(messages.handled, false)),
    db.select({ n: count() }).from(orders).where(eq(orders.status, 'paid')),
  ])

  return (
    <AdminShell user={{ name: user.name, email: user.email, role: user.role }} counts={{ messages: unread?.n ?? 0, pendingOrders: pending?.n ?? 0 }}>
      {children}
    </AdminShell>
  )
}
