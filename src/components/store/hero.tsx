import type { CSSProperties } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { SilkShader } from '@/components/store/silk-shader'
import { IconArrowRight, IconArrowUpRight } from '@/components/ui/icons'
import { RevealLines } from '@/components/ui/rich'
import type { HeroContent } from '@/lib/content-defaults'
import type { ProductCardData } from '@/lib/queries'
import { formatMoney } from '@/lib/utils'

/**
 * The hero is a framed glossy-silver panel: polished silver satin (WebGL) inside a glossy purple frame,
 * graphite-chrome headline with purple-chrome italics.
 */
export function Hero({ hero, featured, currency }: { hero: HeroContent; featured: ProductCardData | null; currency: string }) {
  const featuredImage = featured?.media.find((m) => m.type === 'image')?.url ?? null

  return (
    <section className="relative bg-pearl px-2.5 pt-29 md:px-4 md:pt-31" aria-label="Introduction">
      <div className="panel-silver frame-plum relative isolate h-[calc(100svh-7.9rem)] min-h-[560px] overflow-hidden rounded-[2rem] md:h-[calc(100svh-8.75rem)] md:rounded-[2.75rem]">
        <div className="absolute inset-0 -z-10">
          <div className="absolute inset-0 bg-[radial-gradient(90%_70%_at_65%_30%,#ffffff_0%,#eceef2_55%,#dcdfe6_100%)]" />
          {hero.mediaType === 'video' && hero.mediaUrl ? (
            <video
              className="absolute inset-0 h-full w-full object-cover"
              src={hero.mediaUrl}
              poster={hero.posterUrl || undefined}
              autoPlay
              muted
              loop
              playsInline
              preload="metadata"
            />
          ) : hero.mediaType === 'image' && hero.mediaUrl ? (
            <Image src={hero.mediaUrl} alt="" fill loading="eager" fetchPriority="high" sizes="100vw" className="object-cover" />
          ) : (
            <SilkShader tone="silver" className="absolute inset-0" />
          )}
          {/* Pearl wash behind the copy keeps the headline crisp over any media. */}
          <div className="absolute inset-0 bg-[radial-gradient(85%_75%_at_0%_100%,rgba(244,245,248,0.94),rgba(244,245,248,0.55)_45%,transparent_72%)]" />
          <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-white/60 to-transparent" />
        </div>

        {/* side rails */}
        <div className="pointer-events-none absolute top-1/2 left-5 hidden -translate-y-1/2 flex-col items-center gap-4 text-silver-500 xl:flex">
          <span className="h-16 w-px bg-gradient-to-b from-transparent to-plum-400/60" />
          <span className="eyebrow [writing-mode:vertical-rl]">Bedding · Parfums · Rituals</span>
        </div>
        <div className="pointer-events-none absolute top-1/2 right-5 hidden -translate-y-1/2 xl:block">
          <span className="micro text-silver-500 [writing-mode:vertical-rl]">09°04′N — 07°29′E · Abuja</span>
        </div>

        <div className="relative flex h-full flex-col justify-end px-5 pb-10 md:px-12 md:pb-[9vh] xl:px-16">
          <div className="max-w-[68rem]">
            <p data-reveal className="hero-seq eyebrow flex items-center gap-3 text-plum-700" style={{ '--d': '0ms' } as CSSProperties}>
              <span className="h-px w-10 bg-gradient-to-r from-transparent to-plum-500" />
              {hero.eyebrow}
            </p>
            <h1 className="hero-seq font-display mt-7 text-[clamp(3.1rem,10.2vw,10rem)] leading-[0.9] tracking-[-0.035em]">
              <RevealLines text={hero.headline} baseDelay={120} step={150} lineClassName="text-chrome-dark" />
            </h1>
            <div className="mt-8 flex flex-col gap-8 md:flex-row md:items-end md:gap-14">
              <p data-reveal className="hero-seq max-w-md text-[0.98rem] leading-relaxed text-silver-700" style={{ '--d': '480ms' } as CSSProperties}>
                {hero.subheadline}
              </p>
              <div data-reveal className="hero-seq flex flex-wrap gap-3" style={{ '--d': '620ms' } as CSSProperties}>
                <Link href={hero.primaryCta.href} className="btn btn-gloss btn-lg">
                  <span>{hero.primaryCta.label}</span>
                  <IconArrowRight size={16} />
                </Link>
                <Link href={hero.secondaryCta.href} className="btn btn-chrome btn-lg">
                  <span>{hero.secondaryCta.label}</span>
                </Link>
              </div>
            </div>
          </div>

          {featured && (
            <div data-reveal className="hero-seq absolute right-12 bottom-[9vh] hidden min-[1400px]:block" style={{ '--d': '900ms' } as CSSProperties}>
              <Link
                href={`/product/${featured.slug}`}
                className="glass-silver frame-plum group flex w-[20rem] animate-float items-center gap-4 rounded-[1.5rem] p-3 pr-5 text-body"
              >
                <span className="relative size-[4.6rem] shrink-0 overflow-hidden rounded-2xl bg-pearl-2">
                  {featuredImage && <Image src={featuredImage} alt="" fill sizes="80px" className="object-cover" />}
                </span>
                <span className="min-w-0">
                  <span className="eyebrow block text-plum-700">Featured</span>
                  <span className="font-display mt-2 block truncate text-[1.3rem] leading-tight">{featured.name}</span>
                  <span className="micro mt-1 block text-muted">
                    {featured.hasVariants ? 'From ' : ''}
                    {formatMoney(featured.fromPrice, currency)}
                  </span>
                </span>
                <IconArrowUpRight size={18} className="ml-auto shrink-0 text-plum-700 transition-transform duration-500 group-hover:rotate-45" />
              </Link>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
