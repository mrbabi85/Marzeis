'use client'

import { Children, useCallback, useEffect, useRef, useState } from 'react'
import { IconArrowLeft, IconArrowRight } from '@/components/ui/icons'
import { cn, pad2 } from '@/lib/utils'

type CarouselProps = {
  children: React.ReactNode
  label: string
  tone?: 'light' | 'dark'
  /** Width classes applied to every slide. */
  slideClassName?: string
  className?: string
}

/**
 * Native scroll-snap carousel: swipe on touch, drag with a mouse, arrow buttons, and a chrome progress rail.
 * No dependencies; the track bleeds to the viewport edge while aligning with the page grid.
 */
export function Carousel({
  children,
  label,
  tone = 'light',
  slideClassName = 'w-[78%] xs:w-[62%] sm:w-[44%] lg:w-[31%] xl:w-[23.5%]',
  className,
}: CarouselProps) {
  const trackRef = useRef<HTMLDivElement>(null)
  const progressRef = useRef<HTMLSpanElement>(null)
  const [index, setIndex] = useState(0)
  const [edges, setEdges] = useState({ start: true, end: false })
  const slides = Children.toArray(children)
  const total = slides.length
  const drag = useRef({ active: false, moved: false, x: 0, left: 0 })

  const measure = useCallback(() => {
    const el = trackRef.current
    if (!el) return
    const max = el.scrollWidth - el.clientWidth
    const p = max > 0 ? el.scrollLeft / max : 0
    progressRef.current?.style.setProperty('--p', String(Math.min(1, Math.max(0, p))))
    const first = el.children[0] as HTMLElement | undefined
    const step = first ? first.offsetWidth + parseFloat(getComputedStyle(el).columnGap || '0') : el.clientWidth
    setIndex(Math.min(total - 1, Math.round(el.scrollLeft / Math.max(1, step))))
    setEdges({ start: el.scrollLeft < 8, end: el.scrollLeft > max - 8 })
  }, [total])

  useEffect(() => {
    const el = trackRef.current
    if (!el) return
    let frame = 0
    const onScroll = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(measure)
    }
    measure()
    el.addEventListener('scroll', onScroll, { passive: true })
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => {
      el.removeEventListener('scroll', onScroll)
      ro.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [measure])

  const scrollByCard = (dir: 1 | -1) => {
    const el = trackRef.current
    if (!el) return
    const first = el.children[0] as HTMLElement | undefined
    const step = first ? first.offsetWidth + parseFloat(getComputedStyle(el).columnGap || '0') : el.clientWidth * 0.8
    el.scrollBy({ left: dir * step, behavior: 'smooth' })
  }

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return
    const el = trackRef.current!
    drag.current = { active: true, moved: false, x: e.clientX, left: el.scrollLeft }
  }

  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current
    if (!d.active) return
    const el = trackRef.current!
    const dx = e.clientX - d.x
    if (!d.moved && Math.abs(dx) > 6) {
      d.moved = true
      el.style.scrollSnapType = 'none'
      el.style.scrollBehavior = 'auto'
      el.setPointerCapture(e.pointerId)
      el.dataset.dragging = 'true'
    }
    if (d.moved) el.scrollLeft = d.left - dx
  }

  const endDrag = (e: React.PointerEvent) => {
    const d = drag.current
    if (!d.active) return
    d.active = false
    const el = trackRef.current!
    if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId)
    if (d.moved) {
      const first = el.children[0] as HTMLElement | undefined
      const step = first ? first.offsetWidth + parseFloat(getComputedStyle(el).columnGap || '0') : el.clientWidth
      const target = Math.round(el.scrollLeft / step) * step
      el.scrollTo({ left: target, behavior: 'smooth' })
      window.setTimeout(() => {
        el.style.scrollSnapType = ''
        el.style.scrollBehavior = ''
        delete el.dataset.dragging
      }, 420)
    }
  }

  const onClickCapture = (e: React.MouseEvent) => {
    if (drag.current.moved) {
      e.preventDefault()
      e.stopPropagation()
      drag.current.moved = false
    }
  }

  const dark = tone === 'dark'

  return (
    <div className={cn('relative', className)} role="region" aria-roledescription="carousel" aria-label={label}>
      <div
        ref={trackRef}
        className="no-scrollbar gutter-x flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain pb-2 md:gap-6 data-[dragging=true]:cursor-grabbing md:cursor-grab"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onClickCapture={onClickCapture}
        onDragStart={(e) => e.preventDefault()}
      >
        {slides.map((slide, i) => (
          <div
            key={i}
            className={cn('shrink-0 snap-start', slideClassName)}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${total}`}
          >
            {slide}
          </div>
        ))}
      </div>

      <div className="shell mt-8 flex items-center gap-6 md:mt-10">
        <span className={cn('eyebrow tabular-nums', dark ? 'text-silver-400' : 'text-muted')}>
          {pad2(index + 1)} <span className="opacity-40">/ {pad2(total)}</span>
        </span>
        <span className={cn('relative h-px flex-1 overflow-hidden', dark ? 'bg-white/12' : 'bg-body/10')}>
          <span
            ref={progressRef}
            className="absolute inset-y-0 left-0 w-full origin-left bg-gradient-to-r from-plum-500 via-plum-300 to-silver-200 transition-transform duration-300"
            style={{ transform: 'scaleX(max(0.06, var(--p, 0)))' }}
          />
        </span>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => scrollByCard(-1)}
            disabled={edges.start}
            aria-label="Previous"
            className={cn(
              'icon-btn size-12 border disabled:opacity-30',
              dark ? 'border-white/15 text-white hover:bg-white/10' : 'border-body/12 bg-white/50 hover:bg-white',
            )}
          >
            <IconArrowLeft size={18} />
          </button>
          <button
            type="button"
            onClick={() => scrollByCard(1)}
            disabled={edges.end}
            aria-label="Next"
            className={cn(
              'icon-btn size-12 border disabled:opacity-30',
              dark ? 'border-white/15 text-white hover:bg-white/10' : 'border-body/12 bg-white/50 hover:bg-white',
            )}
          >
            <IconArrowRight size={18} />
          </button>
        </div>
      </div>
    </div>
  )
}
