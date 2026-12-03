import { after, NextResponse, type NextRequest } from 'next/server'
import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@/db'
import { orders, type Order } from '@/db/schema'
import { getSettings } from '@/lib/content'
import { evaluateDiscount } from '@/lib/discounts'
import { notifyOrderReserved } from '@/lib/notifications'
import { newReference, orderSummaryText, priceCart, shippingFor } from '@/lib/orders'
import { initializeTransaction, paystackEnabled } from '@/lib/paystack'
import { formatMoney, whatsappLink } from '@/lib/utils'

export const dynamic = 'force-dynamic'

const schema = z.object({
  items: z
    .array(z.object({ productId: z.uuid(), variantId: z.uuid().nullable(), quantity: z.number().int().min(1).max(99) }))
    .min(1)
    .max(50),
  customer: z.object({
    email: z.email().max(200),
    name: z.string().trim().min(2).max(120),
    phone: z.string().trim().min(7).max(30),
  }),
  address: z.object({
    line1: z.string().trim().max(200).default(''),
    line2: z.string().trim().max(200).default(''),
    city: z.string().trim().max(80).default(''),
    state: z.string().trim().max(60).default(''),
    notes: z.string().trim().max(600).default(''),
  }),
  deliveryMethod: z.string().min(1).max(40),
  channel: z.enum(['paystack', 'whatsapp']).default('paystack'),
  discountCode: z.string().trim().max(40).optional(),
})

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null)
  const parsed = schema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Please check your details and try again.', fields: parsed.error.flatten().fieldErrors }, { status: 400 })
  }
  const input = parsed.data
  const settings = await getSettings()

  const { lines, subtotal, issues } = await priceCart(input.items)
  if (issues.length || lines.length === 0) {
    return NextResponse.json({ error: issues[0] ?? 'Your bag is empty.', issues }, { status: 409 })
  }

  let discount = { code: null as string | null, amount: 0, freeShipping: false }
  if (input.discountCode) {
    const applied = await evaluateDiscount(input.discountCode, subtotal, settings.currency)
    if (!applied.ok) return NextResponse.json({ error: applied.error, field: 'discount' }, { status: 409 })
    discount = { code: applied.discount.code, amount: applied.discount.amount, freeShipping: applied.discount.freeShipping }
  }

  const shipping = shippingFor(settings, input.deliveryMethod, subtotal, discount.freeShipping)
  if (!shipping) return NextResponse.json({ error: 'Please choose a delivery method.' }, { status: 400 })
  const needsAddress = shipping.method.id !== 'pickup'
  if (needsAddress && (!input.address.line1 || !input.address.city || !input.address.state)) {
    return NextResponse.json({ error: 'Please add your delivery address.' }, { status: 400 })
  }

  if (input.channel === 'paystack' && !paystackEnabled()) {
    return NextResponse.json({ error: 'Card payments are being set up. Please order via WhatsApp for now.' }, { status: 503 })
  }
  if (input.channel === 'whatsapp' && !settings.whatsappNumber) {
    return NextResponse.json({ error: 'WhatsApp ordering is not available right now.' }, { status: 503 })
  }

  const total = subtotal - discount.amount + shipping.fee
  if (input.channel === 'paystack' && total < 10000) {
    // Paystack can't charge (almost) nothing — e.g. a 100% code with free delivery.
    return NextResponse.json({ error: 'This order total is too small to pay by card. Please order via WhatsApp instead.' }, { status: 400 })
  }
  const currency = settings.currency
  let reference = newReference()
  let order: Order | undefined

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      ;[order] = await db.insert(orders).values({
        reference,
        email: input.customer.email.toLowerCase(),
        customerName: input.customer.name,
        phone: input.customer.phone,
        shippingAddress: {
          line1: needsAddress ? input.address.line1 : 'Studio pickup',
          line2: input.address.line2,
          city: needsAddress ? input.address.city : '',
          state: needsAddress ? input.address.state : '',
          country: 'Nigeria',
          notes: input.address.notes,
        },
        deliveryMethod: shipping.method.label,
        items: lines,
        subtotal,
        discountCode: discount.code,
        discount: discount.amount,
        shippingFee: shipping.fee,
        total,
        currency,
        status: 'pending',
        channel: input.channel,
      }).returning()
      break
    } catch (error) {
      if (attempt === 2) throw error
      reference = newReference()
    }
  }

  if (input.channel === 'whatsapp') {
    const text = orderSummaryText(
      { reference, items: lines, total, currency, customerName: input.customer.name, deliveryMethod: shipping.method.label, discount: discount.amount, discountCode: discount.code },
      (n) => formatMoney(n, currency),
    )
    const reserved = order
    if (reserved) after(() => notifyOrderReserved(reserved))
    return NextResponse.json({ reference, whatsappUrl: whatsappLink(settings.whatsappNumber, text) })
  }

  try {
    const origin = request.nextUrl.origin
    const tx = await initializeTransaction({
      email: input.customer.email,
      amount: total,
      reference,
      currency,
      callbackUrl: `${origin}/checkout/success?reference=${encodeURIComponent(reference)}`,
      metadata: {
        order_reference: reference,
        custom_fields: [
          { display_name: 'Customer', variable_name: 'customer_name', value: input.customer.name },
          { display_name: 'Phone', variable_name: 'phone', value: input.customer.phone },
          { display_name: 'Items', variable_name: 'items', value: lines.map((l) => `${l.quantity}× ${l.name}${l.variantName ? ` (${l.variantName})` : ''}`).join(', ') },
          ...(discount.code ? [{ display_name: 'Discount', variable_name: 'discount', value: `${discount.code} (−${formatMoney(discount.amount, currency)})` }] : []),
        ],
      },
    })
    await db.update(orders).set({ paystackAccessCode: tx.access_code }).where(eq(orders.reference, reference))
    return NextResponse.json({ reference, accessCode: tx.access_code, authorizationUrl: tx.authorization_url })
  } catch (error) {
    console.error('[checkout] Paystack initialise failed', error)
    return NextResponse.json({ error: 'We could not reach our payment partner. Please try again in a moment.' }, { status: 502 })
  }
}
