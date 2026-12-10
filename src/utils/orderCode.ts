const STORAGE_KEY = 'clothing-store-order'

/** Same short code the admin shows, so a guest can quote it. */
export function orderCode(id: string) {
  const compact = id.replace(/-/g, '').slice(0, 8).toUpperCase()
  if (!/^[0-9A-F]{8}$/.test(compact)) return ''
  return `${compact.slice(0, 4)}-${compact.slice(4)}`
}

export function rememberOrder(code: string) {
  try {
    sessionStorage.setItem(STORAGE_KEY, code)
  } catch {
    // Private mode: the success page still shows the number.
  }
}

export function rememberedOrder() {
  try {
    return sessionStorage.getItem(STORAGE_KEY) ?? ''
  } catch {
    return ''
  }
}
