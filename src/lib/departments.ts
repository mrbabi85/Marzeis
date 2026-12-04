import type { products } from '@/db/schema'

/**
 * The three houses of Marzeis — "Beddings | Perfume | Chai". Plain data, safe to import from
 * client components. The database enum lives in src/db/schema.ts; the check at the bottom
 * fails the typecheck if the two lists ever drift apart.
 */
export const DEPARTMENTS = ['bedding', 'perfume', 'chai'] as const
export type Department = (typeof DEPARTMENTS)[number]

export const DEPARTMENT_LABELS: Record<Department, string> = {
  bedding: 'Bedding',
  perfume: 'Perfume',
  chai: 'Chai',
}

/** Short descriptor used in metadata titles, e.g. "Silk Pillowcases — Luxury Bedding". */
export const DEPARTMENT_KIND: Record<Department, string> = {
  bedding: 'Luxury Bedding',
  perfume: 'Luxury Fragrance',
  chai: 'Artisan Chai',
}

/** The word for a product's purchasable options when they are not sizes or volumes. */
export const DEPARTMENT_OPTION_LABEL: Record<Department, string> = {
  bedding: 'Colour',
  perfume: 'Scent',
  chai: 'Blend',
}

export function isDepartment(value: unknown): value is Department {
  return typeof value === 'string' && (DEPARTMENTS as readonly string[]).includes(value)
}

type SchemaDepartment = (typeof products.$inferSelect)['department']
const inSync: [SchemaDepartment] extends [Department] ? ([Department] extends [SchemaDepartment] ? true : never) : never = true
void inSync
