import { Fragment, type CSSProperties } from 'react'

/** Renders `*emphasis*` as italic display type. */
export function renderEmphasis(text: string) {
  return text.split(/(\*[^*]+\*)/g).map((part, i) =>
    part.length > 2 && part.startsWith('*') && part.endsWith('*') ? <em key={i}>{part.slice(1, -1)}</em> : <Fragment key={i}>{part}</Fragment>,
  )
}

/**
 * Each line slides up from behind a mask as it enters the viewport.
 * Gradient text classes go on each line (`lineClassName`) — clipping a gradient to text from a
 * parent of transformed children is unreliable across browsers.
 */
export function RevealLines({
  text,
  baseDelay = 0,
  step = 110,
  lineClassName,
}: {
  text: string
  baseDelay?: number
  step?: number
  lineClassName?: string
}) {
  return (
    <>
      {text.split('\n').map((line, i) => (
        <span key={i} className="line-mask">
          <span className={lineClassName} style={{ '--d': `${baseDelay + i * step}ms` } as CSSProperties}>
            {renderEmphasis(line)}
          </span>
        </span>
      ))}
    </>
  )
}

export function stripEmphasis(text: string) {
  return text.replace(/\*/g, '').replace(/\n/g, ' ')
}
