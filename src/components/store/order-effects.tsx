'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { cartStore } from '@/lib/cart-store'

/** Empties the bag once an order has been placed. */
export function ClearCart() {
  useEffect(() => {
    cartStore.clear()
  }, [])
  return null
}

/** While a payment is still settling (e.g. bank transfer), re-check a few times. */
export function PollOrder({ attempts = 10, interval = 5000 }: { attempts?: number; interval?: number }) {
  const router = useRouter()
  useEffect(() => {
    let n = 0
    const id = window.setInterval(() => {
      n += 1
      router.refresh()
      if (n >= attempts) window.clearInterval(id)
    }, interval)
    return () => window.clearInterval(id)
  }, [router, attempts, interval])
  return null
}
