'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { saveSettings } from '@/app/admin/actions/content'
import { Toggle } from '@/components/admin/controls'
import { useToast } from '@/components/admin/toast'
import { Card, Field } from '@/components/admin/ui'
import { IconPlus, IconTrash } from '@/components/ui/icons'
import type { DeliveryMethod, Settings } from '@/lib/content-defaults'
import { formatMoney, slugify } from '@/lib/utils'

type DeliveryDraft = Omit<DeliveryMethod, 'fee'> & { fee: string; key: string }

const toMajor = (minor: number) => String(minor / 100)
const toMinor = (s: string) => {
  const n = parseFloat(s.replace(/[^0-9.]/g, ''))
  return Number.isFinite(n) ? Math.round(n * 100) : 0
}

export function SettingsForm({ initial }: { initial: Settings }) {
  const router = useRouter()
  const toast = useToast()
  const [pending, start] = useTransition()
  const [s, setS] = useState(initial)
  const [delivery, setDelivery] = useState<DeliveryDraft[]>(initial.delivery.map((d) => ({ ...d, fee: toMajor(d.fee), key: d.id })))
  const [freeThreshold, setFreeThreshold] = useState(toMajor(initial.freeShippingThreshold))
  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => setS((prev) => ({ ...prev, [k]: v }))
  const setSocial = (k: keyof Settings['social'], v: string) => setS((prev) => ({ ...prev, social: { ...prev.social, [k]: v.trim() } }))
  const setMethod = (key: string, patch: Partial<DeliveryDraft>) => setDelivery((list) => list.map((d) => (d.key === key ? { ...d, ...patch } : d)))

  const save = () =>
    start(async () => {
      const res = await saveSettings({
        ...s,
        whatsappNumber: s.whatsappNumber.replace(/\D/g, ''),
        delivery: delivery.map(({ key: _k, fee, ...d }) => ({ ...d, id: d.id || slugify(d.label), fee: toMinor(fee) })),
        freeShippingThreshold: toMinor(freeThreshold),
      })
      if (!res.ok) return toast({ title: res.error, tone: 'error' })
      toast({ title: res.message ?? 'Saved' })
      router.refresh()
    })

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Store">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Store name">
              <input className="a-input" value={s.storeName} onChange={(e) => set('storeName', e.target.value)} />
            </Field>
            <Field label="Currency" hint="Must match your Paystack account currency.">
              <select className="a-select" value={s.currency} onChange={(e) => set('currency', e.target.value as Settings['currency'])}>
                <option value="NGN">NGN — Nigerian Naira</option>
                <option value="GHS">GHS — Ghanaian Cedi</option>
                <option value="ZAR">ZAR — South African Rand</option>
                <option value="KES">KES — Kenyan Shilling</option>
                <option value="USD">USD — US Dollar</option>
              </select>
            </Field>
            <Field label="Low-stock alert at" hint="Products at or below this quantity are flagged.">
              <input className="a-input tabular-nums" inputMode="numeric" value={s.lowStockThreshold} onChange={(e) => set('lowStockThreshold', parseInt(e.target.value.replace(/\D/g, ''), 10) || 0)} />
            </Field>
          </div>
        </Card>

        <Card title="WhatsApp concierge" description="Powers the floating chat button, product questions and WhatsApp orders.">
          <div className="grid gap-4">
            <Field label="WhatsApp number" hint="Digits only, with country code and no leading zero — e.g. 2348012345678.">
              <input className="a-input font-mono" inputMode="tel" value={s.whatsappNumber} onChange={(e) => set('whatsappNumber', e.target.value.replace(/[^\d]/g, ''))} placeholder="2348012345678" />
            </Field>
            <Field label="Greeting">
              <input className="a-input" value={s.whatsappGreeting} onChange={(e) => set('whatsappGreeting', e.target.value)} />
            </Field>
            <Field label="Business hours">
              <input className="a-input" value={s.businessHours} onChange={(e) => set('businessHours', e.target.value)} />
            </Field>
          </div>
        </Card>

        <Card title="Contact details">
          <div className="grid gap-4">
            <Field label="Email">
              <input className="a-input" type="email" value={s.contactEmail} onChange={(e) => set('contactEmail', e.target.value.trim())} />
            </Field>
            <Field label="Phone">
              <input className="a-input" value={s.contactPhone} onChange={(e) => set('contactPhone', e.target.value)} />
            </Field>
            <Field label="Studio address">
              <input className="a-input" value={s.address} onChange={(e) => set('address', e.target.value)} />
            </Field>
          </div>
        </Card>

        <Card title="Social profiles" description="Full URLs. Shown in the footer and linked in structured data.">
          <div className="grid gap-4">
            {(['instagram', 'tiktok', 'facebook', 'x', 'pinterest'] as const).map((k) => (
              <Field key={k} label={k === 'x' ? 'X (Twitter)' : k}>
                <input className="a-input" value={s.social[k]} onChange={(e) => setSocial(k, e.target.value)} placeholder={`https://${k === 'x' ? 'x' : k}.com/marzeis`} />
              </Field>
            ))}
          </div>
        </Card>
      </div>

      <Card
        title="Delivery"
        description="Methods offered at checkout. Pickup is always free."
        actions={
          <button
            type="button"
            onClick={() => setDelivery((list) => [...list, { key: crypto.randomUUID(), id: '', label: '', description: '', fee: '0', eta: '', enabled: true }])}
            className="btn btn-chrome btn-sm"
          >
            <IconPlus size={14} />
            <span>Add method</span>
          </button>
        }
      >
        <div className="space-y-3">
          {delivery.map((d) => (
            <div key={d.key} className="grid gap-3 rounded-2xl bg-body/[0.02] p-4 ring-1 ring-body/[0.08] md:grid-cols-[1fr_1.4fr_0.8fr_1fr_auto] md:items-end">
              <Field label="Label">
                <input className="a-input" value={d.label} onChange={(e) => setMethod(d.key, { label: e.target.value, id: d.id || slugify(e.target.value) })} />
              </Field>
              <Field label="Description">
                <input className="a-input" value={d.description} onChange={(e) => setMethod(d.key, { description: e.target.value })} />
              </Field>
              <Field label={`Fee (${s.currency})`}>
                <input className="a-input tabular-nums" inputMode="decimal" value={d.fee} onChange={(e) => setMethod(d.key, { fee: e.target.value })} />
              </Field>
              <Field label="Delivery time">
                <input className="a-input" value={d.eta} onChange={(e) => setMethod(d.key, { eta: e.target.value })} />
              </Field>
              <div className="flex items-center gap-3 pb-1">
                <Toggle checked={d.enabled} onChange={(v) => setMethod(d.key, { enabled: v })} label="" />
                <button
                  type="button"
                  onClick={() => setDelivery((list) => list.filter((x) => x.key !== d.key))}
                  className="grid size-10 place-items-center rounded-xl text-silver-700 hover:bg-rose-50 hover:text-rose-600"
                  aria-label="Remove method"
                >
                  <IconTrash size={15} />
                </button>
              </div>
            </div>
          ))}
        </div>
        <Field label={`Complimentary delivery above (${s.currency})`} className="mt-5 max-w-sm" hint={toMinor(freeThreshold) ? `Orders over ${formatMoney(toMinor(freeThreshold), s.currency)} ship free. Set 0 to disable.` : 'Free delivery is off.'}>
          <input className="a-input tabular-nums" inputMode="decimal" value={freeThreshold} onChange={(e) => setFreeThreshold(e.target.value)} />
        </Field>
      </Card>

      <div className="a-card sticky bottom-3 z-20 flex items-center gap-3 p-4 backdrop-blur-xl">
        <button type="button" onClick={save} disabled={pending} className="btn btn-gloss btn-sm">
          <span>{pending ? 'Saving…' : 'Save settings'}</span>
        </button>
        <p className="text-xs text-silver-600">Changes apply across the storefront and checkout immediately.</p>
      </div>
    </div>
  )
}
