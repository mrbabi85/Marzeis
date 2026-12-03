import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { FaqEditor, PageEditor } from '@/components/admin/page-editors'
import { PageHeader } from '@/components/admin/ui'
import { IconArrowLeft } from '@/components/ui/icons'
import { requireUser } from '@/lib/auth'
import { getFaq, getPage } from '@/lib/content'
import { PAGE_KEYS, type PageKey } from '@/lib/content-defaults'

export const metadata: Metadata = { title: 'Edit page' }

type Params = { params: Promise<{ key: string }> }

export default async function EditPage({ params }: Params) {
  await requireUser()
  const { key } = await params

  if (key === 'faq') {
    const faq = await getFaq()
    return (
      <>
        <Link href="/admin/pages" className="micro mb-6 inline-flex items-center gap-2 text-silver-600 hover:text-body">
          <IconArrowLeft size={14} /> Pages
        </Link>
        <PageHeader eyebrow="Editing" title="FAQ" />
        <FaqEditor initial={faq} />
      </>
    )
  }

  if (!PAGE_KEYS.includes(key as PageKey)) notFound()
  const page = await getPage(key as PageKey)
  return (
    <>
      <Link href="/admin/pages" className="micro mb-6 inline-flex items-center gap-2 text-silver-600 hover:text-body">
        <IconArrowLeft size={14} /> Pages
      </Link>
      <PageHeader eyebrow="Editing" title={page.title} />
      <PageEditor pageKey={key} initial={page} path={`/${key}`} />
    </>
  )
}
