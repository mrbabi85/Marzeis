'use client'

import { createContext, useCallback, useContext, useMemo, useState, useSyncExternalStore } from 'react'
import { cartStore, type NewCartLine } from '@/lib/cart-store'

type CartUI = {
  open: boolean
  setOpen: (open: boolean) => void
  currency: string
  freeShippingThreshold: number
}

const CartUIContext = createContext<CartUI>({
  open: false,
  setOpen: () => {},
  currency: 'NGN',
  freeShippingThreshold: 0,
})

export function CartProvider({
  children,
  currency,
  freeShippingThreshold,
}: {
  children: React.ReactNode
  currency: string
  freeShippingThreshold: number
}) {
  const [open, setOpen] = useState(false)
  const value = useMemo(() => ({ open, setOpen, currency, freeShippingThreshold }), [open, currency, freeShippingThreshold])
  return <CartUIContext.Provider value={value}>{children}</CartUIContext.Provider>
}

export function useCart() {
  const lines = useSyncExternalStore(cartStore.subscribe, cartStore.getSnapshot, cartStore.getServerSnapshot)
  const ui = useContext(CartUIContext)
  const count = lines.reduce((sum, l) => sum + l.quantity, 0)
  const subtotal = lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0)

  const add = useCallback(
    (line: NewCartLine, quantity = 1, openDrawer = true) => {
      cartStore.add(line, quantity)
      if (openDrawer) ui.setOpen(true)
    },
    [ui],
  )

  return {
    lines,
    count,
    subtotal,
    ...ui,
    add,
    setQuantity: cartStore.setQuantity,
    remove: cartStore.remove,
    clear: cartStore.clear,
  }
}
