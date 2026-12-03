'use server'

import { after } from 'next/server'
import { eq, sql } from 'drizzle-orm'
import type { BatchItem } from 'drizzle-orm/batch'
import { z } from 'zod'
import { db } from '@/db'
import { discountCodes, orders, products, productVariants } from '@/db/schema'
import { logActivity, refreshStorefront } from '@/lib/activity'
import { requireUser } from '@/lib/auth'
import { notifyOrderStatus } from '@/lib/notifications'
import { commitStock } from '@/lib/orders'
import type { ActionResult } from './products'

const schema = z.object({
  id: z.uuid(),
  status: z.enum(['pending', 'paid', 'processing', 'shipped', 'delivered', 'cancelled', 'failed']),
  internalNotes: z.string().trim().max(4000),
})

/** Returns committed stock to inventory — used when a paid order is cancelled. */
async function restock(order: typeof orders.$inferSelect) {
  const statements: BatchItem<'pg'>[] = order.items.flatMap((item) => {
    const productUpdate = db
      .update(products)
      .set({ stock: sql`${products.stock} + ${item.quantity}` })
      .where(eq(products.id, item.productId))
    return item.variantId
      ? [db.update(productVariants).set({ stock: sql`${productVariants.stock} + ${item.quantity}` }).where(eq(productVariants.id, item.variantId)), productUpdate]
      : [productUpdate]
  })
  const mark = db.update(orders).set({ stockCommitted: false }).where(eq(orders.id, order.id))
  // Give the discount use back too, so a cancelled order doesn't count against the code's limit.
  if (order.discountCode) statements.push(db.update(discountCodes).set({ usedCount: sql`greatest(${discountCodes.usedCount} - 1, 0)` }).where(eq(discountCodes.code, order.discountCode)))
  await db.batch([mark, ...statements])
}

export async function updateOrder(payload: z.infer<typeof schema>): Promise<ActionResult> {
  const user = await requireUser(['admin'])
  const parsed = schema.safeParse(payload)
  if (!parsed.success) return { ok: false, error: 'Please check the order details.' }
  const { id, status, internalNotes } = parsed.data

  const [order] = await db.select().from(orders).where(eq(orders.id, id)).limit(1)
  if (!order) return { ok: false, error: 'Order not found.' }

  const nowPaid = ['paid', 'processing', 'shipped', 'delivered'].includes(status)
  const [updated] = await db
    .update(orders)
    .set({ status, internalNotes: internalNotes || null, paidAt: nowPaid && !order.paidAt ? new Date() : order.paidAt, updatedAt: new Date() })
    .where(eq(orders.id, id))
    .returning()

  // Keep inventory honest when orders are confirmed manually (e.g. WhatsApp transfers) or cancelled.
  if (nowPaid && !order.stockCommitted) await commitStock({ ...order, status })
  if ((status === 'cancelled' || status === 'failed') && order.stockCommitted) await restock(order)

  if (status !== order.status) {
    await logActivity(user, 'updated', 'order', id, `Order ${order.reference}: ${order.status} → ${status}`)
    refreshStorefront()
    // Tell the customer (paid/processing/shipped/delivered/cancelled) — skipped quietly if email isn't set up.
    if (updated) after(() => notifyOrderStatus(updated))
  }
  return { ok: true, id, message: status !== order.status ? `Order marked ${status}` : 'Notes saved' }
}
