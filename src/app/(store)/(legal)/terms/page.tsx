import type { Metadata } from 'next'
import { ProsePage } from '@/components/store/prose-page'
import { getPage } from '@/lib/content'
import { extractHeadings, renderMarkdown } from '@/lib/markdown'

export const revalidate = 3600

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPage('terms')
  return { title: page.title, description: page.seoDescription, alternates: { canonical: '/terms' } }
}

export default async function TermsPage() {
  const page = await getPage('terms')
  return <ProsePage eyebrow="Legal" title={page.title} intro={page.intro} html={renderMarkdown(page.body)} headings={extractHeadings(page.body)} />
}
