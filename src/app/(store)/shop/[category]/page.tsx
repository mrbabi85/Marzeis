import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { JsonLd } from '@/components/seo/json-ld'
import { PageHero } from '@/components/store/page-hero'
import { ShopExplorer } from '@/components/store/shop-explorer'
import { getHomeContent } from '@/lib/content'
import type { Category } from '@/db/schema'
import { getCatalog, getCategories } from '@/lib/queries'
import { breadcrumbLd, itemListLd } from '@/lib/seo'

export const revalidate = 3600
export const dynamicParams = true

type Params = { params: Promise<{ category: string }> }

const DEPARTMENTS = {
  bedding: {
    title: 'The Bedding\n*Atelier*',
    name: 'Bedding',
    seoTitle: 'Luxury Bedding — Silk Pillowcases, Sateen Duvet Sets & Linen',
    description:
      'Mulberry silk pillowcases, 800-thread-count Egyptian cotton sateen, hand-pleated percale and stonewashed linen — luxury bedding engineered for deeper sleep in warm climates.',
  },
  perfume: {
    title: 'The Perfume\n*Library*',
    name: 'Perfume',
    seoTitle: 'Luxury Perfume — Extraits de Parfum, Eaux de Parfum & Home Fragrance',
    description:
      'Extraits and eaux de parfum composed in three movements, plus pillow mists and reed diffusers for the home. Long-lasting luxury fragrance delivered across Nigeria.',
  },
} as const

type Dept = keyof typeof DEPARTMENTS
type Target =
  | { kind: 'department'; department: Dept; category: null }
  | { kind: 'category'; department: Dept; category: Category }

async function resolve(slug: string): Promise<Target | null> {
  if (slug === 'bedding' || slug === 'perfume') return { kind: 'department', department: slug, category: null }
  const categories = await getCategories()
  const category = categories.find((c) => c.slug === slug)
  return category ? { kind: 'category', department: category.department, category } : null
}

export async function generateStaticParams() {
  const categories = await getCategories()
  return [{ category: 'bedding' }, { category: 'perfume' }, ...categories.map((c) => ({ category: c.slug }))]
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { category: slug } = await params
  const target = await resolve(slug)
  if (!target) return { title: 'Not found', robots: { index: false } }
  if (target.kind === 'department') {
    const d = DEPARTMENTS[target.department]
    return { title: d.seoTitle, description: d.description, alternates: { canonical: `/shop/${slug}` } }
  }
  const c = target.category!
  return {
    title: `${c.name} — ${target.department === 'bedding' ? 'Luxury Bedding' : 'Luxury Fragrance'}`,
    description: c.description || DEPARTMENTS[target.department].description,
    alternates: { canonical: `/shop/${slug}` },
    openGraph: c.imageUrl ? { images: [{ url: c.imageUrl }] } : undefined,
  }
}

export default async function CategoryPage({ params }: Params) {
  const { category: slug } = await params
  const target = await resolve(slug)
  if (!target) notFound()

  const [catalog, categories, home] = await Promise.all([getCatalog(), getCategories(), getHomeContent()])
  const inDepartment = catalog.filter((p) => p.department === target.department)
  const products = target.category ? inDepartment.filter((p) => p.category?.slug === target.category!.slug) : inDepartment
  const deptCategories = categories.filter((c) => c.department === target.department && catalog.some((p) => p.category?.slug === c.slug))
  const dept = DEPARTMENTS[target.department]

  const title = target.category ? target.category.name : dept.title
  const description = target.category?.description || (target.department === 'bedding' ? home.worlds.bedding.text : home.worlds.perfume.text)
  const image = target.category?.imageUrl ?? (target.department === 'bedding' ? home.worlds.bedding.image : '/seed/editorial-perfume.jpg')

  const crumbs = [
    { name: 'Home', path: '/' },
    { name: 'Shop', path: '/shop' },
    { name: dept.name, path: `/shop/${target.department}` },
    ...(target.category ? [{ name: target.category.name, path: `/shop/${target.category.slug}` }] : []),
  ]

  return (
    <>
      <JsonLd data={[itemListLd(target.category?.name ?? dept.name, products), breadcrumbLd(crumbs)]} />
      <PageHero
        eyebrow={target.category ? dept.name : `${products.length} pieces`}
        title={title}
        description={description}
        image={image}
        crumbs={crumbs.map((c) => ({ name: c.name, href: c.path }))}
        meta={<span className="eyebrow text-silver-600">{products.length} pieces</span>}
      />
      <section className="bg-pearl pt-10 pb-28 md:pt-14">
        <div className="shell">
          <ShopExplorer
            key={slug}
            products={inDepartment}
            categories={deptCategories.map((c) => ({ name: c.name, slug: c.slug, department: c.department }))}
            department={target.department}
            category={target.category?.slug ?? null}
            lockDepartment
          />
        </div>
      </section>
    </>
  )
}
