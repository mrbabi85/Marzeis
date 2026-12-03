'use client'

import { useEffect, useRef, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { Mark } from '@/components/brand/logo'

type VeilState = 'idle' | 'cover' | 'hold' | 'reveal'

const COVER_MS = 560
const REVEAL_MS = 950
const FAILSAFE_MS = 9000

/**
 * Page transitions: an amethyst iris closes around the tulip, the next page loads behind it,
 * then the iris opens while the tulip swells outward into the new page.
 */
export function RouteVeil() {
  const router = useRouter()
  const pathname = usePathname()
  const [state, setState] = useState<VeilState>('idle')
  const stateRef = useRef<VeilState>('idle')
  const timers = useRef<number[]>([])

  const set = (next: VeilState) => {
    stateRef.current = next
    setState(next)
  }

  const clearTimers = () => {
    timers.current.forEach((t) => window.clearTimeout(t))
    timers.current = []
  }

  useEffect(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    function onClick(event: MouseEvent) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      const anchor = (event.target as Element | null)?.closest?.('a')
      if (!anchor || anchor.hasAttribute('download') || anchor.dataset.noVeil !== undefined) return
      if (anchor.target && anchor.target !== '_self') return
      const raw = anchor.getAttribute('href')
      if (!raw || raw.startsWith('#') || raw.startsWith('mailto:') || raw.startsWith('tel:')) return

      const url = new URL(anchor.href, window.location.href)
      if (url.origin !== window.location.origin) return
      if (url.pathname.startsWith('/admin') || url.pathname.startsWith('/api') || /\.[a-z0-9]+$/i.test(url.pathname)) return
      // Same page (only query/hash changes) — let Next handle it without a veil.
      if (url.pathname === window.location.pathname) return
      if (reduceMotion || stateRef.current !== 'idle') return

      event.preventDefault()
      const destination = url.pathname + url.search + url.hash
      router.prefetch(destination)
      clearTimers()
      set('cover')
      timers.current.push(
        window.setTimeout(() => {
          set('hold')
          router.push(destination)
        }, COVER_MS),
        window.setTimeout(() => {
          if (stateRef.current === 'hold' || stateRef.current === 'cover') {
            set('reveal')
            timers.current.push(window.setTimeout(() => set('idle'), REVEAL_MS))
          }
        }, FAILSAFE_MS),
      )
    }

    document.addEventListener('click', onClick, true)
    return () => {
      document.removeEventListener('click', onClick, true)
      clearTimers()
    }
  }, [router])

  useEffect(() => {
    if (stateRef.current === 'hold' || stateRef.current === 'cover') {
      clearTimers()
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
      // Two frames so the new page has painted beneath the veil before it opens.
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          set('reveal')
          timers.current.push(window.setTimeout(() => set('idle'), REVEAL_MS))
        }),
      )
    }
  }, [pathname])

  return (
    <div className="veil" data-state={state} aria-hidden>
      <div className="veil-mark flex flex-col items-center gap-4">
        <Mark tone="ink" className="h-20 w-auto md:h-24" />
        <span className="eyebrow text-silver-600">Marzeis</span>
      </div>
    </div>
  )
}
