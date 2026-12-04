'use client'

import { useEffect, useMemo, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Mark } from '@/components/brand/logo'
import { useCart } from '@/components/store/cart-context'
import { IconArrowRight, IconShield, IconWhatsApp } from '@/components/ui/icons'
import type { DeliveryMethod } from '@/lib/content-defaults'
import { cn, formatMoney } from '@/lib/utils'

type PaystackPopInstance = {
  resumeTransaction: (
    accessCode: string,
    callbacks?: { onSuccess?: (t: { reference?: string }) => void; onCancel?: () => void; onError?: (e: unknown) => void },
  ) => void
}
type PaystackPopCtor = new () => PaystackPopInstance

const SCRIPT = 'https://js.paystack.co/v2/inline.js'
const REMEMBER_KEY = 'mz-checkout-v1'

function loadPaystack(): Promise<PaystackPopCtor> {
  const w = window as unknown as { PaystackPop?: PaystackPopCtor }
  if (w.PaystackPop) return Promise.resolve(w.PaystackPop)
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${SCRIPT}"]`)
    const script = existing ?? document.createElement('script')
    script.addEventListener('load', () => (w.PaystackPop ? resolve(w.PaystackPop) : reject(new Error('Paystack unavailable'))))
    script.addEventListener('error', () => reject(new Error('Paystack failed to load')))
    if (!existing) {
      script.src = SCRIPT
      script.async = true
      document.head.appendChild(script)
    }
  })
}

type Fields = { email: string; name: string; phone: string; line1: string; line2: string; city: string; state: string; notes: string }
type AppliedCode = { code: string; label: string; amount: number; freeShipping: boolean }
const EMPTY: Fields = { email: '', name: '', phone: '', line1: '', line2: '', city: '', state: 'FCT — Abuja', notes: '' }

export function CheckoutForm({
  delivery,
  freeShippingThreshold,
  paystackEnabled,
  whatsappEnabled,
  states,
}: {
  delivery: DeliveryMethod[]
  freeShippingThreshold: number
  paystackEnabled: boolean
  whatsappEnabled: boolean
  states: readonly string[]
}) {
  const { lines, subtotal, currency } = useCart()
  const router = useRouter()
  const methods = delivery.filter((m) => m.enabled)
  const [fields, setFields] = useState<Fields>(EMPTY)
  const [method, setMethod] = useState(methods.find((m) => m.id === 'abuja')?.id ?? methods[0]?.id ?? '')
  const [channel, setChannel] = useState<'paystack' | 'whatsapp'>(paystackEnabled ? 'paystack' : 'whatsapp')
  const [remember, setRemember] = useState(true)
  const [status, setStatus] = useState<'idle' | 'submitting' | 'redirecting'>('idle')
  const [error, setError] = useState<string | null>(null)
  const [hydrated, setHydrated] = useState(false)
  const [codeInput, setCodeInput] = useState('')
  const [applied, setApplied] = useState<AppliedCode | null>(null)
  const [codeError, setCodeError] = useState<string | null>(null)
  const [applying, setApplying] = useState(false)

  const cartItems = useMemo(() => lines.map((l) => ({ productId: l.productId, variantId: l.variantId, quantity: l.quantity })), [lines])

  async function applyCode(code: string) {
    if (!code.trim() || !cartItems.length) return
    setApplying(true)
    setCodeError(null)
    try {
      const res = await fetch('/api/checkout/discount', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, items: cartItems }),
      })
      const data = (await res.json()) as AppliedCode & { error?: string }
      if (!res.ok) {
        setApplied(null)
        setCodeError(data.error ?? 'That code isn’t valid.')
      } else {
        setApplied(data)
        setCodeInput(data.code)
      }
    } catch {
      setCodeError('We couldn’t check that code. Please try again.')
    } finally {
      setApplying(false)
    }
  }

  // Percentage codes depend on the subtotal, so re-check if the bag changes.
  const appliedCode = applied?.code
  useEffect(() => {
    if (appliedCode) void applyCode(appliedCode)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subtotal])

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(REMEMBER_KEY) ?? 'null') as Partial<Fields> | null
      if (saved) setFields((f) => ({ ...f, ...saved, notes: '' }))
    } catch {}
    setHydrated(true)
    if (paystackEnabled) loadPaystack().catch(() => {})
  }, [paystackEnabled])

  const set = (key: keyof Fields) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const value = e.target.value
    setFields((f) => ({ ...f, [key]: value }))
    if (key === 'state' && method !== 'pickup') {
      const target = value === 'FCT — Abuja' ? 'abuja' : 'nationwide'
      if (methods.some((m) => m.id === target)) setMethod(target)
    }
  }

  const selected = methods.find((m) => m.id === method)
  const discount = applied ? Math.min(applied.amount, subtotal) : 0
  const free = Boolean(applied?.freeShipping) || (freeShippingThreshold > 0 && subtotal >= freeShippingThreshold)
  const shipping = selected ? (free ? 0 : selected.fee) : 0
  const total = subtotal - discount + shipping
  const pickup = method === 'pickup'
  const busy = status !== 'idle'

  const itemCount = useMemo(() => lines.reduce((s, l) => s + l.quantity, 0), [lines])

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (busy || !lines.length) return
    setError(null)
    setStatus('submitting')
    try {
      if (remember) {
        const { notes: _n, ...keep } = fields
        localStorage.setItem(REMEMBER_KEY, JSON.stringify(keep))
      } else localStorage.removeItem(REMEMBER_KEY)
    } catch {}

    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: cartItems,
          customer: { email: fields.email, name: fields.name, phone: fields.phone },
          address: { line1: fields.line1, line2: fields.line2, city: fields.city, state: fields.state, notes: fields.notes },
          deliveryMethod: method,
          channel,
          ...(applied ? { discountCode: applied.code } : {}),
        }),
      })
      const data = (await res.json()) as { error?: string; field?: string; reference?: string; accessCode?: string; authorizationUrl?: string; whatsappUrl?: string }
      if (!res.ok || !data.reference) {
        if (data.field === 'discount') {
          setApplied(null)
          setCodeError(data.error ?? null)
        }
        setError(data.error ?? 'Something went wrong. Please try again.')
        setStatus('idle')
        return
      }

      if (channel === 'whatsapp' && data.whatsappUrl) {
        window.open(data.whatsappUrl, '_blank', 'noopener,noreferrer')
        setStatus('redirecting')
        router.push(`/checkout/success?reference=${encodeURIComponent(data.reference)}`)
        return
      }

      const reference = data.reference
      try {
        const Paystack = await loadPaystack()
        const popup = new Paystack()
        popup.resumeTransaction(data.accessCode!, {
          onSuccess: (t) => {
            setStatus('redirecting')
            router.push(`/checkout/success?reference=${encodeURIComponent(t?.reference ?? reference)}`)
          },
          onCancel: () => {
            setStatus('idle')
            setError('Payment was cancelled. Your bag is saved whenever you are ready.')
          },
          onError: () => {
            window.location.href = data.authorizationUrl!
          },
        })
      } catch {
        // Popup unavailable (blocked script, old browser) — fall back to Paystack's hosted checkout.
        setStatus('redirecting')
        window.location.href = data.authorizationUrl!
      }
    } catch {
      setError('We could not reach the server. Please check your connection and try again.')
      setStatus('idle')
    }
  }

  if (hydrated && lines.length === 0 && status === 'idle') {
    return (
      <div className="mx-auto max-w-lg py-24 text-center">
        <Mark tone="ink" className="mx-auto h-16 w-auto" />
        <h2 className="font-display mt-8 text-4xl">Your bag is empty</h2>
        <p className="mt-3 text-muted">Add something beautiful, then return here to check out.</p>
        <div className="mt-8 flex justify-center gap-3">
          <Link href="/shop/bedding" className="btn btn-gloss">
            <span>Shop bedding</span>
          </Link>
          <Link href="/shop/perfume" className="btn btn-outline">
            <span>Shop perfume</span>
          </Link>
        </div>
        <Link href="/shop/chai" className="link-underline mt-5 inline-block text-xs tracking-[0.18em] text-silver-700 uppercase">
          Discover chai
        </Link>
      </div>
    )
  }

  const payLabel = channel === 'paystack' ? `Pay ${formatMoney(total, currency)}` : 'Place order on WhatsApp'

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)] lg:gap-14">
      <form id="checkout-form" onSubmit={onSubmit} className="space-y-5" noValidate={false}>
        <Step n="01" title="Contact">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Email" className="sm:col-span-2">
              <input className="input" type="email" required autoComplete="email" value={fields.email} onChange={set('email')} placeholder="you@example.com" />
            </Field>
            <Field label="Full name">
              <input className="input" required minLength={2} autoComplete="name" value={fields.name} onChange={set('name')} placeholder="Adaeze Okafor" />
            </Field>
            <Field label="Phone (WhatsApp preferred)">
              <input className="input" type="tel" required minLength={7} autoComplete="tel" value={fields.phone} onChange={set('phone')} placeholder="0803 000 0000" />
            </Field>
          </div>
        </Step>

        <Step n="02" title="Delivery">
          <div className="grid gap-3 sm:grid-cols-3" role="radiogroup" aria-label="Delivery method">
            {methods.map((m) => (
              <label
                key={m.id}
                className={cn(
                  'relative flex cursor-pointer flex-col rounded-2xl border p-4 transition-all duration-300',
                  method === m.id
                    ? 'border-plum-600 bg-white shadow-[0_0_0_3px_color-mix(in_oklab,var(--color-plum-400)_20%,transparent)]'
                    : 'border-mist bg-white/60 hover:border-body/25',
                )}
              >
                <input type="radio" name="method" value={m.id} checked={method === m.id} onChange={() => setMethod(m.id)} className="sr-only" />
                <span className="text-[0.9rem] font-medium">{m.label}</span>
                <span className="mt-1 text-xs text-muted">{m.eta}</span>
                <span className="mt-3 text-sm tabular-nums">{free || m.fee === 0 ? 'Complimentary' : formatMoney(m.fee, currency)}</span>
              </label>
            ))}
          </div>
          {!pickup && (
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Field label="Address" className="sm:col-span-2">
                <input className="input" required autoComplete="address-line1" value={fields.line1} onChange={set('line1')} placeholder="House number and street" />
              </Field>
              <Field label="Apartment, estate, landmark (optional)" className="sm:col-span-2">
                <input className="input" autoComplete="address-line2" value={fields.line2} onChange={set('line2')} />
              </Field>
              <Field label="City / Area">
                <input className="input" required autoComplete="address-level2" value={fields.city} onChange={set('city')} placeholder="Lekki Phase 1" />
              </Field>
              <Field label="State">
                <select className="select" required autoComplete="address-level1" value={fields.state} onChange={set('state')}>
                  {states.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
          )}
          <Field label="Order notes or gift message (optional)" className="mt-4">
            <textarea className="textarea min-h-24" value={fields.notes} onChange={set('notes')} maxLength={600} placeholder="A note for the card, delivery instructions…" />
          </Field>
        </Step>

        <Step n="03" title="Payment">
          <div className="grid gap-3" role="radiogroup" aria-label="Payment method">
            {paystackEnabled && (
              <PayOption
                active={channel === 'paystack'}
                onSelect={() => setChannel('paystack')}
                title="Pay securely with Paystack"
                text="Card, bank transfer, USSD or Apple Pay. Your card details never touch our servers."
                icon={<IconShield size={20} />}
              />
            )}
            {whatsappEnabled && (
              <PayOption
                active={channel === 'whatsapp'}
                onSelect={() => setChannel('whatsapp')}
                title="Order via WhatsApp"
                text="We reserve your pieces and confirm payment details with you personally."
                icon={<IconWhatsApp size={20} className="text-[#1ea463]" />}
              />
            )}
            {!paystackEnabled && !whatsappEnabled && (
              <p className="rounded-2xl bg-amber-50 p-4 text-sm text-amber-900">Online payments are being configured. Please contact us to place your order.</p>
            )}
          </div>
          <label className="mt-5 flex items-center gap-3 text-sm text-muted">
            <input type="checkbox" className="check" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
            Remember my details on this device
          </label>
        </Step>

        {error && (
          <p role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-800">
            {error}
          </p>
        )}

        <button type="submit" disabled={busy || (!paystackEnabled && !whatsappEnabled)} className="btn btn-gloss btn-lg w-full lg:hidden">
          <span>{busy ? (status === 'redirecting' ? 'Opening…' : 'Preparing…') : payLabel}</span>
          {!busy && <IconArrowRight size={16} />}
        </button>
      </form>

      <aside className="self-start lg:sticky lg:top-28">
        <div className="glass-light ring-chrome rounded-[2rem] p-6 md:p-8">
          <div className="flex items-baseline justify-between">
            <p className="font-display text-2xl">Order summary</p>
            <span className="micro text-muted">
              {itemCount} item{itemCount === 1 ? '' : 's'}
            </span>
          </div>
          <ul className="mt-6 max-h-[40vh] space-y-4 overflow-y-auto pr-1">
            {lines.map((l) => (
              <li key={l.key} className="flex items-center gap-4">
                <span className="relative h-20 w-16 shrink-0 overflow-hidden rounded-xl bg-pearl-2">
                  {l.image && <Image src={l.image} alt="" fill sizes="64px" className="object-cover" />}
                  <span className="absolute top-1 right-1 grid size-5 place-items-center rounded-full bg-plum-700 text-[0.6rem] text-white">{l.quantity}</span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[0.92rem]">{l.name}</span>
                  {l.variantName && <span className="micro block text-muted">{l.variantName}</span>}
                </span>
                <span className="text-sm tabular-nums">{formatMoney(l.unitPrice * l.quantity, currency)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-6 border-t border-mist pt-5">
            {applied ? (
              <div className="flex items-center justify-between gap-3 rounded-2xl bg-plum-50 px-4 py-3 text-sm ring-1 ring-plum-200">
                <span className="min-w-0">
                  <span className="font-medium tracking-wide">{applied.code}</span>
                  <span className="text-muted"> · {applied.label}</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setApplied(null)
                    setCodeInput('')
                    setCodeError(null)
                  }}
                  className="shrink-0 text-xs text-plum-700 underline-offset-2 hover:underline"
                >
                  Remove
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <input
                  className="input min-w-0 flex-1 uppercase placeholder:normal-case"
                  placeholder="Discount code"
                  aria-label="Discount code"
                  autoComplete="off"
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      void applyCode(codeInput)
                    }
                  }}
                />
                <button type="button" onClick={() => void applyCode(codeInput)} disabled={applying || !codeInput.trim()} className="btn btn-chrome shrink-0">
                  <span>{applying ? 'Checking…' : 'Apply'}</span>
                </button>
              </div>
            )}
            {codeError && (
              <p role="alert" className="mt-2 text-xs text-rose-700">
                {codeError}
              </p>
            )}
          </div>
          <dl className="mt-5 space-y-2.5 border-t border-mist pt-5 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">Subtotal</dt>
              <dd className="tabular-nums">{formatMoney(subtotal, currency)}</dd>
            </div>
            {discount > 0 && applied && (
              <div className="flex justify-between text-plum-700">
                <dt>Discount · {applied.code}</dt>
                <dd className="tabular-nums">−{formatMoney(discount, currency)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-muted">Delivery{selected ? ` · ${selected.label}` : ''}</dt>
              <dd className="tabular-nums">{shipping === 0 ? 'Complimentary' : formatMoney(shipping, currency)}</dd>
            </div>
            <div className="flex items-baseline justify-between border-t border-mist pt-4">
              <dt className="eyebrow text-muted">Total</dt>
              <dd className="font-display text-3xl tabular-nums">{formatMoney(total, currency)}</dd>
            </div>
          </dl>
          <button type="submit" form="checkout-form" disabled={busy || (!paystackEnabled && !whatsappEnabled)} className="btn btn-gloss btn-lg mt-6 hidden w-full lg:inline-flex">
            <span>{busy ? (status === 'redirecting' ? 'Opening…' : 'Preparing…') : payLabel}</span>
            {!busy && <IconArrowRight size={16} />}
          </button>
          <p className="mt-4 flex items-center justify-center gap-2 text-xs text-muted">
            <IconShield size={14} /> Payments secured by Paystack · PCI-DSS Level 1
          </p>
        </div>
      </aside>
    </div>
  )
}

function Step({ n, title, children }: { n: string; title: string; children: React.ReactNode }) {
  return (
    <fieldset className="rounded-[1.8rem] bg-white/70 p-6 ring-1 ring-mist md:p-8">
      <legend className="sr-only">{title}</legend>
      <div className="mb-6 flex items-center gap-4">
        <span className="micro btn-gloss grid size-9 place-items-center rounded-full text-white">{n}</span>
        <p className="font-display text-2xl">{title}</p>
      </div>
      {children}
    </fieldset>
  )
}

function Field({ label, className, children }: { label: string; className?: string; children: React.ReactNode }) {
  return (
    <label className={cn('block', className)}>
      <span className="label">{label}</span>
      {children}
    </label>
  )
}

function PayOption({ active, onSelect, title, text, icon }: { active: boolean; onSelect: () => void; title: string; text: string; icon: React.ReactNode }) {
  return (
    <label
      className={cn(
        'flex cursor-pointer items-start gap-4 rounded-2xl border p-5 transition-all duration-300',
        active ? 'border-plum-600 bg-white shadow-[0_0_0_3px_color-mix(in_oklab,var(--color-plum-400)_20%,transparent)]' : 'border-mist bg-white/60 hover:border-body/25',
      )}
    >
      <input type="radio" name="channel" checked={active} onChange={onSelect} className="sr-only" />
      <span className={cn('grid size-10 shrink-0 place-items-center rounded-full', active ? 'bg-plum-100 text-plum-800' : 'bg-pearl-2 text-body')}>{icon}</span>
      <span>
        <span className="block text-[0.95rem] font-medium">{title}</span>
        <span className="mt-1 block text-sm leading-relaxed text-muted">{text}</span>
      </span>
      <span className={cn('ml-auto mt-1 size-4 shrink-0 rounded-full border-2 transition', active ? 'border-plum-600 bg-plum-600 ring-2 ring-white ring-inset' : 'border-silver-300')} />
    </label>
  )
}
