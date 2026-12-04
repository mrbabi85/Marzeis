import 'server-only'
import { getFaq, getPage, getSettings } from './content'
import { DEPARTMENT_LABELS, type Department } from './departments'
import { getCatalog, getCategories, getProductBySlug, getPublishedPosts } from './queries'
import { absoluteUrl, brand } from './site'
import { formatMoney, plainText } from './utils'

/** llms.txt — a concise, link-rich map of the store for AI assistants (https://llmstxt.org). */
export async function buildLlmsTxt() {
  const [settings, catalog, categories, posts] = await Promise.all([getSettings(), getCatalog(), getCategories(), getPublishedPosts()])
  const money = (n: number) => formatMoney(n, settings.currency)
  const section = (department: Department) =>
    catalog
      .filter((p) => p.department === department)
      .map((p) => `- [${p.name}](${absoluteUrl(`/product/${p.slug}`)}): ${p.tagline}. ${p.hasVariants ? 'From ' : ''}${money(p.fromPrice)}${p.inStock ? '' : ' (sold out)'}`)
      .join('\n')
  const chai = section('chai')

  return `# ${brand.name}

> ${brand.description}

Marzeis is a house of three: luxury bedding (mulberry silk, Egyptian cotton sateen, percale and linen), fine fragrance (extraits de parfum, eaux de parfum, pillow mists and home fragrance) and chai (spiced and loose-leaf blends and gift sets). Prices are in ${settings.currency === 'NGN' ? 'Nigerian Naira (₦)' : settings.currency}. Checkout is secured by Paystack (card, bank transfer, USSD). Orders ship from our studio at Los Angeles Mall, Abuja, to every state in Nigeria. Customer support is available on WhatsApp${settings.whatsappNumber ? ` (https://wa.me/${settings.whatsappNumber.replace(/\D/g, '')})` : ''}.

## Shop

- [All products](${absoluteUrl('/shop')}): the complete collection
- [Bedding](${absoluteUrl('/shop/bedding')}): silk pillowcases, duvet sets, sheets, pillows and accessories
- [Perfume](${absoluteUrl('/shop/perfume')}): extraits, eaux de parfum and home fragrance
- [Chai](${absoluteUrl('/shop/chai')}): spiced and loose-leaf chai blends and gift sets${chai ? '' : ' (collection coming soon)'}
${categories.map((c) => `- [${c.name}](${absoluteUrl(`/shop/${c.slug}`)}): ${c.description}`).join('\n')}

## Bedding

${section('bedding')}

## Perfume

${section('perfume')}

## Chai

${chai || 'The chai collection is coming soon.'}

## Customer care

- [Shipping & returns](${absoluteUrl('/shipping-returns')}): delivery times, fees and the returns policy
- [FAQ](${absoluteUrl('/faq')}): payments, fragrance concentrations, silk care, sizing
- [Track an order](${absoluteUrl('/track-order')}): order status with reference and email
- [Contact](${absoluteUrl('/contact')}): WhatsApp concierge, email and studio hours

## Journal

${posts.map((p) => `- [${p.title}](${absoluteUrl(`/journal/${p.slug}`)}): ${p.excerpt}`).join('\n')}

## Optional

- [Full catalogue for language models](${absoluteUrl('/llms-full.txt')}): every product with notes, materials, sizes, prices and care
- [About Marzeis](${absoluteUrl('/about')})
- [Sitemap](${absoluteUrl('/sitemap.xml')})
`
}

/** llms-full.txt — the complete catalogue and policies as plain Markdown. */
export async function buildLlmsFullTxt() {
  const [settings, catalog, faq, shipping, about] = await Promise.all([getSettings(), getCatalog(), getFaq(), getPage('shipping-returns'), getPage('about')])
  const money = (n: number) => formatMoney(n, settings.currency)
  const full = await Promise.all(catalog.map((p) => getProductBySlug(p.slug)))

  const products = full
    .filter((p): p is NonNullable<typeof p> => Boolean(p))
    .map((p) => {
      const d = p.details
      const lines = [
        `### ${p.name}`,
        '',
        `URL: ${absoluteUrl(`/product/${p.slug}`)}`,
        `Category: ${DEPARTMENT_LABELS[p.department]}${p.category ? ` › ${p.category.name}` : ''}`,
        `Summary: ${p.tagline}`,
        p.variants.length
          ? `Options & prices: ${p.variants.map((v) => `${v.name} — ${money(v.price)}${v.stock > 0 ? '' : ' (sold out)'}`).join('; ')}`
          : `Price: ${money(p.price)}${p.inStock ? '' : ' (sold out)'}`,
        d.concentration && `Concentration: ${d.concentration}`,
        d.family && `Olfactive family: ${d.family}`,
        d.notes && `Top notes: ${d.notes.top.join(', ')}`,
        d.notes && `Heart notes: ${d.notes.heart.join(', ')}`,
        d.notes && `Base notes: ${d.notes.base.join(', ')}`,
        d.longevity && `Longevity: ${d.longevity}`,
        d.sillage && `Sillage: ${d.sillage}`,
        d.material && `Material: ${d.material}`,
        d.threadCount && `Thread count: ${d.threadCount}`,
        d.weave && `Weave: ${d.weave}`,
        d.dimensions && `Dimensions: ${d.dimensions}`,
        d.colours?.length && `Colours: ${d.colours.join(', ')}`,
        d.blend && `Blend: ${d.blend}`,
        d.ingredients?.length && `Ingredients: ${d.ingredients.join(', ')}`,
        d.caffeine && `Caffeine: ${d.caffeine}`,
        d.netWeight && `Net weight: ${d.netWeight}`,
        d.servings && `Servings: ${d.servings}`,
        d.brewing?.length && `How to brew: ${d.brewing.join('; ')}`,
        d.origin && `Origin: ${d.origin}`,
        d.highlights?.length && `Highlights: ${d.highlights.join('; ')}`,
        d.care?.length && `Care: ${d.care.join('; ')}`,
        '',
        plainText(p.description),
      ]
      return lines.filter((l): l is string => typeof l === 'string').join('\n')
    })
    .join('\n\n')

  return `# ${brand.name} — full catalogue

> ${brand.description}

Currency: ${settings.currency}. Delivery: ${settings.delivery
    .filter((m) => m.enabled)
    .map((m) => `${m.label} (${m.eta}, ${m.fee ? money(m.fee) : 'free'})`)
    .join('; ')}.${settings.freeShippingThreshold ? ` Free delivery above ${money(settings.freeShippingThreshold)}.` : ''}

## Products

${products}

## Frequently asked questions

${faq.items.map((i) => `### ${i.q}\n\n${i.a}`).join('\n\n')}

## Shipping & returns

${shipping.body}

## About

${about.body}
`
}
