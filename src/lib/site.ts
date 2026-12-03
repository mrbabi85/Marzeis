export const siteUrl = (() => {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL
  if (explicit) return explicit.replace(/\/$/, '')
  const production = process.env.VERCEL_PROJECT_PRODUCTION_URL
  if (production) return `https://${production}`
  const preview = process.env.VERCEL_URL
  if (preview) return `https://${preview}`
  // Hostinger: fall back to the real domain so links, emails and the sitemap never point at localhost.
  return process.env.NODE_ENV === 'production' ? 'https://marzeis.com' : 'http://localhost:3000'
})()

export function absoluteUrl(path = '/') {
  if (/^https?:\/\//.test(path)) return path
  return `${siteUrl}${path.startsWith('/') ? '' : '/'}${path}`
}

export const brand = {
  name: 'Marzeis',
  legalName: 'Marzeis',
  shortDescription: 'Luxury bedding and fine fragrance — mulberry silk, sateen and extraits de parfum.',
  description:
    'Marzeis is a Nigerian atelier of luxury bedding and fine fragrance, based at Los Angeles Mall, Abuja. Shop mulberry silk pillowcases, 800-thread-count sateen duvet sets, stonewashed linen, extraits de parfum, pillow mists and home fragrance — delivered nationwide with secure Paystack checkout.',
  themeColor: '#f4f5f8',
  locale: 'en_NG',
}
