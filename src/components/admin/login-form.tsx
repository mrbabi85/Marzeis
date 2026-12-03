'use client'

import { useActionState, useState } from 'react'
import { login, type LoginState } from '@/app/admin/actions/auth'
import { IconArrowRight, IconEye, IconEyeOff } from '@/components/ui/icons'

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, null)
  const [show, setShow] = useState(false)
  // Controlled so a failed attempt doesn't wipe it — React resets uncontrolled fields after every action.
  const [email, setEmail] = useState('')

  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="next" value={next} />
      <label className="block">
        <span className="a-label">Email</span>
        <input
          name="email"
          type="email"
          required
          autoComplete="username"
          autoFocus
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="a-input h-12"
          aria-invalid={state?.field === 'email' || undefined}
          placeholder="you@marzeis.com"
        />
      </label>
      <label className="block">
        <span className="a-label">Password</span>
        <span className="relative block">
          <input
            name="password"
            type={show ? 'text' : 'password'}
            required
            autoComplete="current-password"
            aria-invalid={state?.field === 'password' || undefined}
            className="a-input h-12 pr-12"
          />
          <button
            type="button"
            onClick={() => setShow((v) => !v)}
            className="absolute top-1/2 right-2 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-silver-700 hover:text-body"
            aria-label={show ? 'Hide password' : 'Show password'}
          >
            {show ? <IconEyeOff size={17} /> : <IconEye size={17} />}
          </button>
        </span>
      </label>
      <div aria-live="polite" className="min-h-5">
        {state?.error && <p className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-sm leading-relaxed text-rose-700 ring-1 ring-rose-200">{state.error}</p>}
      </div>
      <button type="submit" disabled={pending} className="btn btn-gloss btn-lg w-full">
        <span>{pending ? 'Signing in…' : 'Enter the console'}</span>
        {!pending && <IconArrowRight size={16} />}
      </button>
    </form>
  )
}
