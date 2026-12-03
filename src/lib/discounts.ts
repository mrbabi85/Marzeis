import 'server-only'
import { eq, sql } from 'drizzle-orm'
import { db } from '@/db'
import { discountCodes, type DiscountCode } from '@/db/schema'
import { formatMoney } from './utils'

export type AppliedDiscount = {
  code: string
  /** Short customer-facing description, e.g. "10% off" or "Free delivery". */
  label: string
  /** Amount taken off the subtotal, in minor units (0 for free delivery). */
  amount: number
  freeShipping: boolean
}

export const normalizeCode = (raw: string) => raw.trim().toUpperCase().replace(/\s+/g, '')

export function describeDiscount(row: Pick<DiscountCode, 'type' | 'value'>, currency: string) {
  if (row.type === 'percent') return `${row.value}% off`
  if (row.type === 'fixed') return `${formatMoney(row.value, currency)} off`
  return 'Free delivery'
}

/**
 * Checks a code against the priced subtotal and returns what it is worth. Called both when the
 * customer applies it and again when the order is placed, so the server always has the final say.
 */
export async function evaluateDiscount(
  raw: string,
  subtotal: number,
  currency: string,
): Promise<{ ok: true; discount: AppliedDiscount } | { ok: false; error: string }> {
  const code = normalizeCode(raw)
  if (!code) return { ok: false, error: 'Enter a code.' }
  const [row] = await db.select().from(discountCodes).where(eq(sql`upper(${discountCodes.code})`, code)).limit(1)
  const now = Date.now()
  if (!row || !row.active) return { ok: false, error: 'That code isn’t valid.' }
  if (row.startsAt && row.startsAt.getTime() > now) return { ok: false, error: 'That code isn’t active yet.' }
  if (row.endsAt && row.endsAt.getTime() < now) return { ok: false, error: 'That code has expired.' }
  if (row.maxUses !== null && row.usedCount >= row.maxUses) return { ok: false, error: 'That code has been fully used.' }
  if (subtotal < row.minSubtotal) return { ok: false, error: `This code applies to orders of ${formatMoney(row.minSubtotal, currency)} or more.` }

  const amount =
    row.type === 'percent' ? Math.min(subtotal, Math.round((subtotal * row.value) / 100)) : row.type === 'fixed' ? Math.min(subtotal, row.value) : 0
  return { ok: true, discount: { code: row.code, label: describeDiscount(row, currency), amount, freeShipping: row.type === 'free_shipping' } }
}
