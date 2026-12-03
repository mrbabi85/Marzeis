import type { Metadata } from 'next'
import { desc } from 'drizzle-orm'
import { DiscountManager } from '@/components/admin/discount-manager'
import { PageHeader } from '@/components/admin/ui'
import { db } from '@/db'
import { discountCodes } from '@/db/schema'
import { requireUser } from '@/lib/auth'
import { getSettings } from '@/lib/content'

export const metadata: Metadata = { title: 'Discount codes' }

const lagosDay = (d: Date | null) => (d ? d.toLocaleDateString('en-CA', { timeZone: 'Africa/Lagos' }) : null)

export default async function DiscountsPage() {
  await requireUser(['admin'])
  const [rows, settings] = await Promise.all([db.select().from(discountCodes).orderBy(desc(discountCodes.createdAt)), getSettings()])

  return (
    <>
      <PageHeader
        eyebrow="Customers"
        title="Discount codes"
        description="Create codes customers can enter at checkout — a percentage off, a fixed amount off, or free delivery. A code counts as used once its order is paid."
      />
      <DiscountManager
        currency={settings.currency}
        rows={rows.map((r) => ({
          id: r.id,
          code: r.code,
          description: r.description,
          type: r.type,
          value: r.value,
          minSubtotal: r.minSubtotal,
          maxUses: r.maxUses,
          usedCount: r.usedCount,
          startsOn: lagosDay(r.startsAt),
          endsOn: lagosDay(r.endsAt),
          active: r.active,
        }))}
      />
    </>
  )
}
