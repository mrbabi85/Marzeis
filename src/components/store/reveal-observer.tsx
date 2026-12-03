'use client'

import { useEffect } from 'react'

const SELECTOR = '[data-reveal]:not(.is-in), .line-mask:not(.is-in), [data-reveal-group]:not(.is-in)'

/**
 * One IntersectionObserver for every scroll-reveal on the page.
 * Newly rendered nodes (client navigations, streamed content) are picked up by a MutationObserver.
 */
export function RevealObserver() {
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in')
            io.unobserve(entry.target)
          }
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.12 },
    )

    const scan = (root: ParentNode = document) => {
      root.querySelectorAll(SELECTOR).forEach((el) => io.observe(el))
    }

    scan()

    // Once the first-visit intro has played, drop its delay so later visits to the hero animate immediately.
    const root = document.documentElement
    const introTimer = root.classList.contains('intro-seen') ? 0 : window.setTimeout(() => root.classList.add('intro-seen'), 3500)

    let frame = 0
    const mo = new MutationObserver(() => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => scan())
    })
    mo.observe(document.body, { childList: true, subtree: true })

    return () => {
      io.disconnect()
      mo.disconnect()
      cancelAnimationFrame(frame)
      window.clearTimeout(introTimer)
    }
  }, [])

  return null
}
