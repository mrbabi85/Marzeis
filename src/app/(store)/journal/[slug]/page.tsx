import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Mark } from '@/components/brand/logo'
import { JsonLd } from '@/components/seo/json-ld'
import { IconArrowLeft, IconArrowUpRight } from '@/components/ui/icons'
import { renderMarkdown } from '@/lib/markdown'
import { getPostBySlug, getPublishedPosts } from '@/lib/queries'
import { articleLd, breadcrumbLd } from '@/lib/seo'
import { formatDate, plainText } from '@/lib/utils'

export const revalidate = 3600
export const dynamicParams = true

type Params = { params: Promise<{ slug: string }> }

export async function generateStaticParams() {
  const posts = await getPublishedPosts()
  return posts.map((p) => ({ slug: p.slug }))
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params
  const post = await getPostBySlug(slug)
  if (!post) return { title: 'Not found', robots: { index: false } }
  const description = post.seoDescription || post.excerpt
  return {
    title: post.seoTitle || post.title,
    description,
    alternates: { canonical: `/journal/${post.slug}` },
    openGraph: {
      type: 'article',
      title: post.title,
      description,
      publishedTime: post.publishedAt?.toISOString(),
      modifiedTime: post.updatedAt.toISOString(),
      authors: [post.authorName],
      images: post.coverUrl ? [{ url: post.coverUrl }] : undefined,
    },
  }
}

export default async function PostPage({ params }: Params) {
  const { slug } = await params
  const [post, posts] = await Promise.all([getPostBySlug(slug), getPublishedPosts()])
  if (!post) notFound()
  const more = posts.filter((p) => p.id !== post.id).slice(0, 2)
  const minutes = Math.max(2, Math.round(plainText(post.body).split(/\s+/).length / 220))

  return (
    <>
      <JsonLd
        data={[
          articleLd(post),
          breadcrumbLd([
            { name: 'Home', path: '/' },
            { name: 'Journal', path: '/journal' },
            { name: post.title, path: `/journal/${post.slug}` },
          ]),
        ]}
      />
      <article className="bg-pearl pt-36 pb-24 md:pt-44">
        <header className="shell max-w-4xl text-center">
          <Link href="/journal" className="micro inline-flex items-center gap-2 text-muted transition-colors hover:text-body">
            <IconArrowLeft size={14} /> The Journal
          </Link>
          <h1 className="font-display mt-8 text-[clamp(2.6rem,6.5vw,5.4rem)] leading-[0.95] tracking-[-0.03em]">{post.title}</h1>
          <p className="mx-auto mt-6 max-w-2xl text-[1.1rem] leading-relaxed text-muted">{post.excerpt}</p>
          <p className="micro mt-8 text-muted">
            {post.authorName} · {formatDate(post.publishedAt)} · {minutes} min read
          </p>
        </header>
        {post.coverUrl && (
          <div className="shell mt-14 max-w-6xl">
            <div className="relative aspect-[16/9] overflow-hidden rounded-[2rem] bg-pearl-2">
              <Image src={post.coverUrl} alt="" fill loading="eager" fetchPriority="high" sizes="(min-width: 1200px) 1150px, 100vw" className="object-cover" />
            </div>
          </div>
        )}
        <div className="shell mt-16 max-w-[44rem]">
          <div className="prose-mz first-letter:float-left first-letter:mr-3 first-letter:font-display first-letter:text-[4.6rem] first-letter:leading-[0.8] first-letter:text-plum-700" dangerouslySetInnerHTML={{ __html: renderMarkdown(post.body) }} />
          <div className="mt-16 flex items-center justify-center">
            <Mark tone="ink" className="h-10 w-auto opacity-70" />
          </div>
        </div>
      </article>
      {more.length > 0 && (
        <section className="border-t border-mist bg-pearl py-20 md:py-28">
          <div className="shell">
            <p className="eyebrow text-plum-600">Keep reading</p>
            <div className="mt-10 grid gap-10 md:grid-cols-2 md:gap-6">
              {more.map((p) => (
                <Link key={p.id} href={`/journal/${p.slug}`} className="group grid grid-cols-[8rem_1fr] items-center gap-6 md:grid-cols-[12rem_1fr]">
                  <span className="relative block aspect-square overflow-hidden rounded-[1.4rem] bg-pearl-2">
                    {p.coverUrl && <Image src={p.coverUrl} alt="" fill sizes="200px" className="object-cover transition-transform duration-[1.6s] group-hover:scale-105" />}
                  </span>
                  <span>
                    <span className="font-display block text-2xl leading-tight">{p.title}</span>
                    <span className="mt-2 line-clamp-2 block text-sm text-muted">{p.excerpt}</span>
                    <span className="mt-3 inline-flex items-center gap-1.5 text-[0.68rem] tracking-[0.2em] uppercase">
                      Read <IconArrowUpRight size={13} />
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  )
}
