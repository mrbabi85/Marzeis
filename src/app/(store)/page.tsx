import type { CSSProperties } from 'react'
import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { Mark } from '@/components/brand/logo'
import { JsonLd } from '@/components/seo/json-ld'
import { Carousel } from '@/components/store/carousel'
import { Hero } from '@/components/store/hero'
import { Marquee } from '@/components/store/marquee'
import { ProductCard } from '@/components/store/product-card'
import { ScentLibrary } from '@/components/store/scent-library'
import { ScrollWords } from '@/components/store/scroll-words'
import { SectionHeading } from '@/components/store/section-heading'
import { IconArrowRight, IconArrowUpRight, IconGift, IconShield, IconTruck, IconWhatsApp } from '@/components/ui/icons'
import { RevealLines } from '@/components/ui/rich'
import { getHero, getHomeContent, getSettings } from '@/lib/content'
import { getCatalog, getPublishedPosts } from '@/lib/queries'
import { organizationLd, websiteLd } from '@/lib/seo'
import { formatDate, pad2 } from '@/lib/utils'

export const revalidate = 60

export const metadata: Metadata = {
  alternates: { canonical: '/' },
}

const PROMISE_ICONS = [IconShield, IconTruck, IconWhatsApp, IconGift]

export default async function HomePage() {
  const [hero, home, settings, catalog, posts] = await Promise.all([getHero(), getHomeContent(), getSettings(), getCatalog(), getPublishedPosts()])
  const currency = settings.currency

  const featured = catalog.filter((p) => p.featured)
  const featuredList = (featured.length >= 4 ? featured : [...featured, ...catalog.filter((p) => !p.featured)]).slice(0, 10)
  const heroProduct = catalog.find((p) => p.slug === hero.featuredProductSlug) ?? featured[0] ?? null
  const perfumes = catalog.filter((p) => p.department === 'perfume' && p.notes && p.category?.slug !== 'home-fragrance').slice(0, 6)
  const newest = catalog.filter((p) => p.isNew)
  const arrivals = (newest.length >= 4 ? newest : [...newest, ...[...catalog].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).filter((p) => !p.isNew)]).slice(0, 4)
  const counts = {
    bedding: catalog.filter((p) => p.department === 'bedding').length,
    perfume: catalog.filter((p) => p.department === 'perfume').length,
    chai: catalog.filter((p) => p.department === 'chai').length,
  }
  const chai = home.worlds.chai

  return (
    <>
      <JsonLd data={[organizationLd(settings), websiteLd()]} />
      <Hero hero={hero} featured={heroProduct} currency={currency} />

      {/* 01 — Featured carousel */}
      <section id="featured" className="bg-pearl pt-24 pb-24 md:pt-32 md:pb-32">
        <div className="shell">
          <SectionHeading
            index="01"
            eyebrow={home.featured.eyebrow}
            title={home.featured.title}
            subtitle={home.featured.subtitle}
            action={
              <Link href="/shop" className="btn btn-chrome">
                <span>View the collection</span>
                <IconArrowRight size={15} />
              </Link>
            }
          />
        </div>
        <div className="mt-12 md:mt-16">
          <Carousel label="Featured pieces">
            {featuredList.map((p, i) => (
              <ProductCard key={p.id} product={p} index={i} priority={i < 2} sizes="(min-width: 1280px) 24vw, (min-width: 640px) 45vw, 78vw" />
            ))}
          </Carousel>
        </div>
      </section>

      <Marquee items={home.marquee} />

      {/* 02 — Three houses: bedding and perfume side by side, chai beneath */}
      <section className="bg-pearl py-24 md:py-32">
        <div className="shell">
          <SectionHeading index="02" eyebrow="Three houses, one ritual" title={'Sleep in silk, wake in *scent*,\nlinger over chai.'} />
          <div className="mt-12 grid gap-4 md:mt-16 md:grid-cols-2 md:gap-5">
            {(['bedding', 'perfume'] as const).map((key, i) => {
              const panel = home.worlds[key]
              return (
                <Link
                  key={key}
                  href={panel.cta.href}
                  data-reveal
                  style={{ '--d': `${i * 120}ms` } as CSSProperties}
                  className="group frame-plum relative block aspect-[4/5] overflow-hidden rounded-[2rem] bg-pearl-2 md:aspect-[5/6]"
                >
                  <Image
                    src={panel.image}
                    alt=""
                    fill
                    sizes="(min-width: 768px) 50vw, 100vw"
                    className="object-cover transition-transform duration-[2s] ease-[var(--ease-expo)] group-hover:scale-[1.05]"
                  />
                  <span className="glass-silver absolute top-5 left-5 rounded-full px-3.5 py-1.5 text-[0.62rem] tracking-[0.18em] text-body uppercase md:top-7 md:left-7">
                    ({pad2(i + 1)}) · {counts[key]} pieces
                  </span>
                  <span className="glass-silver absolute inset-x-4 bottom-4 rounded-[1.5rem] p-6 text-body md:inset-x-6 md:bottom-6 md:p-8">
                    <span className="font-display block text-[clamp(2rem,3.6vw,3.4rem)] leading-[0.95]">
                      <span className="text-chrome-dark">{panel.title}</span>
                    </span>
                    <span className="mt-3 block max-w-md text-[0.92rem] leading-relaxed text-muted">{panel.text}</span>
                    <span className="btn btn-chrome btn-sm mt-5">
                      <span>{panel.cta.label}</span>
                      <IconArrowUpRight size={14} className="transition-transform duration-500 group-hover:rotate-45" />
                    </span>
                  </span>
                </Link>
              )
            })}
            <Link
              href={chai.cta.href}
              data-reveal
              style={{ '--d': '240ms' } as CSSProperties}
              className="group panel-silver frame-plum relative grid overflow-hidden rounded-[2rem] md:col-span-2 md:grid-cols-[1.15fr_0.85fr]"
            >
              <span className="flex flex-col justify-center p-7 md:p-12">
                <span className="eyebrow text-plum-600">
                  ({pad2(3)}) · {counts.chai ? `${counts.chai} pieces` : 'Coming soon'}
                </span>
                <span className="font-display mt-5 block text-[clamp(2rem,3.6vw,3.4rem)] leading-[0.95]">
                  <span className="text-chrome-dark">{chai.title}</span>
                </span>
                <span className="mt-3 block max-w-md text-[0.92rem] leading-relaxed text-muted">{chai.text}</span>
                <span className="btn btn-chrome btn-sm mt-6 self-start">
                  <span>{counts.chai ? chai.cta.label : 'Be the first to know'}</span>
                  <IconArrowUpRight size={14} className="transition-transform duration-500 group-hover:rotate-45" />
                </span>
              </span>
              {chai.image ? (
                <span className="relative block min-h-64 overflow-hidden">
                  <Image
                    src={chai.image}
                    alt=""
                    fill
                    sizes="(min-width: 768px) 40vw, 100vw"
                    className="object-cover transition-transform duration-[2s] ease-[var(--ease-expo)] group-hover:scale-[1.05]"
                  />
                </span>
              ) : (
                <span className="relative hidden place-items-center p-12 md:grid">
                  <Mark tone="ink" className="h-36 w-auto opacity-90 transition-transform duration-[1.6s] ease-[var(--ease-expo)] group-hover:scale-105" />
                </span>
              )}
            </Link>
          </div>
        </div>
      </section>

      {/* Manifesto */}
      <section className="relative overflow-hidden bg-pearl pt-8 pb-28 md:pb-40">
        <div className="shell max-w-5xl text-center">
          <div data-reveal>
            <Mark tone="ink" className="mx-auto h-16 w-auto" />
          </div>
          <p data-reveal className="eyebrow mt-9 text-plum-600">
            {home.manifesto.eyebrow}
          </p>
          <ScrollWords
            text={home.manifesto.statement}
            className="font-display mx-auto mt-8 max-w-4xl text-[clamp(1.9rem,4.3vw,3.7rem)] leading-[1.14] tracking-[-0.02em] text-body"
          />
        </div>
      </section>

      {/* 03 — Scent library */}
      {perfumes.length > 0 && (
        <section className="bg-pearl pb-24 md:pb-32">
          <div className="shell">
            <div className="panel-silver frame-plum relative overflow-hidden rounded-[2rem] px-5 py-14 md:rounded-[2.75rem] md:px-12 md:py-20 xl:px-16">
              <SectionHeading index="03" eyebrow={home.scentLibrary.eyebrow} title={home.scentLibrary.title} subtitle={home.scentLibrary.text} />
              <ScentLibrary perfumes={perfumes} currency={currency} />
            </div>
          </div>
        </section>
      )}

      {/* 04 — Materials */}
      <section className="bg-pearl pb-24 md:pb-36">
        <div className="shell">
          <SectionHeading index="04" eyebrow={home.materials.eyebrow} title={home.materials.title} />
          <div className="mt-12 grid gap-10 md:mt-16 md:grid-cols-3 md:gap-6">
            {home.materials.items.map((m, i) => (
              <article key={m.name} data-reveal style={{ '--d': `${i * 120}ms` } as CSSProperties} className="group">
                <div className="viewfinder frame-plum relative aspect-[3/4] overflow-hidden rounded-[1.6rem] bg-pearl-2 text-white">
                  <Image
                    src={m.image}
                    alt={m.name}
                    fill
                    sizes="(min-width: 768px) 33vw, 100vw"
                    className="object-cover transition-transform duration-[2s] ease-[var(--ease-expo)] group-hover:scale-[1.06]"
                  />
                  <span className="glass-silver absolute top-4 left-4 rounded-full px-3 py-1.5 text-[0.6rem] tracking-[0.18em] text-body uppercase">{m.spec}</span>
                  <span className="glass-silver micro absolute right-4 bottom-4 rounded-full px-2.5 py-1 text-body">N°{pad2(i + 1)}</span>
                </div>
                <h3 className="font-display mt-6 text-[2rem] leading-tight">{m.name}</h3>
                <p className="mt-2 max-w-sm leading-relaxed text-muted">{m.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 05 — New arrivals */}
      {arrivals.length > 0 && (
        <section className="bg-pearl pb-24 md:pb-36">
          <div className="shell">
            <SectionHeading
              index="05"
              eyebrow="Just arrived"
              title="New to the *atelier*"
              action={
                <Link href="/shop?sort=new" className="btn btn-chrome">
                  <span>Shop new in</span>
                  <IconArrowRight size={15} />
                </Link>
              }
            />
            <div className="mt-12 grid grid-cols-2 gap-x-4 gap-y-12 md:mt-16 md:gap-x-6 lg:grid-cols-4">
              {arrivals.map((p, i) => (
                <div key={p.id} data-reveal style={{ '--d': `${i * 90}ms` } as CSSProperties}>
                  <ProductCard product={p} sizes="(min-width: 1024px) 25vw, 50vw" />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Story */}
      <section className="bg-pearl pb-24 md:pb-36">
        <div className="shell">
          <div className="panel-silver frame-plum grid items-center gap-12 overflow-hidden rounded-[2rem] p-5 md:grid-cols-[1fr_1fr] md:gap-16 md:rounded-[2.75rem] md:p-8">
            <div data-reveal="scale" className="relative aspect-[4/5] overflow-hidden rounded-[1.5rem] bg-pearl-2 md:aspect-[5/6]">
              <Image src={home.story.image} alt="" fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
              <div className="glass-silver absolute bottom-5 left-5 flex items-center gap-3 rounded-full py-2 pr-4 pl-2.5 text-body">
                <Mark tone="ink" className="h-7 w-auto" />
                <span className="eyebrow">Est. Abuja</span>
              </div>
            </div>
            <div className="px-2 pb-6 md:px-4 md:pb-0">
              <p data-reveal className="eyebrow flex items-center gap-3 text-plum-600">
                <span className="h-px w-8 bg-plum-600/40" />
                {home.story.eyebrow}
              </p>
              <h2 className="em-amethyst font-display mt-6 text-[clamp(2.4rem,5vw,4.4rem)] leading-[0.98] tracking-[-0.025em]">
                <RevealLines text={home.story.title} />
              </h2>
              <p data-reveal className="mt-7 max-w-lg text-[1.02rem] leading-[1.8] text-muted">
                {home.story.body}
              </p>
              <Link data-reveal href={home.story.cta.href} className="btn btn-gloss mt-9">
                <span>{home.story.cta.label}</span>
                <IconArrowRight size={15} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Promises */}
      <section className="bg-pearl">
        <div className="rule-plum opacity-60" />
        <div className="shell grid grid-cols-1 divide-y divide-mist sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
          {home.promises.map((promise, i) => {
            const Icon = PROMISE_ICONS[i % PROMISE_ICONS.length]
            return (
              <div key={promise.title} data-reveal style={{ '--d': `${i * 80}ms` } as CSSProperties} className="flex gap-4 py-8 sm:px-2 lg:px-8">
                <span className="frame-plum grid size-11 shrink-0 place-items-center rounded-full bg-white text-plum-700 shadow-[inset_0_1px_0_#fff,0_8px_20px_-10px_rgba(72,40,120,0.4)]">
                  <Icon size={19} />
                </span>
                <div>
                  <p className="font-display text-xl">{promise.title}</p>
                  <p className="mt-1 text-sm leading-relaxed text-muted">{promise.text}</p>
                </div>
              </div>
            )
          })}
        </div>
        <div className="rule-plum opacity-60" />
      </section>

      {/* 06 — Journal */}
      {posts.length > 0 && (
        <section className="bg-pearl py-24 md:py-36">
          <div className="shell">
            <SectionHeading
              index="06"
              eyebrow="The Journal"
              title="Notes on the *art of rest*"
              action={
                <Link href="/journal" className="btn btn-chrome">
                  <span>All stories</span>
                  <IconArrowRight size={15} />
                </Link>
              }
            />
            <div className="mt-12 grid gap-10 md:mt-16 md:grid-cols-3 md:gap-6">
              {posts.slice(0, 3).map((post, i) => (
                <Link key={post.id} href={`/journal/${post.slug}`} data-reveal style={{ '--d': `${i * 110}ms` } as CSSProperties} className="group block">
                  <span className="frame-plum relative block aspect-[4/3] overflow-hidden rounded-[1.5rem] bg-pearl-2">
                    {post.coverUrl && (
                      <Image
                        src={post.coverUrl}
                        alt=""
                        fill
                        sizes="(min-width: 768px) 33vw, 100vw"
                        className="object-cover transition-transform duration-[1.8s] ease-[var(--ease-expo)] group-hover:scale-105"
                      />
                    )}
                  </span>
                  <span className="micro mt-5 block text-muted">{formatDate(post.publishedAt)}</span>
                  <span className="font-display mt-2 block text-[1.7rem] leading-tight">
                    <span className="link-underline">{post.title}</span>
                  </span>
                  <span className="mt-2 line-clamp-2 block text-sm leading-relaxed text-muted">{post.excerpt}</span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  )
}
