import 'server-only'
import { createHmac, timingSafeEqual } from 'node:crypto'

const BASE = 'https://api.paystack.co'

export function paystackEnabled() {
  return Boolean(process.env.PAYSTACK_SECRET_KEY)
}

export function paystackMode(): 'live' | 'test' | 'off' {
  const key = process.env.PAYSTACK_SECRET_KEY
  if (!key) return 'off'
  return key.startsWith('sk_live_') ? 'live' : 'test'
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
      'Content-Type': 'application/json',
      ...init?.headers,
    },
    cache: 'no-store',
  })
  const json = (await res.json().catch(() => ({}))) as { status?: boolean; message?: string; data?: T }
  if (!res.ok || json.status === false) throw new Error(json.message || `Paystack request failed (${res.status})`)
  return json.data as T
}

export type PaystackTransaction = {
  id: number
  status: 'success' | 'failed' | 'abandoned' | 'ongoing' | 'pending' | 'processing' | 'queued' | 'reversed'
  reference: string
  amount: number
  currency: string
  channel: string
  paid_at: string | null
  customer: { email: string }
}

export function initializeTransaction(input: {
  email: string
  amount: number
  reference: string
  currency: string
  callbackUrl: string
  metadata: Record<string, unknown>
}) {
  return request<{ authorization_url: string; access_code: string; reference: string }>('/transaction/initialize', {
    method: 'POST',
    body: JSON.stringify({
      email: input.email,
      amount: input.amount,
      reference: input.reference,
      currency: input.currency,
      callback_url: input.callbackUrl,
      metadata: input.metadata,
    }),
  })
}

export function verifyTransaction(reference: string) {
  return request<PaystackTransaction>(`/transaction/verify/${encodeURIComponent(reference)}`)
}

/** Paystack signs webhook bodies with HMAC-SHA512 of the raw payload using the secret key. */
export function isValidWebhook(rawBody: string, signature: string | null) {
  const secret = process.env.PAYSTACK_SECRET_KEY
  if (!secret || !signature) return false
  const digest = createHmac('sha512', secret).update(rawBody).digest('hex')
  const a = Buffer.from(digest)
  const b = Buffer.from(signature)
  return a.length === b.length && timingSafeEqual(a, b)
}
