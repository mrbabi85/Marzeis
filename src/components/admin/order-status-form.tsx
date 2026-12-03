'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { updateOrder } from '@/app/admin/actions/orders'
import { useToast } from '@/components/admin/toast'
import { Field } from '@/components/admin/ui'

type Status = 'pending' | 'paid' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'failed'

const LABELS: Record<Status, string> = {
  pending: 'Awaiting payment',
  paid: 'Paid — to prepare',
  processing: 'Processing',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
  failed: 'Failed',
}

const NEXT: Partial<Record<Status, Status>> = { pending: 'paid', paid: 'processing', processing: 'shipped', shipped: 'delivered' }

export function OrderStatusForm({ id, status: initialStatus, notes: initialNotes }: { id: string; status: Status; notes: string }) {
  const router = useRouter()
  const toast = useToast()
  const [pending, start] = useTransition()
  const [status, setStatus] = useState<Status>(initialStatus)
  const [notes, setNotes] = useState(initialNotes)
  const next = NEXT[initialStatus]

  const save = (value: Status) =>
    start(async () => {
      const res = await updateOrder({ id, status: value, internalNotes: notes })
      if (!res.ok) return toast({ title: res.error, tone: 'error' })
      setStatus(value)
      toast({ title: res.message ?? 'Saved' })
      router.refresh()
    })

  return (
    <div className="space-y-4">
      {next && (
        <button type="button" onClick={() => save(next)} disabled={pending} className="btn btn-gloss btn-sm w-full">
          <span>Mark as {LABELS[next].toLowerCase()}</span>
        </button>
      )}
      <Field label="Status">
        <select className="a-select" value={status} onChange={(e) => setStatus(e.target.value as Status)}>
          {(Object.keys(LABELS) as Status[]).map((s) => (
            <option key={s} value={s}>
              {LABELS[s]}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Internal notes" hint="Only the team sees these — tracking numbers, courier, special requests.">
        <textarea className="a-textarea min-h-28" value={notes} onChange={(e) => setNotes(e.target.value)} />
      </Field>
      <button type="button" onClick={() => save(status)} disabled={pending} className="btn btn-chrome btn-sm w-full">
        <span>{pending ? 'Saving…' : 'Save status & notes'}</span>
      </button>
      <p className="text-xs leading-relaxed text-silver-600">
        Marking an order paid deducts its stock; cancelling a paid order returns the stock to inventory.
      </p>
    </div>
  )
}
