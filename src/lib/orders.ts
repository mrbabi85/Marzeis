import 'server-only'
import { randomBytes } from 'node:crypto'
import { after } from 'next/server'
import { and, eq, inArray, sql } from 'drizzle-orm'
import type { BatchItem } from 'drizzle-orm/batch'
import { db } from '@/db'
import { discountCodes, orders, productVariants, products, type Order, type OrderItem } from '@/db/schema'
import type { Settings } from './content-defaults'
import { notifyOrderPaid } from './notifications'
import type { PaystackTransaction } from './paystack'

export type CartRequestItem = { productId: string; variantId: string | null; quantity: number }

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

export function newReference() {
  const bytes = randomBytes(8)
  let out = ''
  for (const b of bytes) out += ALPHABET[b % ALPHABET.length]
  return `MZ-${out}`
}

/**
 * Re-prices a cart from the database. Client-side prices are never trusted — only IDs and quantities.
 */
export async function priceCart(items: CartRequestItem[]) {
  const productIds = [...new Set(items.map((i) => i.productId))]
  const rows = await db.query.products.findMany({
    where: and(inArray(products.id, productIds), eq(products.status, 'published')),
    with: { media: { orderBy: (m, { asc }) => [asc(m.sortOrder)], limit: 1 }, variants: true },
  })
  const byId = new Map(rows.map((r) => [r.id, r]))
  const issues: string[] = []
  const lines: OrderItem[] = []

  for (const item of items) {
    const product = byId.get(item.productId)
    if (!product) {
      issues.push('An item in your bag is no longer available.')
      continue
    }
    const variant = item.variantId ? product.variants.find((v) => v.id === item.variantId) : null
    if (item.variantId && !variant) {
      issues.push(`The selected option for ${product.name} is no longer available.`)
      continue
    }
    if (!item.variantId && product.variants.length > 0) {
      issues.push(`Please choose an option for ${product.name}.`)
      continue
    }
    const stock = variant ? variant.stock : product.stock
    if (stock < item.quantity) {
      issues.push(stock > 0 ? `Only ${stock} of ${product.name}${variant ? ` (${variant.name})` : ''} left.` : `${product.name} has just sold out.`)
      continue
    }
    const media = product.media[0]
    lines.push({
      productId: product.id,
      variantId: variant?.id ?? null,
      name: product.name,
      variantName: variant?.name ?? null,
      slug: product.slug,
      image: media ? (media.type === 'video' ? media.posterUrl : media.url) : null,
      unitPrice: variant?.price ?? product.price,
      quantity: item.quantity,
    })
  }

  const subtotal = lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0)
  return { lines, subtotal, issues }
}

export function shippingFor(settings: Settings, methodId: string, subtotal: number, freeShipping = false) {
  const method = settings.delivery.find((m) => m.id === methodId && m.enabled)
  if (!method) return null
  const free = freeShipping || (settings.freeShippingThreshold > 0 && subtotal >= settings.freeShippingThreshold)
  return { method, fee: free ? 0 : method.fee }
}

export async function getOrderByReference(reference: string) {
  const [order] = await db.select().from(orders).where(eq(orders.reference, reference)).limit(1)
  return order ?? null
}

/**
 * Marks an order paid exactly once and commits stock. Safe to call from both the webhook and the
 * redirect/verification path — the conditional UPDATE guarantees only one caller wins.
 */
export async function finalizePaidOrder(reference: string, tx: Pick<PaystackTransaction, 'amount' | 'currency' | 'channel' | 'paid_at'>) {
  const existing = await getOrderByReference(reference)
  if (!existing) return null
  if (existing.status !== 'pending') return existing

  if (tx.amount < existing.total || tx.currency.toUpperCase() !== existing.currency.toUpperCase()) {
    await db
      .update(orders)
      .set({ internalNotes: `Payment mismatch: received ${tx.amount} ${tx.currency}, expected ${existing.total} ${existing.currency}.`, updatedAt: new Date() })
      .where(eq(orders.id, existing.id))
    return existing
  }

  const [paid] = await db
    .update(orders)
    .set({ status: 'paid', paidAt: tx.paid_at ? new Date(tx.paid_at) : new Date(), channel: `paystack:${tx.channel}`, updatedAt: new Date() })
    .where(and(eq(orders.id, existing.id), eq(orders.status, 'pending')))
    .returning()
  if (!paid) return getOrderByReference(reference)

  await commitStock(paid)
  const confirmed = { ...paid, stockCommitted: true }
  // Only the caller that won the conditional UPDATE gets here, so the receipt is sent exactly once.
  after(() => notifyOrderPaid(confirmed))
  return confirmed
}

export async function commitStock(order: Order) {
  if (order.stockCommitted) return
  const statements: BatchItem<'pg'>[] = order.items.flatMap((item) => {
    const qty = item.quantity
    const productUpdate = db
      .update(products)
      .set({ stock: sql`greatest(${products.stock} - ${qty}, 0)`, updatedAt: new Date() })
      .where(eq(products.id, item.productId))
    return item.variantId
      ? [db.update(productVariants).set({ stock: sql`greatest(${productVariants.stock} - ${qty}, 0)` }).where(eq(productVariants.id, item.variantId)), productUpdate]
      : [productUpdate]
  })
  const mark = db.update(orders).set({ stockCommitted: true }).where(eq(orders.id, order.id))
  // A discount code counts as used once its order is paid (and is released again by restock).
  if (order.discountCode) statements.push(db.update(discountCodes).set({ usedCount: sql`${discountCodes.usedCount} + 1` }).where(eq(discountCodes.code, order.discountCode)))
  // One HTTP round-trip, executed as a single transaction.
  await db.batch([mark, ...statements])
}

export function orderSummaryText(
  order: Pick<Order, 'reference' | 'items' | 'total' | 'currency' | 'customerName' | 'deliveryMethod' | 'discount' | 'discountCode'>,
  format: (n: number) => string,
) {
  const lines = order.items.map((i) => `• ${i.quantity} × ${i.name}${i.variantName ? ` (${i.variantName})` : ''} — ${format(i.unitPrice * i.quantity)}`)
  const discount = order.discount ? [`Discount${order.discountCode ? ` (${order.discountCode})` : ''}: −${format(order.discount)}`] : []
  return [`Hello Marzeis — I'd like to complete order ${order.reference}.`, '', ...lines, '', ...discount, `Delivery: ${order.deliveryMethod}`, `Total: ${format(order.total)}`, '', `Name: ${order.customerName}`].join('\n')
}
