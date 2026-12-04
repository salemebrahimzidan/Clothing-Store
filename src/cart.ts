import { useSyncExternalStore } from 'react'
import type { CartItem, Product } from './types/product'

// The cart lives in localStorage so it survives reloads. Prices shown here are
// only a preview: the database recalculates them when the order is placed.

const STORAGE_KEY = 'clothing-store-cart'
export const MAX_LINE_QUANTITY = 20

const listeners = new Set<() => void>()
let items: CartItem[] = read()

function read(): CartItem[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (item): item is CartItem =>
        Boolean(item) && typeof item === 'object' && typeof (item as CartItem).key === 'string' && Boolean((item as CartItem).product),
    )
  } catch {
    return []
  }
}

function commit(next: CartItem[]) {
  items = next
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
    // Private mode or full storage: keep the in-memory cart.
  }
  listeners.forEach((listener) => listener())
}

window.addEventListener('storage', (event) => {
  if (event.key !== STORAGE_KEY) return
  items = read()
  listeners.forEach((listener) => listener())
})

const lineKey = (productId: string, size: string, color: string) => `${productId}|${size}|${color}`
const clamp = (quantity: number) => Math.max(1, Math.min(MAX_LINE_QUANTITY, Math.round(quantity)))

export const cart = {
  add(product: Product, size: string, color: string, quantity = 1) {
    const key = lineKey(product.id, size, color)
    const existing = items.find((item) => item.key === key)
    commit(
      existing
        ? items.map((item) => (item.key === key ? { ...item, product, quantity: clamp(item.quantity + quantity) } : item))
        : [...items, { key, product, size, color, quantity: clamp(quantity) }],
    )
  },
  setQuantity(key: string, quantity: number) {
    if (quantity < 1) return cart.remove(key)
    commit(items.map((item) => (item.key === key ? { ...item, quantity: clamp(quantity) } : item)))
  },
  remove(key: string) {
    commit(items.filter((item) => item.key !== key))
  },
  clear() {
    commit([])
  },
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useCart() {
  const current = useSyncExternalStore(subscribe, () => items)
  return {
    items: current,
    count: current.reduce((sum, item) => sum + item.quantity, 0),
    total: current.reduce((sum, item) => sum + item.product.price * item.quantity, 0),
    ...cart,
  }
}
