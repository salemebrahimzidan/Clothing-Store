import { useSyncExternalStore } from 'react'
import { supabase } from '../lib/supabase'

// Shipping prices set in the admin panel (Supabase table `shipping_rates`).
// The order function charges the same price on the server; this copy only
// shows it to the customer in the cart and at checkout.

export type ShippingRate = {
  governorate: string
  center: string
  fee: number
}

const listeners = new Set<() => void>()
let rates: ShippingRate[] = []
let started = false

async function refresh() {
  const { data, error } = await supabase.from('shipping_rates').select('governorate,center,fee')
  if (error || !Array.isArray(data)) return
  rates = data.flatMap((row) => {
    const fee = Number(row.fee)
    const governorate = String(row.governorate ?? '').trim()
    if (!governorate || !Number.isFinite(fee) || fee < 0) return []
    return [{ governorate, center: String(row.center ?? '').trim(), fee }]
  })
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  if (!started && typeof window !== 'undefined') {
    started = true
    void refresh()
    // Pick up price changes when the customer comes back to the tab.
    window.addEventListener('focus', () => void refresh())
  }
  return () => listeners.delete(listener)
}

// Same rule as the server: the center's own price, else the governorate's
// general price (empty center), else unknown.
function feeFrom(list: ShippingRate[], city?: string | null, district?: string | null) {
  const governorate = (city ?? '').trim()
  if (!governorate) return null
  const center = (district ?? '').trim()
  const matches = list.filter((rate) => rate.governorate === governorate)
  const exact = center ? matches.find((rate) => rate.center === center) : undefined
  return (exact ?? matches.find((rate) => rate.center === ''))?.fee ?? null
}

export function useShippingFee(city?: string | null, district?: string | null) {
  const current = useSyncExternalStore(subscribe, () => rates, () => rates)
  return feeFrom(current, city, district)
}
