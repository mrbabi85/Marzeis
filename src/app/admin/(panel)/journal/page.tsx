import type { Metadata } from 'next'
import Link from 'next/link'
import { desc } from 'drizzle-orm'
import { Card, Empty, PageHeader, StatusBadge } from '@/components/admin/ui'
import { IconPlus } from '@/components/ui/icons'
import { db } from '@/db'
import { posts } from '@/db/schema'
import { requireUser } from '@/lib/auth'
import { formatDate } from '@/lib/utils'

export const metadata: Metadata = { title: 'Journal' }

export default async function JournalAdmin() {
  await requireUser()
  const rows = await db.select().from(posts).orderBy(desc(posts.updatedAt))

  return (
    <>
      <PageHeader
        eyebrow="Content"
        title="Journal"
        description="Guides and stories that build trust and bring visitors from search. Each published story joins the sitemap and RSS feed automatically."
        actions={
          <Link href="/admin/journal/new" className="btn btn-gloss btn-sm">
            <IconPlus size={15} />
            <span>New story</span>
          </Link>
        }
      />
      <Card bodyClassName="p-0">
        {rows.length === 0 ? (
          <Empty title="No stories yet" text="Write your first guide — care tips, scent rituals, behind the scenes." />
        ) : (
          <ul className="divide-y divide-body/[0.07]">
            {rows.map((p) => (
              <li key={p.id}>
                <Link href={`/admin/journal/${p.id}`} className="flex items-center gap-4 px-5 py-4 transition hover:bg-body/[0.02] md:px-6">
                  <span className="h-14 w-20 shrink-0 overflow-hidden rounded-xl bg-body/[0.045] ring-1 ring-body/10">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {p.coverUrl && <img src={p.coverUrl} alt="" className="h-full w-full object-cover" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{p.title}</span>
                    <span className="block truncate text-xs text-silver-600">{p.excerpt}</span>
                  </span>
                  <span className="hidden text-xs text-silver-600 sm:block">{p.publishedAt ? formatDate(p.publishedAt) : 'Not published'}</span>
                  <StatusBadge status={p.status} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  )
}
