import type { CSSProperties } from 'react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { JsonLd } from '@/components/seo/json-ld'
import { Carousel } from '@/components/store/carousel'
import { ProductCard } from '@/components/store/product-card'
import { ProductGallery } from '@/components/store/product-gallery'
import { ProductPurchase } from '@/components/store/product-purchase'
import { IconGift, IconPlus, IconShield, IconTruck } from '@/components/ui/icons'
import { RevealLines } from '@/components/ui/rich'
import { getSettings } from '@/lib/content'
import { DEPARTMENT_LABELS, DEPARTMENT_OPTION_LABEL } from '@/lib/departments'
import { renderMarkdown } from '@/lib/markdown'
import { getCatalog, getProductBySlug, relatedProducts, type ProductFull } from '@/lib/queries'
import { breadcrumbLd, productLd } from '@/lib/seo'
import { formatMoney, pad2, plainText, truncate } from '@/lib/utils'

export const revalidate = 60
export const dynamicParams = true

type Params = { params: Promise<{ slug: string }> }

export async function generateStaticParams() {
  const catalog = await getCatalog()
  return catalog.map((p) => ({ slug: p.slug }))
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params
  const product = await getProductBySlug(slug)
  if (!product) return { title: 'Not found', robots: { index: false } }
  const settings = await getSettings()
  const title = product.seoTitle || `${product.name} — ${product.tagline}`
  const description = product.seoDescription || truncate(plainText(product.description), 158)
  const image = product.media.find((m) => m.type === 'image')
  return {
    title,
    description,
    alternates: { canonical: `/product/${product.slug}` },
    openGraph: {
      type: 'website',
      title: `${product.name} · Marzeis`,
      description,
      url: `/product/${product.slug}`,
      images: image ? [{ url: image.url, width: image.width ?? undefined, height: image.height ?? undefined, alt: image.alt }] : undefined,
    },
    twitter: { card: 'summary_large_image', title: `${product.name} · Marzeis`, description },
    other: {
      'product:price:amount': (product.fromPrice / 100).toFixed(2),
      'product:price:currency': settings.currency,
      'product:availability': product.inStock ? 'in stock' : 'out of stock',
      'product:brand': 'Marzeis',
    },
  }
}

function optionLabel(p: ProductFull) {
  const names = p.variants.map((v) => v.name)
  if (names.every((n) => /\d\s?ml$/i.test(n))) return 'Volume'
  if (names.every((n) => /\d\s?(g|kg)$/i.test(n))) return 'Weight'
  if (names.some((n) => n.includes('—'))) return 'Size & colour'
  if (names.every((n) => /^(standard|king|queen|super king|single|double)$/i.test(n))) return 'Size'
  return DEPARTMENT_OPTION_LABEL[p.department]
}

export default async function ProductPage({ params }: Params) {
  const { slug } = await params
  const [product, catalog, settings] = await Promise.all([getProductBySlug(slug), getCatalog(), getSettings()])
  if (!product) notFound()

  const related = relatedProducts(product, catalog, 12)
  const currency = settings.currency
  const dept = { name: DEPARTMENT_LABELS[product.department], path: `/shop/${product.department}` }
  const crumbs = [
    { name: 'Home', path: '/' },
    dept,
    ...(product.category ? [{ name: product.category.name, path: `/shop/${product.category.slug}` }] : []),
    { name: product.name, path: `/product/${product.slug}` },
  ]
  const descriptionHtml = renderMarkdown(product.description)
  const d = product.details
  const specs = [
    ['Concentration', d.concentration],
    ['Family', d.family],
    ['Longevity', d.longevity],
    ['Sillage', d.sillage],
    ['Material', d.material],
    ['Thread count', d.threadCount],
    ['Weave', d.weave],
    ['Dimensions', d.dimensions],
    ['Colours', d.colours?.join(', ')],
    ['Blend', d.blend],
    ['Ingredients', d.ingredients?.join(', ')],
    ['Caffeine', d.caffeine],
    ['Net weight', d.netWeight],
    ['Servings', d.servings],
    ['Origin', d.origin],
    ['SKU', product.sku],
  ].filter((s): s is [string, string] => Boolean(s[1]))
  const delivery = settings.delivery.filter((m) => m.enabled)
  const primaryImage = product.media.find((m) => m.type === 'image')?.url ?? product.media[0]?.posterUrl ?? null

  return (
    <>
      <JsonLd data={[productLd(product, settings), breadcrumbLd(crumbs)]} />

      <section className="bg-pearl pt-28 pb-20 md:pt-32 md:pb-28">
        <div className="shell">
          <nav aria-label="Breadcrumb" className="mb-6">
            <ol className="micro flex flex-wrap items-center gap-2 text-muted">
              {crumbs.map((c, i) => (
                <li key={c.path} className="flex items-center gap-2">
                  {i > 0 && <span aria-hidden>/</span>}
                  {i < crumbs.length - 1 ? (
                    <Link href={c.path} className="transition-colors hover:text-body">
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

          <div className="grid gap-10 lg:grid-cols-[minmax(0,1.18fr)_minmax(0,0.82fr)] lg:gap-16 xl:gap-24">
            <ProductGallery media={product.media} name={product.name} />

            <div className="self-start lg:sticky lg:top-28">
              <div className="flex flex-wrap items-center gap-2">
                <span className="eyebrow text-plum-600">{product.category?.name ?? dept.name}</span>
                {product.badge && (
                  <span className="rounded-full bg-plum-100 px-2.5 py-1 text-[0.6rem] tracking-[0.18em] text-plum-800 uppercase">{product.badge}</span>
                )}
              </div>
              <h1 className="font-display mt-5 text-[clamp(2.6rem,5vw,4.3rem)] leading-[0.95] tracking-[-0.025em]">{product.name}</h1>
              <p className="mt-4 text-[1.02rem] text-muted">{product.tagline}</p>

              <div className="mt-8">
                <ProductPurchase
                  product={{
                    id: product.id,
                    slug: product.slug,
                    name: product.name,
                    price: product.price,
                    compareAtPrice: product.compareAtPrice,
                    stock: product.stock,
                    image: primaryImage,
                    variants: product.variants,
                    optionLabel: optionLabel(product),
                  }}
                  currency={currency}
                  whatsappNumber={settings.whatsappNumber}
                  lowStockThreshold={settings.lowStockThreshold}
                />
              </div>

              <ul className="mt-8 grid grid-cols-3 gap-2 text-center">
                {[
                  { Icon: IconTruck, label: 'Nationwide delivery' },
                  { Icon: IconShield, label: 'Secure Paystack checkout' },
                  { Icon: IconGift, label: 'Wrapped with care' },
                ].map(({ Icon, label }) => (
                  <li key={label} className="flex flex-col items-center gap-2 rounded-2xl bg-white/60 px-2 py-4 ring-1 ring-mist">
                    <Icon size={18} className="text-plum-700" />
                    <span className="text-[0.7rem] leading-snug text-muted">{label}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-10">
                <details className="acc" open>
                  <summary>
                    The piece <IconPlus size={16} className="acc-icon" />
                  </summary>
                  <div className="acc-body prose-mz text-[0.98rem]" dangerouslySetInnerHTML={{ __html: descriptionHtml }} />
                </details>
                {d.highlights && d.highlights.length > 0 && (
                  <details className="acc">
                    <summary>
                      Highlights <IconPlus size={16} className="acc-icon" />
                    </summary>
                    <ul className="acc-body space-y-2 text-[0.95rem] text-muted">
                      {d.highlights.map((h) => (
                        <li key={h} className="flex gap-3">
                          <span className="mt-2.5 h-px w-3 shrink-0 bg-plum-500" />
                          {h}
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
                {specs.length > 0 && (
                  <details className="acc">
                    <summary>
                      Specifications <IconPlus size={16} className="acc-icon" />
                    </summary>
                    <dl className="acc-body grid grid-cols-[auto_1fr] gap-x-8 gap-y-3 text-[0.92rem]">
                      {specs.map(([k, v]) => (
                        <div key={k} className="contents">
                          <dt className="micro pt-0.5 text-muted">{k}</dt>
                          <dd>{v}</dd>
                        </div>
                      ))}
                    </dl>
                  </details>
                )}
                {d.brewing && d.brewing.length > 0 && (
                  <details className="acc">
                    <summary>
                      How to brew <IconPlus size={16} className="acc-icon" />
                    </summary>
                    <ol className="acc-body space-y-2 text-[0.95rem] text-muted">
                      {d.brewing.map((step, i) => (
                        <li key={step} className="flex gap-3">
                          <span className="micro mt-1 w-5 shrink-0 text-plum-600">{pad2(i + 1)}</span>
                          {step}
                        </li>
                      ))}
                    </ol>
                  </details>
                )}
                {d.care && d.care.length > 0 && (
                  <details className="acc">
                    <summary>
                      Care <IconPlus size={16} className="acc-icon" />
                    </summary>
                    <ul className="acc-body space-y-2 text-[0.95rem] text-muted">
                      {d.care.map((c) => (
                        <li key={c} className="flex gap-3">
                          <span className="mt-2.5 h-px w-3 shrink-0 bg-plum-500" />
                          {c}
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
                <details className="acc">
                  <summary>
                    Delivery &amp; returns <IconPlus size={16} className="acc-icon" />
                  </summary>
                  <div className="acc-body text-[0.92rem]">
                    <ul className="divide-y divide-mist">
                      {delivery.map((m) => (
                        <li key={m.id} className="flex items-baseline justify-between gap-4 py-2.5">
                          <span>
                            {m.label}
                            <span className="block text-xs text-muted">{m.eta}</span>
                          </span>
                          <span className="tabular-nums">{m.fee ? formatMoney(m.fee, currency) : 'Complimentary'}</span>
                        </li>
                      ))}
                    </ul>
                    {settings.freeShippingThreshold > 0 && (
                      <p className="mt-3 text-xs text-muted">Complimentary delivery on orders above {formatMoney(settings.freeShippingThreshold, currency)}.</p>
                    )}
                    <Link href="/shipping-returns" className="link-underline mt-3 inline-block text-xs text-plum-700">
                      Full shipping &amp; returns policy
                    </Link>
                  </div>
                </details>
              </div>
            </div>
          </div>
        </div>
      </section>

      {d.notes && (
        <section className="bg-pearl px-2.5 py-12 md:px-4 md:py-20">
          <div className="panel-silver frame-plum relative isolate overflow-hidden rounded-[2rem] py-16 md:rounded-[2.75rem] md:py-24">
          <div className="pointer-events-none absolute -top-40 left-1/3 -z-10 size-[40rem] rounded-full bg-plum-300/25 blur-[140px]" />
          <div className="shell">
            <p data-reveal className="eyebrow flex items-center gap-3 text-plum-700">
              <span className="h-px w-8 bg-plum-600/40" /> Olfactive pyramid
            </p>
            <h2 className="font-display mt-6 max-w-3xl text-[clamp(2.3rem,5vw,4.2rem)] leading-[0.98] tracking-[-0.02em]">
              <RevealLines text={`${product.name},\nin three *movements*`} lineClassName="text-chrome-dark" />
            </h2>
            <div className="mt-14 grid gap-4 md:grid-cols-3 md:gap-5">
              {(
                [
                  ['Top', 'The first impression — bright and fleeting, the opening minutes.', d.notes.top],
                  ['Heart', 'The character — emerges after twenty minutes and holds for hours.', d.notes.heart],
                  ['Base', 'What lingers — on skin and linen, long after you have gone.', d.notes.base],
                ] as const
              ).map(([tier, hint, notes], i) => (
                <div
                  key={tier}
                  data-reveal
                  style={{ '--d': `${i * 120}ms` } as CSSProperties}
                  className="relative overflow-hidden rounded-[1.8rem] bg-white/70 p-7 ring-1 ring-body/5 md:p-9"
                >
                  <span className="micro text-silver-500">{pad2(i + 1)}</span>
                  <p className="font-display mt-6 text-5xl">
                    <em className="text-amethyst-deep pr-2">{tier}</em>
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-muted">{hint}</p>
                  <ul className="mt-8 flex flex-wrap gap-2">
                    {notes.map((n) => (
                      <li key={n} className="rounded-full border border-body/10 bg-pearl-2 px-3.5 py-1.5 text-[0.82rem] text-body/80">
                        {n}
                      </li>
                    ))}
                  </ul>
                  <span className="pointer-events-none absolute -right-10 -bottom-10 size-40 rounded-full bg-plum-300/25 blur-3xl" />
                </div>
              ))}
            </div>
            {(d.concentration || d.longevity || d.sillage) && (
              <dl className="mt-10 flex flex-wrap gap-3">
                {[
                  ['Concentration', d.concentration],
                  ['Longevity', d.longevity],
                  ['Sillage', d.sillage],
                ]
                  .filter(([, v]) => v)
                  .map(([k, v]) => (
                    <div key={k} className="rounded-full border border-body/12 bg-white/60 px-4 py-2 text-sm">
                      <dt className="micro mr-2 inline text-silver-500">{k}</dt>
                      <dd className="inline text-body">{v}</dd>
                    </div>
                  ))}
              </dl>
            )}
          </div>
          </div>
        </section>
      )}

      {related.length > 0 && (
        <section className="bg-pearl py-24 md:py-32">
          <div className="shell flex items-end justify-between gap-6">
            <div>
              <p data-reveal className="eyebrow flex items-center gap-3 text-plum-600">
                <span className="h-px w-8 bg-plum-600/40" /> Curated for you
              </p>
              <h2 className="em-amethyst font-display mt-5 text-[clamp(2.2rem,4.6vw,3.8rem)] leading-[1] tracking-[-0.02em]">
                <RevealLines text="You may *also* love" />
              </h2>
            </div>
          </div>
          <div className="mt-12">
            <Carousel label="You may also love">
              {related.map((p, i) => (
                <ProductCard key={p.id} product={p} index={i} sizes="(min-width: 1280px) 24vw, (min-width: 640px) 45vw, 78vw" />
              ))}
            </Carousel>
          </div>
        </section>
      )}
    </>
  )
}
