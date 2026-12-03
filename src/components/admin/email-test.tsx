'use client'

import { useState, useTransition } from 'react'
import { sendTestEmailAction } from '@/app/admin/actions/email'
import { useToast } from '@/components/admin/toast'

export function EmailTest({ defaultTo, disabled }: { defaultTo: string; disabled?: boolean }) {
  const toast = useToast()
  const [to, setTo] = useState(defaultTo)
  const [pending, start] = useTransition()

  const send = () =>
    start(async () => {
      const res = await sendTestEmailAction(to)
      toast(res.ok ? { title: res.message ?? 'Sent' } : { title: res.error, tone: 'error' })
    })

  return (
    <div className="flex gap-2">
      <input className="a-input min-w-0 flex-1" type="email" value={to} onChange={(e) => setTo(e.target.value)} aria-label="Send a test email to" disabled={disabled} />
      <button type="button" onClick={send} disabled={pending || disabled || !to} className="btn btn-chrome btn-sm shrink-0">
        <span>{pending ? 'Sending…' : 'Send test'}</span>
      </button>
    </div>
  )
}
