import type { CSSProperties, ReactNode } from 'react'
import { RevealLines } from '@/components/ui/rich'
import { cn } from '@/lib/utils'

export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  index,
  tone = 'light',
  align = 'left',
  action,
  as: Tag = 'h2',
  className,
}: {
  eyebrow: string
  title: string
  subtitle?: string
  index?: string
  tone?: 'light' | 'dark'
  align?: 'left' | 'center'
  action?: ReactNode
  as?: 'h1' | 'h2'
  className?: string
}) {
  const dark = tone === 'dark'
  return (
    <div
      className={cn(
        'flex flex-col gap-8',
        align === 'center' ? 'items-center text-center' : 'md:flex-row md:items-end md:justify-between',
        className,
      )}
    >
      <div className={cn('max-w-3xl', align === 'center' && 'mx-auto')}>
        <p data-reveal className={cn('eyebrow flex items-center gap-3', align === 'center' && 'justify-center', dark ? 'text-plum-300' : 'text-plum-600')}>
          {index && <span className="opacity-55">({index})</span>}
          <span className={cn('h-px w-8', dark ? 'bg-plum-300/50' : 'bg-plum-600/40')} />
          {eyebrow}
        </p>
        <Tag
          className={cn(
            'font-display mt-6 text-[clamp(2.4rem,5.6vw,4.8rem)] leading-[0.98] tracking-[-0.025em]',
            dark ? 'text-white' : 'em-amethyst text-body',
          )}
        >
          <RevealLines text={title} lineClassName={dark ? 'text-chrome' : undefined} />
        </Tag>
        {subtitle && (
          <p
            data-reveal
            style={{ '--d': '160ms' } as CSSProperties}
            className={cn('mt-6 max-w-xl text-[0.98rem] leading-relaxed', align === 'center' && 'mx-auto', dark ? 'text-silver-400' : 'text-muted')}
          >
            {subtitle}
          </p>
        )}
      </div>
      {action && (
        <div data-reveal style={{ '--d': '220ms' } as CSSProperties} className="shrink-0">
          {action}
        </div>
      )}
    </div>
  )
}
