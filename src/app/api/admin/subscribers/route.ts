import { desc } from 'drizzle-orm'
import { db } from '@/db'
import { subscribers } from '@/db/schema'
import { getCurrentUser } from '@/lib/auth'

export const dynamic = 'force-dynamic'

const csvCell = (value: string) => {
  // Neutralise spreadsheet formula injection and quote every cell.
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value
  return `"${safe.replace(/"/g, '""')}"`
}

export async function GET() {
  const user = await getCurrentUser()
  if (!user || user.role !== 'admin') return new Response('Not authorised', { status: 401 })
  const rows = await db.select().from(subscribers).orderBy(desc(subscribers.createdAt))
  const csv = ['email,source,subscribed_at', ...rows.map((r) => [csvCell(r.email), csvCell(r.source), csvCell(r.createdAt.toISOString())].join(','))].join('\n')
  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="marzeis-subscribers-${new Date().toISOString().slice(0, 10)}.csv"`,
      'Cache-Control': 'no-store',
    },
  })
}
