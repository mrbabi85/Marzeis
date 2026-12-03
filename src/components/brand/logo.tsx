import { cn } from '@/lib/utils'
import { LOCKUP, MARK, TAGLINE, WORDMARK } from './logo-paths'

/**
 * Brand colours from the official logo artwork: indigo #3622A6, off-white #E8F1EE, gold #DDC390.
 * - brand: flat indigo
 * - ink:   glossy indigo — the default on the silver site
 * - chrome: light glossy lilac/silver for dark or photographic backgrounds
 * - white: the artwork's off-white
 * - gold:  glossy gold, as in the gold-on-indigo artwork
 */
export type LogoTone = 'brand' | 'ink' | 'chrome' | 'white' | 'gold'

const TONES: Record<LogoTone, { mark: string; word: string }> = {
  brand: { mark: '#3622A6', word: '#3622A6' },
  ink: { mark: 'url(#mz-indigo)', word: 'url(#mz-indigo)' },
  chrome: { mark: 'url(#mz-indigo-chrome)', word: 'url(#mz-chrome)' },
  white: { mark: '#E8F1EE', word: '#E8F1EE' },
  gold: { mark: 'url(#mz-gold)', word: 'url(#mz-gold)' },
}

/**
 * Global SVG gradient definitions used by every logo instance.
 * Rendered once in the root layout (zero-size rather than display:none so gradients resolve).
 */
export function BrandDefs() {
  return (
    <svg aria-hidden width="0" height="0" style={{ position: 'absolute', width: 0, height: 0, overflow: 'hidden' }}>
      <defs>
        <linearGradient id="mz-indigo" x1="0" y1="0" x2="0.25" y2="1">
          <stop offset="0" stopColor="#5a47d6" />
          <stop offset="0.42" stopColor="#3622a6" />
          <stop offset="0.6" stopColor="#28188a" />
          <stop offset="1" stopColor="#4330bd" />
        </linearGradient>
        <linearGradient id="mz-indigo-chrome" x1="0" y1="0" x2="0.35" y2="1">
          <stop offset="0" stopColor="#f3f0ff" />
          <stop offset="0.35" stopColor="#c4b8ff" />
          <stop offset="0.55" stopColor="#7d6ae6" />
          <stop offset="0.7" stopColor="#e3ddff" />
          <stop offset="1" stopColor="#a395f2" />
        </linearGradient>
        <linearGradient id="mz-chrome" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.34" stopColor="#e6e7ec" />
          <stop offset="0.5" stopColor="#9b9ea9" />
          <stop offset="0.6" stopColor="#f4f4f7" />
          <stop offset="1" stopColor="#b6b9c2" />
        </linearGradient>
        <linearGradient id="mz-gold" x1="0" y1="0" x2="0.25" y2="1">
          <stop offset="0" stopColor="#f3e3bb" />
          <stop offset="0.45" stopColor="#ddc390" />
          <stop offset="0.6" stopColor="#c2a364" />
          <stop offset="1" stopColor="#e4cc98" />
        </linearGradient>
      </defs>
    </svg>
  )
}

type MarkProps = {
  tone?: LogoTone
  className?: string
  /** Adds `data-draw` hooks so CSS can draw the outlines before the shapes fill in (see .intro). */
  drawable?: boolean
  /** Outline width used while drawing, in mark units (the mark is ~950 units wide). */
  strokeWidth?: number
  title?: string
}

const MARK_PARTS = [
  ['mk-base', MARK.base],
  ['mk-petal-l', MARK.petalLeft],
  ['mk-petal-r', MARK.petalRight],
  ['mk-spark', MARK.sparkle],
] as const

function MarkShapes({ fill, drawable, strokeWidth = 6 }: { fill: string; drawable?: boolean; strokeWidth?: number }) {
  return (
    <g fill={fill} fillRule="evenodd">
      {MARK_PARTS.map(([name, d]) => (
        <path
          key={name}
          className={name}
          d={d}
          pathLength={drawable ? 1 : undefined}
          data-draw={drawable ? '' : undefined}
          stroke={drawable ? fill : undefined}
          strokeWidth={drawable ? strokeWidth : undefined}
          strokeLinejoin={drawable ? 'round' : undefined}
        />
      ))}
    </g>
  )
}

/** The tulip-M symbol on its own. */
export function Mark({ tone = 'brand', className, drawable, strokeWidth, title }: MarkProps) {
  return (
    <svg
      viewBox={MARK.viewBox}
      className={cn('mz-mark', className)}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <MarkShapes fill={TONES[tone].mark} drawable={drawable} strokeWidth={strokeWidth} />
    </svg>
  )
}

/** "marzeis" on its own. */
export function Wordmark({ tone = 'brand', className, title }: { tone?: LogoTone; className?: string; title?: string }) {
  return (
    <svg
      viewBox={WORDMARK.viewBox}
      className={cn('mz-wordmark', className)}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <path d={WORDMARK.d} fill={TONES[tone].word} fillRule="evenodd" />
    </svg>
  )
}

/** "Beddings | Perfume | Chai" on its own. */
export function Tagline({ tone = 'brand', className, title = 'Beddings, Perfume, Chai' }: { tone?: LogoTone; className?: string; title?: string }) {
  return (
    <svg viewBox={TAGLINE.viewBox} className={className} role="img" aria-label={title}>
      <path d={TAGLINE.d} fill={TONES[tone].word} fillRule="evenodd" />
    </svg>
  )
}

/** The full horizontal logo exactly as the artwork: mark, wordmark and (optionally) the tagline. */
export function LogoFull({
  tone = 'brand',
  className,
  tagline = true,
  title = 'Marzeis — Beddings, Perfume, Chai',
}: {
  tone?: LogoTone
  className?: string
  tagline?: boolean
  title?: string
}) {
  const t = TONES[tone]
  return (
    <svg viewBox={`0 0 ${LOCKUP.width} ${LOCKUP.height}`} className={className} role="img" aria-label={title}>
      <MarkShapes fill={t.mark} />
      <path transform={`translate(${LOCKUP.word.x} ${LOCKUP.word.y})`} d={WORDMARK.d} fill={t.word} fillRule="evenodd" />
      {tagline && <path transform={`translate(${LOCKUP.tagline.x} ${LOCKUP.tagline.y})`} d={TAGLINE.d} fill={t.word} fillRule="evenodd" />}
    </svg>
  )
}

/** Stacked lockup — mark centred above the wordmark, with the tagline underneath. */
export function LogoStacked({ tone = 'brand', className, tagline = true, title = 'Marzeis' }: { tone?: LogoTone; className?: string; tagline?: boolean; title?: string }) {
  const t = TONES[tone]
  const width = 2967
  const markX = (width - 946) / 2
  const wordY = 969 + 130
  const tagY = wordY + 515 + 110
  const tagX = (width - Number(TAGLINE.viewBox.split(' ')[2])) / 2
  const height = tagline ? tagY + Number(TAGLINE.viewBox.split(' ')[3]) : wordY + 515
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className={className} role="img" aria-label={title}>
      <g transform={`translate(${markX} 0)`}>
        <MarkShapes fill={t.mark} />
      </g>
      <path transform={`translate(0 ${wordY})`} d={WORDMARK.d} fill={t.word} fillRule="evenodd" />
      {tagline && <path transform={`translate(${tagX} ${tagY})`} d={TAGLINE.d} fill={t.word} fillRule="evenodd" />}
    </svg>
  )
}

/** Horizontal mark + wordmark for navigation bars — sized by font-size (the mark is 1.55em tall). */
export function LogoInline({ tone = 'ink', className, title = 'Marzeis' }: { tone?: LogoTone; className?: string; title?: string }) {
  return (
    <span className={cn('inline-flex items-center', className)}>
      <LogoFull tone={tone} tagline={false} title={title} className="h-[1.55em] w-auto shrink-0" />
    </span>
  )
}
