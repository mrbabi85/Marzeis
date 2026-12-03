import type { Metadata } from 'next'
import { asc } from 'drizzle-orm'
import { TeamManager } from '@/components/admin/team-manager'
import { Card, PageHeader } from '@/components/admin/ui'
import { db } from '@/db'
import { users } from '@/db/schema'
import { requireUser } from '@/lib/auth'

export const metadata: Metadata = { title: 'Team' }

const ACCESS = [
  { area: 'Products, media & categories', admin: true, staff: true },
  { area: 'Homepage, pages, FAQ & journal', admin: true, staff: true },
  { area: 'Customer messages', admin: true, staff: true },
  { area: 'Orders & revenue', admin: true, staff: false },
  { area: 'Newsletter subscribers', admin: true, staff: false },
  { area: 'Team & store settings', admin: true, staff: false },
]

export default async function TeamPage() {
  const user = await requireUser(['admin'])
  const members = await db
    .select({ id: users.id, name: users.name, email: users.email, role: users.role, active: users.active, lastLoginAt: users.lastLoginAt })
    .from(users)
    .orderBy(asc(users.createdAt))

  return (
    <>
      <PageHeader eyebrow="Atelier" title="Team" description="Invite staff to manage products and content. Administrators also see orders, revenue, subscribers and settings." />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <TeamManager members={members.map((m) => ({ ...m, lastLoginAt: m.lastLoginAt?.toISOString() ?? null }))} currentUserId={user.id} />
        <Card title="Who can do what" bodyClassName="p-0" className="self-start">
          <table className="a-table">
            <thead>
              <tr>
                <th>Area</th>
                <th className="text-center">Admin</th>
                <th className="text-center">Staff</th>
              </tr>
            </thead>
            <tbody>
              {ACCESS.map((row) => (
                <tr key={row.area}>
                  <td className="text-[0.82rem] text-silver-800">{row.area}</td>
                  <td className="text-center text-plum-800">{row.admin ? '✓' : '—'}</td>
                  <td className="text-center text-silver-700">{row.staff ? '✓' : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
    </>
  )
}
