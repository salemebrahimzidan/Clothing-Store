import type { Locale } from '../i18n'
import type { Product } from '../types/product'

type Translate = (key: string) => string

function translated(t: Translate, key: string) {
  const value = t(key)
  return value === key ? undefined : value
}

// Admin-entered Arabic text wins, then the bundled translations, then the
// product's own English text.
export function productName(product: Product, locale: Locale, t: Translate) {
  if (locale === 'ar' && product.nameAr) return product.nameAr
  return translated(t, `catalog.${product.id}.name`) ?? product.name
}

export function productDescription(
  product: Product,
  locale: Locale,
  t: Translate,
) {
  if (locale === 'ar' && product.descriptionAr) return product.descriptionAr
  return (
    translated(t, `catalog.${product.id}.description`) ?? product.description
  )
}
