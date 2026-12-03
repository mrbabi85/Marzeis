'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { changePassword, updateProfile } from '@/app/admin/actions/account'
import { useToast } from '@/components/admin/toast'
import { Card, Field } from '@/components/admin/ui'

export function AccountForms({ name: initialName, email: initialEmail }: { name: string; email: string }) {
  const router = useRouter()
  const toast = useToast()
  const [pending, start] = useTransition()
  const [name, setName] = useState(initialName)
  const [email, setEmail] = useState(initialEmail)
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card title="Profile">
        <div className="grid gap-4">
          <Field label="Name">
            <input className="a-input" value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field label="Email (used to sign in)">
            <input className="a-input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <button
            type="button"
            disabled={pending}
            onClick={() =>
              start(async () => {
                const res = await updateProfile({ name, email })
                if (!res.ok) return toast({ title: res.error, tone: 'error' })
                toast({ title: res.message ?? 'Saved' })
                router.refresh()
              })
            }
            className="btn btn-gloss btn-sm justify-self-start"
          >
            <span>Save profile</span>
          </button>
        </div>
      </Card>
      <Card title="Password">
        <div className="grid gap-4">
          <Field label="Current password">
            <input className="a-input" type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} />
          </Field>
          <Field label="New password" hint="At least 10 characters. A short phrase is stronger than a word.">
            <input className="a-input" type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} />
          </Field>
          <Field label="Confirm new password">
            <input className="a-input" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          </Field>
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              if (next !== confirm) return toast({ title: 'The new passwords don’t match', tone: 'error' })
              start(async () => {
                const res = await changePassword({ current, next })
                if (!res.ok) return toast({ title: res.error, tone: 'error' })
                toast({ title: res.message ?? 'Password changed' })
                setCurrent('')
                setNext('')
                setConfirm('')
              })
            }}
            className="btn btn-chrome btn-sm justify-self-start"
          >
            <span>Change password</span>
          </button>
        </div>
      </Card>
    </div>
  )
}
