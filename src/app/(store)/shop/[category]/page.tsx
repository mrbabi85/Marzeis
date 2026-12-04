import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { Mark } from '@/components/brand/logo'
import { JsonLd } from '@/components/seo/json-ld'
import { PageHero } from '@/components/store/page-hero'
import { ShopExplorer } from '@/components/store/shop-explorer'
import { IconArrowRight, IconWhatsApp } from '@/components/ui/icons'
import { getHomeContent, getSettings } from '@/lib/content'
import type { Category } from '@/db/schema'
import { DEPARTMENT_KIND, DEPARTMENT_LABELS, DEPARTMENTS, isDepartment, type Department } from '@/lib/departments'
import { getCatalog, getCategories } from '@/lib/queries'
import { whatsappLink } from '@/lib/utils'
import { breadcrumbLd, itemListLd } from '@/lib/seo'

export const revalidate = 60
export const dynamicParams = true

type Params = { params: Promise<{ category: string }> }

const DEPARTMENT_PAGES: Record<Department, { title: string; name: string; seoTitle: string; description: string; fallbackImage: string | null }> = {
  bedding: {
    title: 'The Bedding\n*Atelier*',
    name: 'Bedding',
    seoTitle: 'Luxury Bedding — Silk Pillowcases, Sateen Duvet Sets & Linen',
    description:
      'Mulberry silk pillowcases, 800-thread-count Egyptian cotton sateen, hand-pleated percale and stonewashed linen — luxury bedding engineered for deeper sleep in warm climates.',
    fallbackImage: '/seed/editorial-bedding.jpg',
  },
  perfume: {
    title: 'The Perfume\n*Library*',
    name: 'Perfume',
    seoTitle: 'Luxury Perfume — Extraits de Parfum, Eaux de Parfum & Home Fragrance',
    description:
      'Extraits and eaux de parfum composed in three movements, plus pillow mists and reed diffusers for the home. Long-lasting luxury fragrance delivered across Nigeria.',
    fallbackImage: '/seed/editorial-perfume.jpg',
  },
  chai: {
    title: 'The Chai\n*Ritual*',
    name: 'Chai',
    seoTitle: 'Artisan Chai — Spiced & Loose-Leaf Chai Blends and Gift Sets',
    description:
      'Spiced and loose-leaf chai blends from the house of Marzeis, with gift sets for sharing — a slow, fragrant ritual for the quiet hours. Delivered across Nigeria.',
    fallbackImage: null,
  },
}

type Dept = Department
type Target =
  | { kind: 'department'; department: Dept; category: null }
  | { kind: 'category'; department: Dept; category: Category }

async function resolve(slug: string): Promise<Target | null> {
  if (isDepartment(slug)) return { kind: 'department', department: slug, category: null }
  const categories = await getCategories()
  const category = categories.find((c) => c.slug === slug)
  return category ? { kind: 'category', department: category.department, category } : null
}

export async function generateStaticParams() {
  const categories = await getCategories()
  return [...DEPARTMENTS.map((d) => ({ category: d })), ...categories.map((c) => ({ category: c.slug }))]
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { category: slug } = await params
  const target = await resolve(slug)
  if (!target) return { title: 'Not found', robots: { index: false } }
  if (target.kind === 'department') {
    const d = DEPARTMENT_PAGES[target.department]
    return { title: d.seoTitle, description: d.description, alternates: { canonical: `/shop/${slug}` } }
  }
  const c = target.category!
  return {
    title: `${c.name} — ${DEPARTMENT_KIND[target.department]}`,
    description: c.description || DEPARTMENT_PAGES[target.department].description,
    alternates: { canonical: `/shop/${slug}` },
    openGraph: c.imageUrl ? { images: [{ url: c.imageUrl }] } : undefined,
  }
}

export default async function CategoryPage({ params }: Params) {
  const { category: slug } = await params
  const target = await resolve(slug)
  if (!target) notFound()

  const [catalog, categories, home, settings] = await Promise.all([getCatalog(), getCategories(), getHomeContent(), getSettings()])
  const inDepartment = catalog.filter((p) => p.department === target.department)
  const products = target.category ? inDepartment.filter((p) => p.category?.slug === target.category!.slug) : inDepartment
  const deptCategories = categories.filter((c) => c.department === target.department && catalog.some((p) => p.category?.slug === c.slug))
  const dept = DEPARTMENT_PAGES[target.department]
  const world = home.worlds[target.department]
  const comingSoon = inDepartment.length === 0

  const title = target.category ? target.category.name : dept.title
  const description = target.category?.description || world.text
  // Perfume's world panel shows a product shot, so its banner uses the editorial still instead.
  const image = target.category?.imageUrl ?? (target.department === 'perfume' ? dept.fallbackImage : world.image || dept.fallbackImage)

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
        eyebrow={target.category ? dept.name : comingSoon ? 'Coming soon' : `${products.length} pieces`}
        title={title}
        description={description}
        image={image}
        crumbs={crumbs.map((c) => ({ name: c.name, href: c.path }))}
        meta={<span className="eyebrow text-silver-600">{comingSoon ? 'Arriving soon' : `${products.length} pieces`}</span>}
      />
      {comingSoon ? (
        <ComingSoon department={target.department} whatsappNumber={settings.whatsappNumber} />
      ) : (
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
      )}
    </>
  )
}

/** A department with nothing published yet: an intentional "arriving soon" panel instead of an empty grid. */
function ComingSoon({ department, whatsappNumber }: { department: Department; whatsappNumber: string }) {
  const label = DEPARTMENT_LABELS[department]
  const others = DEPARTMENTS.filter((d) => d !== department)
  return (
    <section className="bg-pearl pt-10 pb-28 md:pt-14">
      <div className="shell">
        <div data-reveal className="panel-silver frame-plum relative overflow-hidden rounded-[2rem] px-6 py-16 text-center md:rounded-[2.75rem] md:px-16 md:py-24">
          <Mark tone="ink" className="mx-auto h-14 w-auto" />
          <p className="eyebrow mt-8 text-plum-600">The {label.toLowerCase()} collection</p>
          <h2 className="font-display mx-auto mt-5 max-w-3xl text-[clamp(2.2rem,4.6vw,3.8rem)] leading-[1.02] tracking-[-0.02em]">
            <span className="text-chrome-dark">Being composed, slowly — and arriving soon.</span>
          </h2>
          <p className="mx-auto mt-6 max-w-xl leading-relaxed text-muted">
            We are taking our time with every blend. Ask our concierge to be the first to know when the {label.toLowerCase()} collection arrives — or
            explore the rest of the house in the meantime.
          </p>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            {whatsappNumber ? (
              <a
                href={whatsappLink(whatsappNumber, `Hello Marzeis — please let me know when the ${label.toLowerCase()} collection arrives.`)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-gloss"
              >
                <IconWhatsApp size={16} />
                <span>Notify me on WhatsApp</span>
              </a>
            ) : (
              <Link href="/contact" className="btn btn-gloss">
                <span>Contact the atelier</span>
                <IconArrowRight size={15} />
              </Link>
            )}
            {others.map((d) => (
              <Link key={d} href={`/shop/${d}`} className="btn btn-chrome">
                <span>Discover {DEPARTMENT_LABELS[d].toLowerCase()}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
