import type { CSSProperties } from 'react'
import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { Mark } from '@/components/brand/logo'
import { PageHero } from '@/components/store/page-hero'
import { IconArrowRight } from '@/components/ui/icons'
import { getHomeContent, getPage } from '@/lib/content'
import { renderMarkdown } from '@/lib/markdown'
import { pad2 } from '@/lib/utils'

export const revalidate = 60

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPage('about')
  return { title: page.title, description: page.seoDescription, alternates: { canonical: '/about' } }
}

export default async function AboutPage() {
  const [page, home] = await Promise.all([getPage('about'), getHomeContent()])
  // Split the story at each "## heading" into alternating editorial chapters.
  const chapters = page.body
    .split(/\n(?=##\s)/)
    .map((chunk) => chunk.trim())
    .filter(Boolean)
  const images = ['/seed/editorial-story.jpg', '/seed/material-silk.jpg', '/seed/editorial-perfume.jpg', '/seed/editorial-bedroom.jpg']
  // There is no chai photography yet, so a chai chapter gets the emblem on silver instead of a borrowed photo.
  let photo = 0
  const visuals = chapters.map((chapter) => (/^##[^\n]*\bchai\b/i.test(chapter) ? null : images[photo++ % images.length]))

  return (
    <>
      <PageHero
        eyebrow="Our story"
        title={page.title}
        description={page.intro}
        image="/seed/material-silk.jpg"
        crumbs={[
          { name: 'Home', href: '/' },
          { name: 'Our Story', href: '/about' },
        ]}
      />
      <section className="bg-pearl py-20 md:py-28">
        <div className="shell space-y-24 md:space-y-36">
          {chapters.map((chapter, i) => (
            <article key={i} className="grid items-center gap-10 md:grid-cols-2 md:gap-20">
              {visuals[i] ? (
                <div data-reveal="scale" className={`viewfinder frame-plum relative aspect-[4/5] overflow-hidden rounded-[2rem] bg-pearl-2 text-white ${i % 2 ? 'md:order-2' : ''}`}>
                  <Image src={visuals[i]} alt="" fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
                  <span className="vf tl" />
                  <span className="vf br" />
                  <span className="glass-silver micro absolute bottom-5 left-5 rounded-full px-3 py-1.5 text-body">Chapter {pad2(i + 1)}</span>
                </div>
              ) : (
                <div data-reveal="scale" className={`panel-silver frame-plum relative grid aspect-[4/5] place-items-center overflow-hidden rounded-[2rem] ${i % 2 ? 'md:order-2' : ''}`}>
                  <Mark tone="ink" className="h-32 w-auto md:h-40" />
                  <span className="glass-silver micro absolute bottom-5 left-5 rounded-full px-3 py-1.5 text-body">Chapter {pad2(i + 1)}</span>
                </div>
              )}
              <div data-reveal style={{ '--d': '120ms' } as CSSProperties} className="prose-mz max-w-xl [&>h2:first-child]:mt-0" dangerouslySetInnerHTML={{ __html: renderMarkdown(chapter) }} />
            </article>
          ))}
        </div>
      </section>
      <section className="bg-pearl pb-28 md:pb-36">
        <div className="shell">
          <div className="panel-silver frame-plum relative isolate overflow-hidden rounded-[2.4rem] px-8 py-16 text-center md:px-16 md:py-24">
            <Mark tone="ink" className="mx-auto h-16 w-auto" />
            <p className="font-display mx-auto mt-8 max-w-3xl text-[clamp(1.8rem,4vw,3.2rem)] leading-[1.15]">
              <span className="text-chrome-dark">{home.manifesto.statement}</span>
            </p>
            <div className="mt-10 flex flex-wrap justify-center gap-3">
              <Link href="/shop/bedding" className="btn btn-gloss">
                <span>Discover bedding</span>
                <IconArrowRight size={15} />
              </Link>
              <Link href="/shop/perfume" className="btn btn-chrome">
                <span>Discover perfume</span>
              </Link>
              <Link href="/shop/chai" className="btn btn-chrome">
                <span>Discover chai</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
