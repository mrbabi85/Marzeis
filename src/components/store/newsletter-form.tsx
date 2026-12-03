'use client'

import { useActionState } from 'react'
import { subscribe, type NewsletterState } from '@/app/actions/newsletter'
import { IconArrowRight, IconCheck } from '@/components/ui/icons'
import { cn } from '@/lib/utils'

export function NewsletterForm({ className, source = 'footer' }: { className?: string; source?: string }) {
  const [state, action, pending] = useActionState<NewsletterState, FormData>(subscribe, null)

  return (
    <form action={action} className={cn('relative', className)}>
      <input type="hidden" name="source" value={source} />
      <input type="text" name="company" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <label htmlFor={`nl-${source}`} className="sr-only">
        Email address
      </label>
      <div className="glass-silver frame-plum flex h-16 items-center rounded-full pr-2 pl-6">
        <input
          id={`nl-${source}`}
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="Your email address"
          className="min-w-0 flex-1 bg-transparent text-[0.95rem] text-body outline-none placeholder:text-body/35"
        />
        <button type="submit" disabled={pending || state?.ok} className="btn btn-gloss btn-sm h-12 shrink-0">
          <span>{state?.ok ? 'Joined' : pending ? 'Joining…' : 'Join'}</span>
          {state?.ok ? <IconCheck size={15} /> : <IconArrowRight size={15} />}
        </button>
      </div>
      <p aria-live="polite" className={cn('mt-3 min-h-5 pl-6 text-xs', state?.ok ? 'text-plum-700' : 'text-rose-600')}>
        {state?.message}
      </p>
    </form>
  )
}
