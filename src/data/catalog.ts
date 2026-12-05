import { useSyncExternalStore } from 'react'
import { supabase } from '../lib/supabase'
import type { Product, ProductCategory, ProductColor } from '../types/product'

// Products come only from the shared Supabase catalog managed in the admin panel.

type CatalogState = {
  products: Product[]
  source: 'local' | 'database'
  ready: boolean
}

type ProductRow = {
  id: string
  slug: string | null
  name: string
  name_ar: string | null
  price: number | string
  category: ProductCategory
  description: string | null
  description_ar: string | null
  image: string
  sizes: string[] | null
  colors: unknown
  featured: boolean
}

const listeners = new Set<() => void>()
let state: CatalogState = { products: [], source: 'database', ready: false }
let started = false

function emit(next: CatalogState) {
  state = next
  listeners.forEach((listener) => listener())
}

function toColors(value: unknown, fallbackImage: string): ProductColor[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((entry) => {
    if (!entry || typeof entry !== 'object') return []
    const color = entry as Record<string, unknown>
    if (typeof color.name !== 'string' || !color.name.trim()) return []
    return [
      {
        name: color.name,
        hex: typeof color.hex === 'string' ? color.hex : '',
        image:
          typeof color.image === 'string' && color.image
            ? color.image
            : fallbackImage,
      },
    ]
  })
}

function toProduct(row: ProductRow, stock?: Availability): Product {
  return {
    id: row.slug ?? row.id,
    dbId: row.id,
    name: row.name,
    nameAr: row.name_ar ?? undefined,
    price: Number(row.price),
    category: row.category,
    description: row.description ?? '',
    descriptionAr: row.description_ar ?? undefined,
    image: row.image,
    sizes: row.sizes ?? [],
    colors: toColors(row.colors, row.image),
    featured: row.featured,
    // Only products the admin tracks stock for can be sold out.
    soldOut: stock ? stock.tracked && !stock.in_stock : false,
  }
}

type Availability = { product_id: string; in_stock: boolean; tracked: boolean }

let loading = false

async function load() {
  if (loading) return
  loading = true
  try {
    const [{ data, error }, availability] = await Promise.all([
      supabase
      .from('products')
      .select(
        'id, slug, name, name_ar, price, category, description, description_ar, image, sizes, colors, featured',
      )
      .eq('active', true)
      .order('featured', { ascending: false })
      .order('created_at', { ascending: false }),
      supabase.rpc('list_catalog_availability'),
    ])

    // The database is the only catalog. A failed request leaves the last
    // successful list in place, which starts empty.
    if (error || !data) return
    const stockById = new Map<string, Availability>()
    if (!availability.error && Array.isArray(availability.data)) {
      for (const row of availability.data as Availability[]) stockById.set(row.product_id, row)
    }
    emit({
      products: (data as ProductRow[]).map((row) => toProduct(row, stockById.get(row.id))),
      source: 'database',
      ready: true,
    })
  } catch {
    // Network or schema not ready: keep what we have.
  } finally {
    loading = false
  }
}

// Admin changes reach open store tabs: instantly through Realtime when it is
// enabled for products, and otherwise on focus and every minute.
function startLiveUpdates() {
  const refresh = () => {
    if (document.visibilityState === 'visible') void load()
  }
  window.addEventListener('focus', refresh)
  document.addEventListener('visibilitychange', refresh)
  window.setInterval(refresh, 60_000)

  let timer = 0
  supabase
    .channel('store-catalog')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'products' }, () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(() => void load(), 400)
    })
    .subscribe()
}

/** Re-read the catalog now, e.g. after an order changes stock. */
export function refreshCatalog() {
  void load()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  if (!started) {
    started = true
    void load()
    startLiveUpdates()
  }
  return () => listeners.delete(listener)
}

function getSnapshot() {
  return state
}

export function useCatalog() {
  const current = useSyncExternalStore(subscribe, getSnapshot)
  const featured = current.products.filter((product) => product.featured)
  return {
    products: current.products,
    featured,
    source: current.source,
    ready: current.ready,
    findById: (id: string) =>
      current.products.find(
        (product) => product.id === id || product.dbId === id,
      ),
  }
}
