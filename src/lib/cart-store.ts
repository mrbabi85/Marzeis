'use client'

export type CartLine = {
  key: string
  productId: string
  variantId: string | null
  slug: string
  name: string
  variantName: string | null
  image: string | null
  /** Minor units — display only; the server re-prices every order. */
  unitPrice: number
  quantity: number
  maxQuantity: number
}

export type NewCartLine = Omit<CartLine, 'key' | 'quantity'>

const STORAGE_KEY = 'mz-cart-v1'
const EMPTY: CartLine[] = []

let lines: CartLine[] = EMPTY
let loaded = false
const listeners = new Set<() => void>()

function ensureLoaded() {
  if (loaded || typeof window === 'undefined') return
  loaded = true
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    const parsed = raw ? (JSON.parse(raw) as CartLine[]) : []
    lines = Array.isArray(parsed) ? parsed.filter((l) => l && typeof l.productId === 'string' && l.quantity > 0) : []
  } catch {
    lines = []
  }
  window.addEventListener('storage', (event) => {
    if (event.key !== STORAGE_KEY) return
    loaded = false
    ensureLoaded()
    emit()
  })
}

function emit() {
  listeners.forEach((listener) => listener())
}

function commit(next: CartLine[]) {
  lines = next
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
    // Storage can be unavailable (private mode); the cart still works for this tab.
  }
  emit()
}

const keyOf = (productId: string, variantId: string | null) => `${productId}:${variantId ?? 'base'}`

export const cartStore = {
  subscribe(listener: () => void) {
    ensureLoaded()
    listeners.add(listener)
    return () => listeners.delete(listener)
  },
  getSnapshot() {
    ensureLoaded()
    return lines
  },
  getServerSnapshot() {
    return EMPTY
  },
  add(line: NewCartLine, quantity = 1) {
    ensureLoaded()
    const key = keyOf(line.productId, line.variantId)
    const existing = lines.find((l) => l.key === key)
    const cap = Math.max(1, Math.min(line.maxQuantity || 99, 99))
    if (existing) {
      commit(lines.map((l) => (l.key === key ? { ...l, ...line, quantity: Math.min(cap, l.quantity + quantity) } : l)))
    } else {
      commit([...lines, { ...line, key, quantity: Math.min(cap, quantity) }])
    }
  },
  setQuantity(key: string, quantity: number) {
    ensureLoaded()
    if (quantity <= 0) return cartStore.remove(key)
    commit(lines.map((l) => (l.key === key ? { ...l, quantity: Math.min(quantity, Math.max(1, l.maxQuantity || 99)) } : l)))
  },
  remove(key: string) {
    ensureLoaded()
    commit(lines.filter((l) => l.key !== key))
  },
  clear() {
    ensureLoaded()
    commit([])
  },
}
