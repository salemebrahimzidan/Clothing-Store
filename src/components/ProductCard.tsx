import { ArrowUpRight, Heart } from 'lucide-react'
import { useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { hideBroken } from '../utils/image'
import { useTranslation } from '../i18n'
import type { Product } from '../types/product'
import { formatCurrency } from '../utils/formatCurrency'
import { productName } from '../utils/productText'
import { useWishlist } from '../wishlist'

type ProductCardProps = {
  product: Product
  index?: number
}

export default function ProductCard({ product, index = 0 }: ProductCardProps) {
  const { t, locale } = useTranslation()
  const wishlist = useWishlist()
  const name = productName(product, locale, t)
  const productUrl = `/products/${product.id}`
  const [activeColor, setActiveColor] = useState(product.colors[0]?.name ?? '')
  const [previewColor, setPreviewColor] = useState<string | null>(null)

  const saved = wishlist.has(product.id)
  const shownColor = previewColor ?? activeColor
  const images =
    product.colors.length > 0
      ? product.colors.map((color) => ({ key: color.name, src: color.image }))
      : [{ key: '', src: product.image }]
  const wishLabel = saved ? t('product.removeFromWishlist') : t('product.addToWishlist')
  const extraColors = Math.max(0, product.colors.length - 5)

  return (
    <article
      className="pcard group"
      data-sold-out={product.soldOut || undefined}
      style={{ '--i': Math.min(index, 11) } as CSSProperties}
      aria-labelledby={`pcard-${product.id}`}
    >
      <div className="pcard__media">
        <Link to={productUrl} tabIndex={-1} aria-hidden className="absolute inset-0">
          {images.map((image) => (
            <img onError={hideBroken}
              key={image.key}
              src={image.src}
              alt=""
              loading="lazy"
              decoding="async"
              className="pcard__image"
              data-visible={images.length === 1 || image.key === shownColor}
            />
          ))}
        </Link>

        <div className="pointer-events-none absolute inset-x-3 top-3 flex flex-wrap items-start gap-1.5">
          {product.soldOut ? <span className="badge badge-dark">{t('product.soldOutBadge')}</span> : null}
          {product.featured ? <span className="badge badge-accent">{t('product.featuredBadge')}</span> : null}
        </div>

        <button
          type="button"
          onClick={() => wishlist.toggle(product.id)}
          aria-pressed={saved}
          aria-label={`${wishLabel}: ${name}`}
          title={wishLabel}
          className={`absolute end-3 top-3 grid size-9 place-items-center rounded-full border bg-white/90 backdrop-blur transition hover:scale-105 ${
            saved ? 'border-rose-200 text-rose-500' : 'border-white/60 text-ink-2 hover:text-rose-500'
          }`}
        >
          <Heart size={16} strokeWidth={2} fill={saved ? 'currentColor' : 'none'} />
        </button>

        <Link
          to={productUrl}
          tabIndex={-1}
          aria-hidden
          className="absolute inset-x-3 bottom-3 hidden translate-y-2 items-center justify-center gap-1.5 rounded-xl bg-white/95 py-2.5 text-sm font-semibold text-ink opacity-0 shadow-lg backdrop-blur transition group-hover:translate-y-0 group-hover:opacity-100 md:flex"
        >
          {t('product.viewProduct')}
          <ArrowUpRight size={15} className="rtl:-scale-x-100" />
        </Link>
      </div>

      <div className="flex flex-1 flex-col gap-2 p-3.5 md:p-4">
        <div className="flex items-center justify-between gap-2 text-xs text-muted">
          <span>{t(`categories.${product.category}`)}</span>
          {product.colors.length > 0 ? (
            <div
              role="group"
              aria-label={`${t('product.color')}: ${name}`}
              className="flex items-center gap-1.5"
              onMouseLeave={() => setPreviewColor(null)}
            >
              {product.colors.slice(0, 5).map((option) => (
                <button
                  key={option.name}
                  type="button"
                  aria-pressed={activeColor === option.name}
                  aria-label={option.name}
                  title={option.name}
                  onClick={() => setActiveColor(option.name)}
                  onMouseEnter={() => setPreviewColor(option.name)}
                  onFocus={() => setPreviewColor(option.name)}
                  onBlur={() => setPreviewColor(null)}
                  className="swatch !size-3.5"
                  style={{ backgroundColor: option.hex || '#e2e8f0' }}
                />
              ))}
              {extraColors ? <span className="tabular">+{extraColors}</span> : null}
            </div>
          ) : null}
        </div>

        <h3 id={`pcard-${product.id}`} className="line-clamp-2 text-sm font-semibold leading-snug md:text-[15px]">
          <Link to={productUrl} className="transition hover:text-accent">
            {name}
          </Link>
        </h3>

        <p className="tabular mt-auto text-[15px] font-bold md:text-base">{formatCurrency(product.price, locale)}</p>
      </div>
    </article>
  )
}
