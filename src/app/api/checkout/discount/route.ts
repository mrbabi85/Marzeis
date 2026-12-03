import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { getSettings } from '@/lib/content'
import { evaluateDiscount } from '@/lib/discounts'
import { priceCart } from '@/lib/orders'

export const dynamic = 'force-dynamic'

const schema = z.object({
  code: z.string().trim().min(1).max(40),
  items: z
    .array(z.object({ productId: z.uuid(), variantId: z.uuid().nullable(), quantity: z.number().int().min(1).max(99) }))
    .min(1)
    .max(50),
})

/** "Apply" on the checkout page. The code is checked again, server-side, when the order is placed. */
export async function POST(request: NextRequest) {
  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Enter a code.' }, { status: 400 })
  const [settings, cart] = await Promise.all([getSettings(), priceCart(parsed.data.items)])
  const result = await evaluateDiscount(parsed.data.code, cart.subtotal, settings.currency)
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 422 })
  return NextResponse.json(result.discount)
}
