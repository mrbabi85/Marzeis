'use client'

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { deleteMessage, deleteSubscriber, setMessageHandled } from '@/app/admin/actions/inbox'
import { useToast } from '@/components/admin/toast'
import { IconCheck, IconInbox, IconTrash } from '@/components/ui/icons'

export function MessageActions({ id, handled }: { id: string; handled: boolean }) {
  const [pending, start] = useTransition()
  const router = useRouter()
  const toast = useToast()
  const run = (fn: () => Promise<{ ok: boolean; error?: string; message?: string }>) =>
    start(async () => {
      const res = await fn()
      if (!res.ok) return toast({ title: res.error ?? 'Something went wrong', tone: 'error' })
      toast({ title: res.message ?? 'Done' })
      router.refresh()
    })
  return (
    <div className={`flex gap-2 ${pending ? 'pointer-events-none opacity-50' : ''}`}>
      <button type="button" onClick={() => run(() => setMessageHandled(id, !handled))} className="btn btn-chrome btn-sm">
        {handled ? <IconInbox size={14} /> : <IconCheck size={14} />}
        <span>{handled ? 'Reopen' : 'Mark handled'}</span>
      </button>
      <button
        type="button"
        onClick={() => window.confirm('Delete this message?') && run(() => deleteMessage(id))}
        className="grid size-[2.6rem] place-items-center rounded-full text-silver-700 hover:bg-rose-50 hover:text-rose-600"
        aria-label="Delete message"
      >
        <IconTrash size={15} />
      </button>
    </div>
  )
}

export function SubscriberDelete({ id, email }: { id: string; email: string }) {
  const [pending, start] = useTransition()
  const router = useRouter()
  const toast = useToast()
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        if (!window.confirm(`Remove ${email} from the newsletter?`)) return
        start(async () => {
          const res = await deleteSubscriber(id)
          if (!res.ok) return toast({ title: res.error, tone: 'error' })
          toast({ title: res.message ?? 'Removed' })
          router.refresh()
        })
      }}
      className="grid size-8 place-items-center rounded-lg text-silver-600 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40"
      aria-label={`Remove ${email}`}
    >
      <IconTrash size={14} />
    </button>
  )
}
