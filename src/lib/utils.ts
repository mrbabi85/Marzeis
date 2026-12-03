export function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(' ')
}

const moneyFormatters = new Map<string, Intl.NumberFormat>()

/** Formats minor units (kobo / cents) as a localized currency string. */
export function formatMoney(minor: number, currency = 'NGN') {
  let formatter = moneyFormatters.get(currency)
  if (!formatter) {
    formatter = new Intl.NumberFormat(currency === 'NGN' ? 'en-NG' : 'en-US', {
      style: 'currency',
      currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    })
    moneyFormatters.set(currency, formatter)
  }
  return formatter.format(Math.round(minor) / 100)
}

export function toMinor(major: number) {
  return Math.round(major * 100)
}

export function toMajor(minor: number) {
  return Math.round(minor) / 100
}

export function slugify(input: string) {
  return input
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
}

export function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n))
}

export function pad2(n: number) {
  return String(n).padStart(2, '0')
}

/** The atelier's clock. Fixing the zone keeps server and browser output identical (no hydration mismatch). */
export const STORE_TIME_ZONE = 'Africa/Lagos'

export function formatDate(date: Date | string | null | undefined, opts?: Intl.DateTimeFormatOptions) {
  if (!date) return '—'
  const d = typeof date === 'string' ? new Date(date) : date
  return new Intl.DateTimeFormat('en-GB', { timeZone: STORE_TIME_ZONE, ...(opts ?? { day: 'numeric', month: 'short', year: 'numeric' }) }).format(d)
}

export function formatDateTime(date: Date | string | null | undefined) {
  return formatDate(date, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

export function truncate(text: string, max: number) {
  if (text.length <= max) return text
  return text.slice(0, max - 1).trimEnd() + '…'
}

/** Strips markdown syntax to produce a plain-text snippet (for meta descriptions). */
export function plainText(markdown: string) {
  return markdown
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[#>*_`~-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function whatsappLink(number: string, message?: string) {
  const digits = number.replace(/[^\d]/g, '')
  const text = message ? `?text=${encodeURIComponent(message)}` : ''
  return digits ? `https://wa.me/${digits}${text}` : ''
}

export function isVideoUrl(url: string) {
  return /\.(mp4|webm|mov|m4v)(\?|$)/i.test(url)
}
