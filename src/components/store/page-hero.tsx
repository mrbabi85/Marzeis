import type { CSSProperties, ReactNode } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { RevealLines } from '@/components/ui/rich'

type Crumb = { name: string; href: string }

/** Page banner: a framed glossy-silver panel with the title set in graphite chrome and an optional image. */
export function PageHero({
  eyebrow,
  title,
  description,
  image,
  crumbs,
  meta,
  children,
}: {
  eyebrow: string
  title: string
  description?: string
  image?: string | null
  crumbs?: Crumb[]
  meta?: ReactNode
  children?: ReactNode
}) {
  return (
    <section className="bg-pearl px-2.5 pt-29 md:px-4 md:pt-31">
      <div className="panel-silver frame-plum relative isolate overflow-hidden rounded-[2rem] md:rounded-[2.75rem]">
        <div className="pointer-events-none absolute -top-40 -right-40 -z-10 size-[36rem] rounded-full bg-white/80 blur-[100px]" />
        <div className={`grid items-end gap-10 px-5 pt-12 pb-12 md:px-12 md:pt-16 md:pb-16 xl:px-16 ${image ? 'md:grid-cols-[minmax(0,1fr)_minmax(0,0.4fr)]' : ''}`}>
          <div className="min-w-0">
            {crumbs && crumbs.length > 0 && (
              <nav aria-label="Breadcrumb" data-reveal>
                <ol className="micro flex flex-wrap items-center gap-2 text-silver-600">
                  {crumbs.map((c, i) => (
                    <li key={c.href} className="flex items-center gap-2">
                      {i > 0 && <span aria-hidden>/</span>}
                      {i < crumbs.length - 1 ? (
                        <Link href={c.href} className="transition-colors hover:text-plum-700">
                          {c.name}
                        </Link>
                      ) : (
                        <span aria-current="page" className="text-body">
                          {c.name}
                        </span>
                      )}
                    </li>
                  ))}
                </ol>
              </nav>
            )}
            <p data-reveal className="eyebrow mt-8 flex items-center gap-3 text-plum-700">
              <span className="h-px w-8 bg-plum-500/60" />
              {eyebrow}
            </p>
            <h1 className="font-display mt-6 max-w-5xl text-[clamp(3rem,8.4vw,7.6rem)] leading-[0.9] tracking-[-0.035em]">
              <RevealLines text={title} lineClassName="text-chrome-dark" step={130} />
            </h1>
            {(description || meta) && (
              <div className="mt-8 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
                {description && (
                  <p data-reveal style={{ '--d': '180ms' } as CSSProperties} className="max-w-xl leading-relaxed text-silver-700">
                    {description}
                  </p>
                )}
                {meta && (
                  <div data-reveal style={{ '--d': '260ms' } as CSSProperties}>
                    {meta}
                  </div>
                )}
              </div>
            )}
            {children}
          </div>
          {image && (
            <div
              data-reveal="scale"
              className="frame-plum relative hidden aspect-[4/5] overflow-hidden rounded-[1.6rem] bg-pearl-2 shadow-[0_30px_60px_-34px_rgba(40,20,70,0.45)] md:block"
            >
              <Image src={image} alt="" fill loading="eager" fetchPriority="high" sizes="30vw" className="object-cover" />
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
