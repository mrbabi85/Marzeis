import type { Metadata } from 'next'
import { AccountForms } from '@/components/admin/account-forms'
import { Badge, PageHeader } from '@/components/admin/ui'
import { requireUser } from '@/lib/auth'

export const metadata: Metadata = { title: 'Your account' }

export default async function AccountPage() {
  const user = await requireUser()
  return (
    <>
      <PageHeader
        eyebrow="Account"
        title={user.name}
        description={
          <span className="flex items-center gap-3">
            <Badge tone={user.role}>{user.role}</Badge> {user.email}
          </span>
        }
      />
      <AccountForms name={user.name} email={user.email} />
    </>
  )
}
