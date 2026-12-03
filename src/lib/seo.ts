import type { Settings } from './content-defaults'
import type { ProductCardData, ProductFull } from './queries'
import { absoluteUrl, brand, siteUrl } from './site'
import { plainText } from './utils'

type Json = Record<string, unknown>

const majorUnits = (minor: number) => (minor / 100).toFixed(2)

export function organizationLd(settings: Settings): Json {
  const sameAs = Object.values(settings.social).filter(Boolean)
  return {
    '@context': 'https://schema.org',
    '@type': 'OnlineStore',
    '@id': `${siteUrl}/#organization`,
    name: brand.name,
    url: siteUrl,
    logo: absoluteUrl('/icon-512.png'),
    image: absoluteUrl('/opengraph-image.jpg'),
    description: brand.description,
    slogan: 'Rest, refined to an art.',
    ...(settings.contactEmail ? { email: settings.contactEmail } : {}),
    ...(settings.contactPhone ? { telephone: settings.contactPhone } : {}),
    address: { '@type': 'PostalAddress', streetAddress: 'Los Angeles Mall', addressLocality: 'Abuja', addressRegion: 'FCT', addressCountry: 'NG' },
    areaServed: { '@type': 'Country', name: 'Nigeria' },
    currenciesAccepted: settings.currency,
    paymentAccepted: 'Credit Card, Debit Card, Bank Transfer, USSD',
    ...(sameAs.length ? { sameAs } : {}),
    ...(settings.whatsappNumber
      ? {
          contactPoint: {
            '@type': 'ContactPoint',
            contactType: 'customer service',
            url: `https://wa.me/${settings.whatsappNumber.replace(/\D/g, '')}`,
            availableLanguage: ['English'],
          },
        }
      : {}),
  }
}

export function websiteLd(): Json {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${siteUrl}/#website`,
    url: siteUrl,
    name: brand.name,
    inLanguage: 'en-NG',
    publisher: { '@id': `${siteUrl}/#organization` },
    potentialAction: {
      '@type': 'SearchAction',
      target: { '@type': 'EntryPoint', urlTemplate: `${siteUrl}/search?q={search_term_string}` },
      'query-input': 'required name=search_term_string',
    },
  }
}

export function breadcrumbLd(items: { name: string; path: string }[]): Json {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  }
}

export function productLd(product: ProductFull, settings: Settings): Json {
  const url = absoluteUrl(`/product/${product.slug}`)
  const images = product.media.filter((m) => m.type === 'image').map((m) => absoluteUrl(m.url))
  const availability = (inStock: boolean) => (inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock')
  const local = settings.delivery.find((d) => d.id === 'abuja' && d.enabled)

  const shippingDetails = local
    ? {
        '@type': 'OfferShippingDetails',
        shippingRate: { '@type': 'MonetaryAmount', value: majorUnits(local.fee), currency: settings.currency },
        shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'NG' },
        deliveryTime: {
          '@type': 'ShippingDeliveryTime',
          handlingTime: { '@type': 'QuantitativeValue', minValue: 0, maxValue: 1, unitCode: 'DAY' },
          transitTime: { '@type': 'QuantitativeValue', minValue: 1, maxValue: 5, unitCode: 'DAY' },
        },
      }
    : undefined

  const offerBase = {
    '@type': 'Offer',
    url,
    priceCurrency: settings.currency,
    itemCondition: 'https://schema.org/NewCondition',
    seller: { '@id': `${siteUrl}/#organization` },
    ...(shippingDetails ? { shippingDetails } : {}),
    hasMerchantReturnPolicy: {
      '@type': 'MerchantReturnPolicy',
      applicableCountry: 'NG',
      returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
      merchantReturnDays: 7,
      returnMethod: 'https://schema.org/ReturnByMail',
    },
  }

  const offers = product.variants.length
    ? product.variants.map((v) => ({
        ...offerBase,
        name: `${product.name} — ${v.name}`,
        sku: v.sku ?? undefined,
        price: majorUnits(v.price),
        availability: availability(v.stock > 0),
      }))
    : [{ ...offerBase, sku: product.sku ?? undefined, price: majorUnits(product.price), availability: availability(product.inStock) }]

  const additionalProperty = [
    product.details.concentration && { '@type': 'PropertyValue', name: 'Concentration', value: product.details.concentration },
    product.details.family && { '@type': 'PropertyValue', name: 'Olfactive family', value: product.details.family },
    product.details.material && { '@type': 'PropertyValue', name: 'Material', value: product.details.material },
    product.details.threadCount && { '@type': 'PropertyValue', name: 'Thread count', value: product.details.threadCount },
    product.details.notes && {
      '@type': 'PropertyValue',
      name: 'Fragrance notes',
      value: [...product.details.notes.top, ...product.details.notes.heart, ...product.details.notes.base].join(', '),
    },
  ].filter(Boolean)

  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': `${url}#product`,
    name: product.name,
    description: plainText(product.description).slice(0, 5000),
    url,
    image: images,
    sku: product.sku ?? undefined,
    brand: { '@type': 'Brand', name: brand.name },
    category: product.category?.name ?? product.department,
    ...(additionalProperty.length ? { additionalProperty } : {}),
    offers:
      offers.length === 1
        ? offers[0]
        : {
            '@type': 'AggregateOffer',
            priceCurrency: settings.currency,
            lowPrice: majorUnits(Math.min(...product.variants.map((v) => v.price))),
            highPrice: majorUnits(Math.max(...product.variants.map((v) => v.price))),
            offerCount: offers.length,
            availability: availability(product.inStock),
            offers,
          },
  }
}

export function itemListLd(name: string, products: ProductCardData[]): Json {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name,
    numberOfItems: products.length,
    itemListElement: products.map((p, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      url: absoluteUrl(`/product/${p.slug}`),
      name: p.name,
    })),
  }
}

export function faqLd(items: { q: string; a: string }[]): Json {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a },
    })),
  }
}

export function articleLd(post: {
  title: string
  slug: string
  excerpt: string
  coverUrl: string | null
  authorName: string
  publishedAt: Date | null
  updatedAt: Date
}): Json {
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.excerpt,
    url: absoluteUrl(`/journal/${post.slug}`),
    mainEntityOfPage: absoluteUrl(`/journal/${post.slug}`),
    image: post.coverUrl ? [absoluteUrl(post.coverUrl)] : undefined,
    datePublished: post.publishedAt?.toISOString(),
    dateModified: post.updatedAt.toISOString(),
    author: { '@type': 'Organization', name: post.authorName },
    publisher: { '@id': `${siteUrl}/#organization` },
  }
}
