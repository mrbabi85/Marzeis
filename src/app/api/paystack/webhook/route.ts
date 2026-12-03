import { revalidatePath } from 'next/cache'
import { finalizePaidOrder } from '@/lib/orders'
import { isValidWebhook } from '@/lib/paystack'

export const dynamic = 'force-dynamic'

/**
 * Paystack webhook — set this URL in Paystack Dashboard → Settings → API Keys & Webhooks:
 *   https://<your-domain>/api/paystack/webhook
 */
export async function POST(request: Request) {
  const raw = await request.text()
  if (!isValidWebhook(raw, request.headers.get('x-paystack-signature'))) {
    return new Response('Invalid signature', { status: 401 })
  }

  let event: { event?: string; data?: { reference?: string; amount?: number; currency?: string; channel?: string; paid_at?: string | null } }
  try {
    event = JSON.parse(raw)
  } catch {
    return new Response('Bad payload', { status: 400 })
  }

  if (event.event === 'charge.success' && event.data?.reference) {
    try {
      const order = await finalizePaidOrder(event.data.reference, {
        amount: event.data.amount ?? 0,
        currency: event.data.currency ?? 'NGN',
        channel: event.data.channel ?? 'card',
        paid_at: event.data.paid_at ?? null,
      })
      // Stock changed — refresh product pages on their next visit.
      if (order) revalidatePath('/', 'layout')
    } catch (error) {
      console.error('[paystack:webhook]', error)
      return new Response('Retry later', { status: 500 })
    }
  }

  return new Response('OK', { status: 200 })
}
