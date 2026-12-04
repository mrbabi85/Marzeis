'use client'

import { useActionState } from 'react'
import { sendMessage, type ContactState } from '@/app/actions/contact'
import { IconArrowRight, IconCheck } from '@/components/ui/icons'
import { cn } from '@/lib/utils'

export function ContactForm() {
  const [state, action, pending] = useActionState<ContactState, FormData>(sendMessage, null)

  if (state?.ok) {
    return (
      <div className="flex min-h-[24rem] flex-col items-center justify-center rounded-[2rem] bg-white/70 p-10 text-center ring-1 ring-mist">
        <span className="btn-gloss grid size-16 place-items-center rounded-full text-white">
          <IconCheck size={26} />
        </span>
        <p className="font-display mt-6 text-3xl">Message received</p>
        <p className="mt-2 max-w-sm text-muted">{state.message}</p>
      </div>
    )
  }

  return (
    <form action={action} className="rounded-[2rem] bg-white/70 p-6 ring-1 ring-mist md:p-9">
      <input type="text" name="company" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="label">Name</span>
          <input name="name" required minLength={2} autoComplete="name" className="input" />
        </label>
        <label className="block">
          <span className="label">Email</span>
          <input name="email" type="email" required autoComplete="email" className="input" />
        </label>
        <label className="block">
          <span className="label">Phone (optional)</span>
          <input name="phone" type="tel" autoComplete="tel" className="input" />
        </label>
        <label className="block">
          <span className="label">Subject</span>
          <select name="subject" className="select" defaultValue="General enquiry">
            <option>General enquiry</option>
            <option>Help choosing a fragrance</option>
            <option>Bedding sizes & materials</option>
            <option>Chai blends & gift sets</option>
            <option>An existing order</option>
            <option>Gifting & corporate orders</option>
            <option>Press & partnerships</option>
          </select>
        </label>
        <label className="block sm:col-span-2">
          <span className="label">Message</span>
          <textarea name="message" required minLength={10} className="textarea min-h-40" placeholder="How can we help?" />
        </label>
      </div>
      <p aria-live="polite" className={cn('mt-4 min-h-5 text-sm', state && !state.ok ? 'text-rose-700' : 'text-muted')}>
        {state?.message}
      </p>
      <button type="submit" disabled={pending} className="btn btn-gloss btn-lg mt-2 w-full sm:w-auto">
        <span>{pending ? 'Sending…' : 'Send message'}</span>
        {!pending && <IconArrowRight size={16} />}
      </button>
    </form>
  )
}
