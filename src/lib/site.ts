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
  shortDescription: 'Luxury bedding, fine fragrance and chai — mulberry silk, sateen, extraits de parfum and slow-steeped chai blends.',
  description:
    'Marzeis is a Nigerian house of luxury bedding, fine fragrance and chai, based at Los Angeles Mall, Abuja. Shop mulberry silk pillowcases, 800-thread-count sateen duvet sets, stonewashed linen, extraits de parfum, pillow mists, home fragrance and chai blends — delivered nationwide with secure Paystack checkout.',
  themeColor: '#f4f5f8',
  locale: 'en_NG',
}
