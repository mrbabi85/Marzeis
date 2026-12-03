'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { deleteDiscount, saveDiscount, setDiscountActive } from '@/app/admin/actions/discounts'
import { Segmented, Toggle } from '@/components/admin/controls'
import { useToast } from '@/components/admin/toast'
import { Badge, Card, Empty, Field } from '@/components/admin/ui'
import { IconCopy, IconEdit, IconPlus, IconTrash } from '@/components/ui/icons'
import { formatMoney } from '@/lib/utils'

type Kind = 'percent' | 'fixed' | 'free_shipping'
export type DiscountRow = {
  id: string
  code: string
  description: string
  type: Kind
  value: number
  minSubtotal: number
  maxUses: number | null
  usedCount: number
  startsOn: string | null
  endsOn: string | null
  active: boolean
}

const toMajor = (minor: number) => (minor ? String(minor / 100) : '')
const toMinor = (s: string) => {
  const n = Number(s.replace(/[^0-9.]/g, ''))
  return Number.isFinite(n) ? Math.round(n * 100) : 0
}
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Lagos' })

function describe(row: Pick<DiscountRow, 'type' | 'value'>, currency: string) {
  if (row.type === 'percent') return `${row.value}% off`
  if (row.type === 'fixed') return `${formatMoney(row.value, currency)} off`
  return 'Free delivery'
}

function state(row: DiscountRow): { label: string; tone: string } {
  const now = today()
  if (!row.active) return { label: 'Paused', tone: 'draft' }
  if (row.endsOn && row.endsOn < now) return { label: 'Expired', tone: 'archived' }
  if (row.startsOn && row.startsOn > now) return { label: 'Scheduled', tone: 'pending' }
  if (row.maxUses !== null && row.usedCount >= row.maxUses) return { label: 'Used up', tone: 'archived' }
  return { label: 'Live', tone: 'published' }
}

function randomCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const bytes = crypto.getRandomValues(new Uint8Array(6))
  return `MZ${Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('')}`
}

function DiscountEditor({ initial, currency, onDone }: { initial?: DiscountRow; currency: string; onDone: () => void }) {
  const router = useRouter()
  const toast = useToast()
  const [pending, start] = useTransition()
  const [code, setCode] = useState(initial?.code ?? '')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [type, setType] = useState<Kind>(initial?.type ?? 'percent')
  const [percent, setPercent] = useState(initial?.type === 'percent' ? String(initial.value) : '10')
  const [amount, setAmount] = useState(initial?.type === 'fixed' ? toMajor(initial.value) : '')
  const [minSubtotal, setMinSubtotal] = useState(toMajor(initial?.minSubtotal ?? 0))
  const [maxUses, setMaxUses] = useState(initial?.maxUses ? String(initial.maxUses) : '')
  const [startsOn, setStartsOn] = useState(initial?.startsOn ?? '')
  const [endsOn, setEndsOn] = useState(initial?.endsOn ?? '')
  const [active, setActive] = useState(initial?.active ?? true)
  const locked = Boolean(initial && initial.usedCount > 0)

  const save = () => {
    start(async () => {
      const res = await saveDiscount({
        id: initial?.id,
        code,
        description,
        type,
        value: type === 'percent' ? parseInt(percent, 10) || 0 : type === 'fixed' ? toMinor(amount) : 0,
        minSubtotal: toMinor(minSubtotal),
        maxUses: parseInt(maxUses, 10) > 0 ? parseInt(maxUses, 10) : null,
        startsOn: startsOn || null,
        endsOn: endsOn || null,
        active,
      })
      if (!res.ok) return toast({ title: res.error, tone: 'error' })
      toast({ title: res.message ?? 'Saved' })
      onDone()
      router.refresh()
    })
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Code" hint={locked ? 'This code has been used, so its name is fixed.' : 'What customers type at checkout. Letters and numbers, no spaces.'}>
        <div className="flex gap-2">
          <input
            className="a-input font-mono tracking-wider uppercase"
            value={code}
            disabled={locked}
            onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''))}
            placeholder="e.g. WELCOME10"
            maxLength={30}
          />
          {!locked && (
            <button type="button" onClick={() => setCode(randomCode())} className="btn btn-chrome btn-sm shrink-0">
              <span>Generate</span>
            </button>
          )}
        </div>
      </Field>
      <Field label="Note (only you see this)">
        <input className="a-input" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="e.g. Instagram giveaway, December" maxLength={200} />
      </Field>
      <div className="sm:col-span-2">
        <span className="a-label">Type of discount</span>
        <Segmented
          value={type}
          onChange={setType}
          className="max-w-lg"
          options={[
            { value: 'percent', label: '% off' },
            { value: 'fixed', label: `${currency} off` },
            { value: 'free_shipping', label: 'Free delivery' },
          ]}
        />
      </div>
      {type === 'percent' && (
        <Field label="Percentage off">
          <input className="a-input tabular-nums" inputMode="numeric" value={percent} onChange={(e) => setPercent(e.target.value.replace(/\D/g, '').slice(0, 3))} />
        </Field>
      )}
      {type === 'fixed' && (
        <Field label={`Amount off (${currency})`} hint={toMinor(amount) ? `${formatMoney(toMinor(amount), currency)} off the order` : undefined}>
          <input className="a-input tabular-nums" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="e.g. 5000" />
        </Field>
      )}
      <Field label={`Minimum order (${currency})`} hint="Leave empty for no minimum." className={type === 'free_shipping' ? 'sm:col-start-1' : undefined}>
        <input className="a-input tabular-nums" inputMode="decimal" value={minSubtotal} onChange={(e) => setMinSubtotal(e.target.value)} placeholder="No minimum" />
      </Field>
      <Field label="Usage limit" hint={initial ? `Used ${initial.usedCount} time${initial.usedCount === 1 ? '' : 's'} so far. Leave empty for unlimited.` : 'Total paid orders that can use it. Leave empty for unlimited.'}>
        <input className="a-input tabular-nums" inputMode="numeric" value={maxUses} onChange={(e) => setMaxUses(e.target.value.replace(/\D/g, ''))} placeholder="Unlimited" />
      </Field>
      <Field label="Starts" hint="Optional">
        <input type="date" className="a-input" value={startsOn} onChange={(e) => setStartsOn(e.target.value)} />
      </Field>
      <Field label="Ends" hint="Optional — the code stops working after this day">
        <input type="date" className="a-input" value={endsOn} min={startsOn || undefined} onChange={(e) => setEndsOn(e.target.value)} />
      </Field>
      <div className="sm:col-span-2">
        <Toggle checked={active} onChange={setActive} label="Code is on" description="Switch off to pause a code without deleting it." />
      </div>
      <div className="flex gap-2 sm:col-span-2">
        <button type="button" onClick={save} disabled={pending || code.length < 3} className="btn btn-gloss btn-sm">
          <span>{pending ? 'Saving…' : initial ? 'Save code' : 'Create code'}</span>
        </button>
        <button type="button" onClick={onDone} className="btn btn-chrome btn-sm">
          <span>Cancel</span>
        </button>
      </div>
    </div>
  )
}

export function DiscountManager({ rows, currency }: { rows: DiscountRow[]; currency: string }) {
  const router = useRouter()
  const toast = useToast()
  const [editing, setEditing] = useState<string | null>(null)
  const [pending, start] = useTransition()

  const run = (work: () => Promise<{ ok: boolean; message?: string; error?: string }>) =>
    start(async () => {
      const res = await work()
      if (!res.ok) return toast({ title: res.error ?? 'Something went wrong', tone: 'error' })
      toast({ title: res.message ?? 'Done' })
      router.refresh()
    })

  const remove = (row: DiscountRow) => {
    const note = row.usedCount ? ` It has been used ${row.usedCount} time${row.usedCount === 1 ? '' : 's'}; past orders keep their discount.` : ''
    if (!window.confirm(`Delete ${row.code}?${note}`)) return
    run(() => deleteDiscount(row.id))
  }

  const copy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code)
      toast({ title: `${code} copied` })
    } catch {
      /* clipboard blocked — nothing to do */
    }
  }

  return (
    <div className="space-y-6">
      {editing === 'new' ? (
        <Card title="New discount code">
          <DiscountEditor currency={currency} onDone={() => setEditing(null)} />
        </Card>
      ) : (
        <button type="button" onClick={() => setEditing('new')} className="btn btn-gloss btn-sm">
          <IconPlus size={15} />
          <span>New code</span>
        </button>
      )}
      <Card title="Codes" description={`${rows.length} code${rows.length === 1 ? '' : 's'}`} bodyClassName="p-0">
        {rows.length === 0 ? (
          <Empty title="No codes yet" text="Create a code to share with customers — on Instagram, WhatsApp or in the Atelier Letter." />
        ) : (
          <ul className="divide-y divide-body/[0.08]">
            {rows.map((row) => {
              const s = state(row)
              return (
                <li key={row.id} className="px-5 py-4 md:px-6">
                  {editing === row.id ? (
                    <DiscountEditor initial={row} currency={currency} onDone={() => setEditing(null)} />
                  ) : (
                    <div className={`flex flex-wrap items-center gap-x-4 gap-y-2 ${pending ? 'opacity-60' : ''}`}>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <button type="button" onClick={() => copy(row.code)} className="inline-flex items-center gap-1.5 font-mono text-[0.95rem] font-medium tracking-wider" title="Copy code">
                            {row.code}
                            <IconCopy size={13} className="text-silver-600" />
                          </button>
                          <Badge tone={s.tone}>{s.label}</Badge>
                        </div>
                        <p className="mt-1 text-xs text-silver-600">
                          {describe(row, currency)}
                          {row.minSubtotal > 0 && ` · orders over ${formatMoney(row.minSubtotal, currency)}`}
                          {` · used ${row.usedCount}${row.maxUses ? ` of ${row.maxUses}` : ''}`}
                          {row.startsOn && ` · from ${row.startsOn}`}
                          {row.endsOn && ` · until ${row.endsOn}`}
                          {row.description && ` · ${row.description}`}
                        </p>
                      </div>
                      <div className="w-36">
                        <Toggle checked={row.active} onChange={(v) => run(() => setDiscountActive(row.id, v))} label={row.active ? 'On' : 'Paused'} />
                      </div>
                      <button type="button" onClick={() => setEditing(row.id)} className="grid size-9 place-items-center rounded-lg text-silver-700 hover:bg-body/[0.055] hover:text-body" title="Edit">
                        <IconEdit size={15} />
                      </button>
                      <button type="button" onClick={() => remove(row)} className="grid size-9 place-items-center rounded-lg text-silver-700 hover:bg-rose-50 hover:text-rose-600" title="Delete">
                        <IconTrash size={15} />
                      </button>
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </Card>
    </div>
  )
}
