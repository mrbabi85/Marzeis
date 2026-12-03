import type { CSSProperties } from 'react'
import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { PageHero } from '@/components/store/page-hero'
import { IconArrowUpRight } from '@/components/ui/icons'
import { getPublishedPosts } from '@/lib/queries'
import { formatDate } from '@/lib/utils'

export const revalidate = 3600

export const metadata: Metadata = {
  title: 'The Journal — Notes on the Art of Rest',
  description: 'Guides to mulberry silk, thread count and fragrance layering, plus rituals for better sleep — from the Marzeis atelier.',
  alternates: { canonical: '/journal', types: { 'application/rss+xml': '/feed.xml' } },
}

export default async function JournalPage() {
  const posts = await getPublishedPosts()
  const [lead, ...rest] = posts

  return (
    <>
      <PageHero
        eyebrow="The Journal"
        title={'Notes on the\n*art of rest*'}
        description="Guides, rituals and quiet obsessions — on silk, sleep and scent."
        image="/seed/journal-thread-count.jpg"
        crumbs={[
          { name: 'Home', href: '/' },
          { name: 'Journal', href: '/journal' },
        ]}
      />
      <section className="bg-pearl pt-16 pb-28 md:pt-24">
        <div className="shell">
          {!lead ? (
            <p className="py-20 text-center text-muted">Our first stories are being written.</p>
          ) : (
            <>
              <Link href={`/journal/${lead.slug}`} data-reveal className="group grid items-center gap-8 md:grid-cols-[1.2fr_1fr] md:gap-14">
                <span className="frame-plum relative block aspect-[4/3] overflow-hidden rounded-[2rem] bg-pearl-2">
                  {lead.coverUrl && (
                    <Image
                      src={lead.coverUrl}
                      alt=""
                      fill
                      loading="eager"
                      sizes="(min-width: 768px) 55vw, 100vw"
                      className="object-cover transition-transform duration-[2s] ease-[var(--ease-expo)] group-hover:scale-105"
                    />
                  )}
                </span>
                <span>
                  <span className="micro text-muted">Latest · {formatDate(lead.publishedAt)}</span>
                  <span className="font-display mt-4 block text-[clamp(2.2rem,4.5vw,3.8rem)] leading-[1]">{lead.title}</span>
                  <span className="mt-5 block max-w-md leading-relaxed text-muted">{lead.excerpt}</span>
                  <span className="btn btn-chrome btn-sm mt-8">
                    <span>Read the story</span>
                    <IconArrowUpRight size={14} />
                  </span>
                </span>
              </Link>
              {rest.length > 0 && (
                <div className="mt-20 grid gap-12 border-t border-mist pt-16 md:grid-cols-3 md:gap-6">
                  {rest.map((post, i) => (
                    <Link key={post.id} href={`/journal/${post.slug}`} data-reveal style={{ '--d': `${i * 100}ms` } as CSSProperties} className="group block">
                      <span className="relative block aspect-[4/3] overflow-hidden rounded-[1.5rem] bg-pearl-2">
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
              )}
            </>
          )}
        </div>
      </section>
    </>
  )
}
