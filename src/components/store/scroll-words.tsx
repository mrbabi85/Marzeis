'use client'

import { useEffect, useRef } from 'react'
import { cn } from '@/lib/utils'

/** A statement whose words light up one by one as it scrolls through the viewport. */
export function ScrollWords({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const words = Array.from(el.querySelectorAll<HTMLSpanElement>('[data-w]'))
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      words.forEach((w) => (w.style.opacity = '1'))
      return
    }
    let frame = 0
    const update = () => {
      const rect = el.getBoundingClientRect()
      const vh = window.innerHeight
      const progress = Math.min(1, Math.max(0, (vh * 0.88 - rect.top) / (rect.height + vh * 0.3)))
      const n = words.length
      words.forEach((w, i) => {
        w.style.opacity = String(Math.min(1, Math.max(0.14, progress * n * 1.2 - i + 1)))
      })
    }
    const onScroll = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [text])

  const words = text.split(/\s+/).filter(Boolean)
  return (
    <p ref={ref} className={cn('scroll-words', className)}>
      {words.map((word, i) => (
        <span key={i} data-w className="transition-opacity duration-300">
          {word}
          {i < words.length - 1 ? ' ' : ''}
        </span>
      ))}
    </p>
  )
}
