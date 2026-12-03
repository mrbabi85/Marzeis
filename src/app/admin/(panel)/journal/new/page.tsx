import type { Metadata } from 'next'
import Link from 'next/link'
import { PostForm } from '@/components/admin/post-form'
import { PageHeader } from '@/components/admin/ui'
import { IconArrowLeft } from '@/components/ui/icons'
import { requireUser } from '@/lib/auth'

export const metadata: Metadata = { title: 'New story' }

export default async function NewPostPage() {
  await requireUser()
  return (
    <>
      <Link href="/admin/journal" className="micro mb-6 inline-flex items-center gap-2 text-silver-600 hover:text-body">
        <IconArrowLeft size={14} /> Journal
      </Link>
      <PageHeader eyebrow="Journal" title="New story" />
      <PostForm defaultAuthor="Marzeis Atelier" />
    </>
  )
}
