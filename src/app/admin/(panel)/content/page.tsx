import type { Metadata } from 'next'
import { asc, eq } from 'drizzle-orm'
import { ContentEditor } from '@/components/admin/content-editor'
import { PageHeader } from '@/components/admin/ui'
import { db } from '@/db'
import { products } from '@/db/schema'
import { requireUser } from '@/lib/auth'
import { getAnnouncement, getHero, getHomeContent } from '@/lib/content'

export const metadata: Metadata = { title: 'Homepage' }

export default async function ContentPage() {
  await requireUser()
  const [hero, announcement, home, list] = await Promise.all([
    getHero(),
    getAnnouncement(),
    getHomeContent(),
    db.select({ slug: products.slug, name: products.name }).from(products).where(eq(products.status, 'published')).orderBy(asc(products.name)),
  ])
  return (
    <>
      <PageHeader eyebrow="Content" title="Homepage" description="Edit the hero, announcement bar and every homepage section. Publishing updates the live site instantly." />
      <ContentEditor hero={hero} announcement={announcement} home={home} products={list} />
    </>
  )
}
