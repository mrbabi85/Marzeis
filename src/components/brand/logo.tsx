import { cn } from '@/lib/utils'
import { LOCKUP, MARK_PATHS, MARK_VIEWBOX, WORDMARK } from './logo-paths'

export type LogoTone = 'brand' | 'chrome' | 'ink' | 'white'

const TONES: Record<LogoTone, { stroke: string; sage: string; word: string }> = {
  brand: { stroke: '#4d3867', sage: '#6b8a72', word: '#929292' },
  chrome: { stroke: 'url(#mz-amethyst-chrome)', sage: 'url(#mz-sage-gloss)', word: 'url(#mz-chrome)' },
  ink: { stroke: 'url(#mz-amethyst-deep)', sage: '#6b8a72', word: 'url(#mz-silver-deep)' },
  white: { stroke: '#ffffff', sage: '#ffffff', word: '#ffffff' },
}

/**
 * Global SVG gradient definitions used by every logo instance.
 * Rendered once in the root layout (zero-size rather than display:none so gradients resolve).
 */
export function BrandDefs() {
  return (
    <svg aria-hidden width="0" height="0" style={{ position: 'absolute', width: 0, height: 0, overflow: 'hidden' }}>
      <defs>
        <linearGradient id="mz-chrome" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.34" stopColor="#e6e7ec" />
          <stop offset="0.5" stopColor="#9b9ea9" />
          <stop offset="0.6" stopColor="#f4f4f7" />
          <stop offset="1" stopColor="#b6b9c2" />
        </linearGradient>
        <linearGradient id="mz-amethyst-chrome" x1="0" y1="0" x2="0.35" y2="1">
          <stop offset="0" stopColor="#f5efff" />
          <stop offset="0.35" stopColor="#c7abff" />
          <stop offset="0.55" stopColor="#8b5ee0" />
          <stop offset="0.7" stopColor="#e5d8ff" />
          <stop offset="1" stopColor="#a482f0" />
        </linearGradient>
        <linearGradient id="mz-amethyst-deep" x1="0" y1="0" x2="0.3" y2="1">
          <stop offset="0" stopColor="#6d45b0" />
          <stop offset="0.45" stopColor="#4d3867" />
          <stop offset="0.6" stopColor="#2f1d4a" />
          <stop offset="1" stopColor="#5b3a8f" />
        </linearGradient>
        <linearGradient id="mz-silver-deep" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#a9abb4" />
          <stop offset="0.48" stopColor="#6e707a" />
          <stop offset="0.58" stopColor="#9fa1ab" />
          <stop offset="1" stopColor="#7d7f89" />
        </linearGradient>
        <linearGradient id="mz-sage-gloss" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#bfd7c4" />
          <stop offset="0.5" stopColor="#7e9f86" />
          <stop offset="1" stopColor="#56735d" />
        </linearGradient>
      </defs>
    </svg>
  )
}

type MarkProps = {
  tone?: LogoTone
  className?: string
  /** Adds `data-draw` hooks so CSS can animate the strokes being drawn. */
  drawable?: boolean
  strokeWidth?: number
  title?: string
}

export function Mark({ tone = 'brand', className, drawable, strokeWidth = 46, title }: MarkProps) {
  const t = TONES[tone]
  return (
    <svg
      viewBox={MARK_VIEWBOX}
      className={cn('mz-mark', className)}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      fill="none"
    >
      <path className="mk-sage" d={MARK_PATHS.sage} fill={t.sage} />
      <g stroke={t.stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
        <path
          className="mk-outline"
          d={MARK_PATHS.outline}
          strokeLinejoin="miter"
          strokeMiterlimit={8}
          pathLength={drawable ? 1 : undefined}
          data-draw={drawable ? '' : undefined}
        />
        <path className="mk-stem" d={MARK_PATHS.stem} pathLength={drawable ? 1 : undefined} data-draw={drawable ? '' : undefined} />
        <path
          className="mk-leaf"
          d={MARK_PATHS.leaf}
          strokeLinejoin="miter"
          strokeMiterlimit={8}
          pathLength={drawable ? 1 : undefined}
          data-draw={drawable ? '' : undefined}
        />
      </g>
    </svg>
  )
}

export function Wordmark({ tone = 'brand', className, title }: { tone?: LogoTone; className?: string; title?: string }) {
  return (
    <svg
      viewBox={WORDMARK.viewBox}
      className={cn('mz-wordmark', className)}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <path d={WORDMARK.d} fill={TONES[tone].word} />
    </svg>
  )
}

/** Stacked lockup — tulip above wordmark, exactly as the original logo. */
export function LogoStacked({ tone = 'brand', className, title = 'Marzeis' }: { tone?: LogoTone; className?: string; title?: string }) {
  const t = TONES[tone]
  return (
    <svg viewBox={LOCKUP.viewBox} className={className} role="img" aria-label={title}>
      <g transform={LOCKUP.markTransform} fill="none">
        <path d={MARK_PATHS.sage} fill={t.sage} />
        <g stroke={t.stroke} strokeWidth={46} strokeLinecap="round" strokeLinejoin="round">
          <path d={MARK_PATHS.outline} strokeLinejoin="miter" strokeMiterlimit={8} />
          <path d={MARK_PATHS.stem} />
          <path d={MARK_PATHS.leaf} strokeLinejoin="miter" strokeMiterlimit={8} />
        </g>
      </g>
      <path d={LOCKUP.wordmark} fill={t.word} />
    </svg>
  )
}

/** Horizontal lockup for navigation bars. */
export function LogoInline({ tone = 'brand', className, title = 'Marzeis' }: { tone?: LogoTone; className?: string; title?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-[0.45em]', className)} role="img" aria-label={title}>
      <Mark tone={tone} className="h-[1.55em] w-auto shrink-0 -translate-y-[0.08em]" />
      <Wordmark tone={tone} className="h-[0.78em] w-auto" />
    </span>
  )
}
