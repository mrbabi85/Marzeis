import { getCatalog } from '@/lib/queries'
import type { SearchItem } from '@/lib/search'

export const revalidate = 300

export async function GET() {
  const catalog = await getCatalog()
  const items: SearchItem[] = catalog.map((p) => ({
    name: p.name,
    slug: p.slug,
    tagline: p.tagline,
    department: p.department,
    category: p.category?.name ?? null,
    fromPrice: p.fromPrice,
    hasVariants: p.hasVariants,
    image: p.media.find((m) => m.type === 'image')?.url ?? null,
    keywords: p.keywords,
    featured: p.featured,
  }))
  return Response.json(items)
}
