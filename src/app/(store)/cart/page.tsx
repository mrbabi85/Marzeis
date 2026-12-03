import type { Metadata } from 'next'
import { Carousel } from '@/components/store/carousel'
import { CartView } from '@/components/store/cart-view'
import { ProductCard } from '@/components/store/product-card'
import { getCatalog } from '@/lib/queries'

export const revalidate = 3600

export const metadata: Metadata = {
  title: 'Your Bag',
  robots: { index: false, follow: true },
}

export default async function CartPage() {
  const catalog = await getCatalog()
  const picks = catalog.filter((p) => p.featured && p.inStock).slice(0, 10)

  return (
    <>
      <section className="bg-pearl pt-32 pb-20 md:pt-36">
        <div className="shell">
          <p className="eyebrow text-plum-600">Your selection</p>
          <h1 className="font-display mt-5 text-[clamp(2.8rem,7vw,5.6rem)] leading-[0.92] tracking-[-0.03em]">
            Your <em className="text-amethyst-deep pr-2">bag</em>
          </h1>
          <div className="mt-12">
            <CartView />
          </div>
        </div>
      </section>
      {picks.length > 0 && (
        <section className="bg-pearl pb-24">
          <div className="shell">
            <h2 className="font-display text-[clamp(2rem,4vw,3.2rem)] leading-none">Complete the ritual</h2>
          </div>
          <div className="mt-10">
            <Carousel label="Recommended pieces">
              {picks.map((p) => (
                <ProductCard key={p.id} product={p} sizes="(min-width: 1280px) 24vw, (min-width: 640px) 45vw, 78vw" />
              ))}
            </Carousel>
          </div>
        </section>
      )}
    </>
  )
}
