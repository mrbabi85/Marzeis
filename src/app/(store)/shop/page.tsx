import type { Metadata } from 'next'
import { JsonLd } from '@/components/seo/json-ld'
import { PageHero } from '@/components/store/page-hero'
import { ShopExplorer } from '@/components/store/shop-explorer'
import { getCatalog, getCategories } from '@/lib/queries'
import { breadcrumbLd, itemListLd } from '@/lib/seo'

export const revalidate = 60

export const metadata: Metadata = {
  title: 'Shop the Collection — Luxury Bedding, Perfume & Chai',
  description:
    'Shop the full Marzeis collection: mulberry silk pillowcases, Egyptian cotton sateen duvet sets, stonewashed linen, extraits de parfum, eaux de parfum, home fragrance and chai blends. Delivered across Nigeria.',
  alternates: { canonical: '/shop' },
}

export default async function ShopPage() {
  const [catalog, categories] = await Promise.all([getCatalog(), getCategories()])
  const withProducts = categories.filter((c) => catalog.some((p) => p.category?.slug === c.slug))

  return (
    <>
      <JsonLd
        data={[
          itemListLd('The Marzeis collection', catalog),
          breadcrumbLd([
            { name: 'Home', path: '/' },
            { name: 'Shop', path: '/shop' },
          ]),
        ]}
      />
      <PageHero
        eyebrow="The Collection"
        title={'Everything\n*Marzeis*'}
        description="Bedding engineered for deeper sleep, fragrances built in three movements and chai steeped slowly — every piece in one place."
        image="/seed/editorial-purple-fold.jpg"
        crumbs={[
          { name: 'Home', href: '/' },
          { name: 'Shop', href: '/shop' },
        ]}
        meta={<span className="eyebrow text-silver-600">{catalog.length} pieces</span>}
      />
      <section className="bg-pearl pt-10 pb-28 md:pt-14">
        <div className="shell">
          <ShopExplorer products={catalog} categories={withProducts.map((c) => ({ name: c.name, slug: c.slug, department: c.department }))} />
        </div>
      </section>
    </>
  )
}
