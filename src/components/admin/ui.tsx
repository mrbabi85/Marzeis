import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string
  title: string
  description?: ReactNode
  actions?: ReactNode
}) {
  return (
    <div className="mb-8 flex flex-col gap-5 md:mb-10 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        {eyebrow && <p className="eyebrow text-plum-700">{eyebrow}</p>}
        <h1 className="font-display mt-3 text-[2.4rem] leading-none tracking-[-0.02em] md:text-5xl">
          <span className="text-chrome-dark">{title}</span>
        </h1>
        {description && <p className="mt-3 max-w-2xl text-sm leading-relaxed text-silver-700">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </div>
  )
}

export function Card({
  title,
  description,
  actions,
  children,
  className,
  bodyClassName,
}: {
  title?: ReactNode
  description?: ReactNode
  actions?: ReactNode
  children: ReactNode
  className?: string
  bodyClassName?: string
}) {
  return (
    <section className={cn('a-card', className)}>
      {(title || actions) && (
        <header className="flex items-start justify-between gap-4 border-b border-body/[0.08] px-5 py-4 md:px-6">
          <div className="min-w-0">
            {title && <h2 className="text-[0.95rem] font-medium">{title}</h2>}
            {description && <p className="mt-1 text-xs leading-relaxed text-silver-600">{description}</p>}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={cn('p-5 md:p-6', bodyClassName)}>{children}</div>
    </section>
  )
}

export function Field({
  label,
  hint,
  children,
  className,
  counter,
}: {
  label: string
  hint?: ReactNode
  children: ReactNode
  className?: string
  counter?: { value: number; max: number }
}) {
  return (
    <label className={cn('block', className)}>
      <span className="a-label flex items-center justify-between gap-2">
        <span>{label}</span>
        {counter && (
          <span className={cn('tracking-normal normal-case', counter.value > counter.max ? 'text-rose-600' : 'text-silver-600')}>
            {counter.value}/{counter.max}
          </span>
        )}
      </span>
      {children}
      {hint && <span className="mt-1.5 block text-xs leading-relaxed text-silver-600">{hint}</span>}
    </label>
  )
}

const TONES: Record<string, string> = {
  published: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  delivered: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  paid: 'bg-plum-100 text-plum-800 ring-plum-200',
  processing: 'bg-sky-50 text-sky-800 ring-sky-200',
  shipped: 'bg-indigo-50 text-indigo-800 ring-indigo-200',
  pending: 'bg-amber-50 text-amber-800 ring-amber-200',
  draft: 'bg-body/[0.05] text-silver-800 ring-body/10',
  archived: 'bg-body/[0.04] text-silver-600 ring-body/10',
  cancelled: 'bg-rose-50 text-rose-700 ring-rose-200',
  failed: 'bg-rose-50 text-rose-700 ring-rose-200',
  admin: 'bg-plum-100 text-plum-800 ring-plum-200',
  staff: 'bg-body/[0.05] text-silver-800 ring-body/10',
  inactive: 'bg-rose-50 text-rose-700 ring-rose-200',
}

export function Badge({ children, tone }: { children: ReactNode; tone?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[0.65rem] font-medium tracking-[0.12em] uppercase ring-1 ring-inset',
        TONES[tone ?? ''] ?? 'bg-body/[0.05] text-silver-800 ring-body/10',
      )}
    >
      {children}
    </span>
  )
}

export function StatusBadge({ status }: { status: string }) {
  return (
    <Badge tone={status}>
      <span className="size-1.5 rounded-full bg-current" />
      {status}
    </Badge>
  )
}

export function Empty({ title, text, action }: { title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
      <span className="grid size-14 place-items-center rounded-full bg-body/[0.04] ring-1 ring-body/10">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" className="text-silver-600" aria-hidden>
          <path d="M12 3c.6 4.5 2.5 6.4 7 7-4.5.6-6.4 2.5-7 7-.6-4.5-2.5-6.4-7-7 4.5-.6 6.4-2.5 7-7Z" />
        </svg>
      </span>
      <p className="font-display mt-5 text-2xl">{title}</p>
      {text && <p className="mt-2 max-w-sm text-sm text-silver-600">{text}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}

export function Initials({ name, className }: { name: string; className?: string }) {
  const initials = name
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
  return <span className={cn('btn-gloss grid shrink-0 place-items-center rounded-full text-[0.7rem] font-medium text-white', className)}>{initials}</span>
}
