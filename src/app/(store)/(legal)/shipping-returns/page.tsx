import type { Metadata } from 'next'
import Link from 'next/link'
import { ProsePage } from '@/components/store/prose-page'
import { IconArrowRight } from '@/components/ui/icons'
import { getPage } from '@/lib/content'
import { extractHeadings, renderMarkdown } from '@/lib/markdown'

export const revalidate = 3600

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPage('shipping-returns')
  return { title: page.title, description: page.seoDescription, alternates: { canonical: '/shipping-returns' } }
}

export default async function ShippingPage() {
  const page = await getPage('shipping-returns')
  return (
    <ProsePage eyebrow="Customer care" title={page.title} intro={page.intro} html={renderMarkdown(page.body)} headings={extractHeadings(page.body)}>
      <div className="mt-14 flex flex-wrap gap-3">
        <Link href="/track-order" className="btn btn-gloss">
          <span>Track an order</span>
          <IconArrowRight size={15} />
        </Link>
        <Link href="/contact" className="btn btn-outline">
          <span>Contact the concierge</span>
        </Link>
      </div>
    </ProsePage>
  )
}
