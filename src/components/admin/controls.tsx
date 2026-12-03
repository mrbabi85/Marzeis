'use client'

import { cn } from '@/lib/utils'

export function Toggle({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean
  onChange: (value: boolean) => void
  label: string
  description?: string
}) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 py-1">
      <span>
        <span className="block text-sm">{label}</span>
        {description && <span className="mt-0.5 block text-xs text-silver-600">{description}</span>}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition-colors duration-300',
          checked ? 'bg-gradient-to-b from-plum-400 to-plum-600 shadow-[inset_0_1px_0_rgba(255,255,255,0.4)]' : 'bg-body/[0.12]',
        )}
      >
        <span
          className={cn(
            'absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow-[0_1px_3px_rgba(23,18,31,0.28)] transition-transform duration-300 ease-[var(--ease-spring)]',
            checked && 'translate-x-5',
          )}
        />
      </button>
    </label>
  )
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  className,
}: {
  value: T
  onChange: (value: T) => void
  options: { value: T; label: string }[]
  className?: string
}) {
  return (
    <div className={cn('grid rounded-xl bg-body/[0.04] p-1 ring-1 ring-body/10', className)} style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }} role="radiogroup">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            'h-9 rounded-lg text-[0.78rem] transition-all duration-300',
            value === o.value ? 'bg-white text-body shadow-[0_1px_2px_rgba(23,18,31,0.08)] ring-1 ring-plum-300/60' : 'text-silver-700 hover:text-body',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
