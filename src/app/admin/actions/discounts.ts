'use server'

import { and, eq, ne, sql } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@/db'
import { discountCodes } from '@/db/schema'
import { logActivity } from '@/lib/activity'
import { requireUser } from '@/lib/auth'
import { normalizeCode } from '@/lib/discounts'
import type { ActionResult } from './products'

const day = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .nullable()

const schema = z
  .object({
    id: z.uuid().optional(),
    code: z
      .string()
      .transform(normalizeCode)
      .pipe(z.string().min(3, 'Codes need at least 3 characters').max(30).regex(/^[A-Z0-9_-]+$/, 'Use letters, numbers, - or _ only')),
    description: z.string().trim().max(200),
    type: z.enum(['percent', 'fixed', 'free_shipping']),
    value: z.number().int().min(0),
    minSubtotal: z.number().int().min(0),
    maxUses: z.number().int().min(1).nullable(),
    startsOn: day,
    endsOn: day,
    active: z.boolean(),
  })
  .refine((d) => d.type !== 'percent' || (d.value >= 1 && d.value <= 100), { message: 'A percentage must be between 1 and 100', path: ['value'] })
  .refine((d) => d.type !== 'fixed' || d.value >= 100, { message: 'Enter the amount to take off', path: ['value'] })
  .refine((d) => !d.startsOn || !d.endsOn || d.startsOn <= d.endsOn, { message: 'The end date is before the start date', path: ['endsOn'] })

export type DiscountPayload = z.input<typeof schema>

// Dates are picked as calendar days in Lagos time (UTC+1, no daylight saving).
const startOf = (d: string | null) => (d ? new Date(`${d}T00:00:00+01:00`) : null)
const endOf = (d: string | null) => (d ? new Date(`${d}T23:59:59.999+01:00`) : null)

export async function saveDiscount(payload: DiscountPayload): Promise<ActionResult> {
  const user = await requireUser(['admin'])
  const parsed = schema.safeParse(payload)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? 'Please check the form.' }
  const input = parsed.data

  const [clash] = await db
    .select({ id: discountCodes.id })
    .from(discountCodes)
    .where(input.id ? and(eq(sql`upper(${discountCodes.code})`, input.code), ne(discountCodes.id, input.id)) : eq(sql`upper(${discountCodes.code})`, input.code))
    .limit(1)
  if (clash) return { ok: false, error: `There is already a code called ${input.code}.` }

  const values = {
    code: input.code,
    description: input.description,
    type: input.type,
    value: input.type === 'free_shipping' ? 0 : input.value,
    minSubtotal: input.minSubtotal,
    maxUses: input.maxUses,
    startsAt: startOf(input.startsOn),
    endsAt: endOf(input.endsOn),
    active: input.active,
    updatedAt: new Date(),
  }

  if (input.id) {
    const [previous] = await db.select({ code: discountCodes.code, usedCount: discountCodes.usedCount }).from(discountCodes).where(eq(discountCodes.id, input.id))
    if (!previous) return { ok: false, error: 'Code not found.' }
    // Orders remember the code by name, so a code that has been used keeps its name.
    if (previous.usedCount > 0 && previous.code !== input.code) {
      return { ok: false, error: `${previous.code} has already been used, so it can’t be renamed. Create a new code instead.` }
    }
    await db.update(discountCodes).set(values).where(eq(discountCodes.id, input.id))
    await logActivity(user, 'updated', 'discount', input.id, `Updated discount code ${input.code}`)
    return { ok: true, id: input.id, message: 'Code saved' }
  }

  const [row] = await db.insert(discountCodes).values(values).returning({ id: discountCodes.id })
  await logActivity(user, 'created', 'discount', row.id, `Created discount code ${input.code}`)
  return { ok: true, id: row.id, message: `${input.code} is ready to use` }
}

export async function setDiscountActive(id: string, active: boolean): Promise<ActionResult> {
  const user = await requireUser(['admin'])
  const [row] = await db.update(discountCodes).set({ active, updatedAt: new Date() }).where(eq(discountCodes.id, id)).returning({ code: discountCodes.code })
  if (!row) return { ok: false, error: 'Code not found.' }
  await logActivity(user, 'updated', 'discount', id, `${active ? 'Switched on' : 'Paused'} discount code ${row.code}`)
  return { ok: true, id, message: active ? `${row.code} is on` : `${row.code} is paused` }
}

export async function deleteDiscount(id: string): Promise<ActionResult> {
  const user = await requireUser(['admin'])
  const [row] = await db.delete(discountCodes).where(eq(discountCodes.id, id)).returning({ code: discountCodes.code })
  if (!row) return { ok: false, error: 'Code not found.' }
  await logActivity(user, 'deleted', 'discount', id, `Deleted discount code ${row.code}`)
  return { ok: true, id, message: `${row.code} deleted` }
}
