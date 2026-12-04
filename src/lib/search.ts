import type { Department } from './departments'

export type SearchItem = {
  name: string
  slug: string
  tagline: string
  department: Department
  category: string | null
  fromPrice: number
  hasVariants: boolean
  image: string | null
  keywords: string
  featured: boolean
}

export function tokenize(query: string) {
  return query
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
}

/** Every token must appear somewhere in the item's keywords (prefix-friendly, accent-insensitive). */
export function matches(keywords: string, query: string) {
  const tokens = tokenize(query)
  if (!tokens.length) return false
  const hay = keywords.normalize('NFKD').replace(/[̀-ͯ]/g, '')
  return tokens.every((t) => hay.includes(t))
}

export const POPULAR_SEARCHES = ['Silk', 'Amber', 'Duvet set', 'Lavender', 'Extrait', 'Linen', 'Musk', 'Pillow']
