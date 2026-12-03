import type { Metadata } from 'next'
import Link from 'next/link'
import { inArray } from 'drizzle-orm'
import { PageHeader } from '@/components/admin/ui'
import { IconArrowRight, IconFile } from '@/components/ui/icons'
import { db } from '@/db'
import { contentBlocks } from '@/db/schema'
import { requireUser } from '@/lib/auth'
import { getFaq, getPage } from '@/lib/content'
import { PAGE_KEYS } from '@/lib/content-defaults'
import { formatDateTime } from '@/lib/utils'

export const metadata: Metadata = { title: 'Pages & FAQ' }

const PATHS: Record<string, string> = { about: '/about', 'shipping-returns': '/shipping-returns', privacy: '/privacy', terms: '/terms', contact: '/contact', faq: '/faq' }

export default async function PagesIndex() {
  await requireUser()
  const keys = [...PAGE_KEYS, 'faq'] as const
  const [edits, faq, ...pages] = await Promise.all([
    db.select({ key: contentBlocks.key, updatedAt: contentBlocks.updatedAt }).from(contentBlocks).where(inArray(contentBlocks.key, keys.map((k) => `page:${k}`))),
    getFaq(),
    ...PAGE_KEYS.map((k) => getPage(k)),
  ])
  const updated = new Map(edits.map((e) => [e.key, e.updatedAt]))
  const cards = [
    ...PAGE_KEYS.map((k, i) => ({ key: k, title: pages[i].title, intro: pages[i].intro })),
    { key: 'faq', title: faq.title, intro: `${faq.items.length} questions` },
  ]

  return (
    <>
      <PageHeader eyebrow="Content" title="Pages & FAQ" description="Your story, policies and answers. Written in Markdown with a live preview." />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {cards.map((c) => {
          const at = updated.get(`page:${c.key}`)
          return (
            <Link key={c.key} href={`/admin/pages/${c.key}`} className="a-card group flex flex-col p-6 transition hover:bg-body/[0.04]">
              <span className="grid size-10 place-items-center rounded-xl bg-body/[0.045] text-plum-700">
                <IconFile size={18} />
              </span>
              <p className="font-display mt-5 text-2xl">{c.title}</p>
              <p className="mt-1 line-clamp-2 text-sm text-silver-700">{c.intro}</p>
              <div className="mt-auto flex items-center justify-between pt-6 text-xs text-silver-600">
                <span>
                  {PATHS[c.key]} · {at ? `Edited ${formatDateTime(at)}` : 'Original copy'}
                </span>
                <IconArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
              </div>
            </Link>
          )
        })}
      </div>
    </>
  )
}
