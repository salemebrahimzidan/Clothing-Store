import { CheckCircle2, ChevronLeft, ChevronRight, Minus, PhoneCall, Plus, ShieldCheck, ShoppingBag, Truck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { hideBroken } from '../utils/image'
import ProductCard from '../components/ProductCard'
import { MAX_LINE_QUANTITY, useCart } from '../cart'
import { useCatalog } from '../data/catalog'
import { useTranslation } from '../i18n'
import { supabase } from '../lib/supabase'
import { formatCurrency } from '../utils/formatCurrency'
import { productDescription, productName } from '../utils/productText'

type Availability = { size: string; color_name: string; in_stock: boolean }

// Keyed by id so opening a related product starts with a fresh selection.
export default function ProductDetails() {
  const { id } = useParams()
  return <ProductView key={id} id={id} />
}

function ProductView({ id }: { id?: string }) {
  const { findById, products } = useCatalog()
  const product = id ? findById(id) : undefined
  const { t, locale, dir } = useTranslation()
  const [size, setSize] = useState(product?.sizes.length === 1 ? (product.sizes[0] ?? '') : '')
  const [colorName, setColorName] = useState(product?.colors.length === 1 ? (product.colors[0]?.name ?? '') : '')
  const [error, setError] = useState('')
  const [availability, setAvailability] = useState<Availability[] | null>(null)
  const [quantity, setQuantity] = useState(1)
  const [added, setAdded] = useState(false)
  const cart = useCart()
  const navigate = useNavigate()

  const dbId = product?.dbId

  useEffect(() => {
    if (!dbId) return
    let ignore = false
    void supabase.rpc('list_product_availability', { p_product_id: dbId }).then(({ data, error: loadError }) => {
      if (ignore) return
      setAvailability(loadError ? null : ((data ?? []) as Availability[]))
    })
    return () => {
      ignore = true
    }
  }, [dbId, product])

  const Chevron = dir === 'rtl' ? ChevronLeft : ChevronRight

  if (!product) {
    return (
      <section className="container-x py-24 text-center">
        <h1 className="text-2xl font-bold">{t('product.notFound')}</h1>
        <Link to="/products" className="btn btn-ghost mt-6">
          {t('product.backToShop')}
        </Link>
      </section>
    )
  }

  const name = productName(product, locale, t)
  const description = productDescription(product, locale, t)
  const category = t(`categories.${product.category}`)
  const selectedColor = product.colors.find((item) => item.name === colorName)
  const displayImage = selectedColor?.image ?? product.image
  const gallery = [
    { key: '', src: product.image },
    ...product.colors.filter((color) => color.image && color.image !== product.image).map((color) => ({ key: color.name, src: color.image })),
  ]
  const needsSize = product.sizes.length > 0
  const needsColor = product.colors.length > 0
  const canOrder = (!needsSize || Boolean(size)) && (!needsColor || Boolean(colorName))
  const related = products.filter((item) => item.category === product.category && item.id !== product.id).slice(0, 4)

  // Stock is tracked only for database products. Exact quantities stay private.
  const tracksStock = Boolean(dbId) && availability !== null
  const inStock = (s: string, c: string) =>
    availability?.some((row) => row.in_stock && (!s || row.size === s) && (!c || row.color_name === c)) ?? false
  const soldOut = tracksStock && !inStock('', '')
  const selectionAvailable = !tracksStock || inStock(size, colorName)

  function addToCart(goToCheckout: boolean) {
    if (!canOrder) {
      setError(t('product.selectOptions'))
      return
    }
    // Orders go to the admin through the database, so stock must be known.
    if (!tracksStock || !selectionAvailable) {
      setError(t('order.unavailable'))
      return
    }
    setError('')
    cart.add(product!, size, colorName, quantity)
    if (goToCheckout) navigate('/checkout')
    else setAdded(true)
  }

  const stockBadge = !tracksStock ? null : soldOut ? (
    <span className="badge badge-danger">{t('product.outOfStock')}</span>
  ) : (
    <span className="badge badge-ok">
      <span className="size-1.5 rounded-full bg-emerald-500" /> {t('product.inStock')}
    </span>
  )

  return (
    <div className="container-x py-6 md:py-10">
      <nav aria-label="breadcrumb" className="mb-6 flex flex-wrap items-center gap-1.5 text-sm text-muted">
        <Link to="/" className="hover:text-ink">{t('product.home')}</Link>
        <Chevron size={14} />
        <Link to={`/products?category=${product.category}`} className="hover:text-ink">{category}</Link>
        <Chevron size={14} />
        <span className="truncate font-medium text-ink">{name}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-[1.1fr_1fr] lg:gap-12">
        {/* Gallery */}
        <div className="flex flex-col-reverse gap-3 md:flex-row lg:sticky lg:top-24 lg:self-start">
          {gallery.length > 1 ? (
            <div className="scrollbar-none flex gap-2 overflow-x-auto md:w-20 md:flex-col md:overflow-visible">
              {gallery.map((image) => {
                const active = image.src === displayImage
                return (
                  <button
                    key={image.key || 'main'}
                    type="button"
                    onClick={() => {
                      setColorName(image.key)
                      setError('')
                    }}
                    aria-label={image.key || name}
                    aria-pressed={active}
                    className={`aspect-[4/5] w-16 shrink-0 overflow-hidden rounded-xl border-2 bg-sand transition md:w-full ${
                      active ? 'border-accent' : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img onError={hideBroken} src={image.src} alt="" className="size-full object-cover" />
                  </button>
                )
              })}
            </div>
          ) : null}
          <div className="relative flex-1 overflow-hidden rounded-3xl border border-line bg-sand">
            <img onError={hideBroken}
              key={displayImage}
              src={displayImage}
              alt={name}
              className={`aspect-[4/5] w-full object-cover ${soldOut ? 'grayscale-[0.6]' : ''}`}
              style={{ animation: 'fade-in 0.3s both' }}
            />
            {product.featured ? <span className="badge badge-accent absolute start-4 top-4">{t('product.featuredBadge')}</span> : null}
          </div>
        </div>

        {/* Buy box */}
        <div className="flex flex-col gap-6">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="badge bg-sand text-ink-2">{category}</span>
              {stockBadge}
            </div>
            <h1 className="mt-3 text-3xl font-extrabold tracking-tight md:text-4xl">{name}</h1>
            <p className="tabular mt-3 text-2xl font-bold text-accent">{formatCurrency(product.price, locale)}</p>
            <p className="mt-4 leading-relaxed text-muted">{description}</p>
          </div>

          <div className="card space-y-6 p-5 md:p-6">
            {needsColor ? (
              <fieldset>
                <legend className="mb-3 flex w-full items-center justify-between text-sm font-semibold">
                  {t('product.color')}
                  <span className="font-normal text-muted">{colorName || t('product.chooseColor')}</span>
                </legend>
                <div className="flex flex-wrap gap-2">
                  {product.colors.map((option) => {
                    const unavailable = tracksStock && !inStock(size, option.name)
                    return (
                      <button
                        key={option.name}
                        type="button"
                        onClick={() => {
                          setColorName(option.name)
                          setError('')
                          setAdded(false)
                        }}
                        aria-pressed={colorName === option.name}
                        aria-disabled={unavailable}
                        className="chip !ps-1.5"
                      >
                        <img onError={hideBroken} src={option.image} alt="" className="size-7 rounded-lg object-cover" />
                        <span className="size-3 rounded-full ring-1 ring-ink/15" style={{ backgroundColor: option.hex }} aria-hidden />
                        {option.name}
                      </button>
                    )
                  })}
                </div>
              </fieldset>
            ) : null}

            {needsSize ? (
              <fieldset>
                <legend className="mb-3 flex w-full items-center justify-between text-sm font-semibold">
                  {t('product.size')}
                  <span className="font-normal text-muted">{size || t('product.chooseSize')}</span>
                </legend>
                <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
                  {product.sizes.map((option) => {
                    const unavailable = tracksStock && !inStock(option, colorName)
                    return (
                      <button
                        key={option}
                        type="button"
                        onClick={() => {
                          setSize(option)
                          setError('')
                          setAdded(false)
                        }}
                        aria-pressed={size === option}
                        aria-disabled={unavailable}
                        className="chip tabular"
                      >
                        {option}
                      </button>
                    )
                  })}
                </div>
              </fieldset>
            ) : null}

            {error ? (
              <p role="alert" className="rounded-xl bg-danger-soft px-3 py-2.5 text-sm text-danger">
                {error}
              </p>
            ) : null}

            {added ? (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-ok-soft px-3.5 py-2.5 text-sm" style={{ animation: 'rise-in 0.3s both' }}>
                <span className="flex items-center gap-2 font-medium text-ok">
                  <CheckCircle2 size={17} /> {t('product.added')}
                </span>
                <Link to="/cart" className="font-semibold text-accent hover:underline">
                  {t('product.viewCart')}
                </Link>
              </div>
            ) : null}

            <div className="flex gap-2">
              <div className="inline-flex items-center rounded-xl border border-line-strong bg-white" aria-label={t('product.quantity')}>
                <button type="button" onClick={() => setQuantity((value) => Math.max(1, value - 1))} aria-label={t('cart.decrease')} className="grid size-12 place-items-center text-ink-2 hover:text-ink">
                  <Minus size={16} />
                </button>
                <span className="tabular w-7 text-center font-semibold">{quantity}</span>
                <button type="button" onClick={() => setQuantity((value) => Math.min(MAX_LINE_QUANTITY, value + 1))} aria-label={t('cart.increase')} className="grid size-12 place-items-center text-ink-2 hover:text-ink">
                  <Plus size={16} />
                </button>
              </div>
              <button type="button" onClick={() => addToCart(false)} disabled={soldOut} className="btn btn-primary h-12 flex-1 text-base">
                <ShoppingBag size={18} />
                {soldOut ? t('order.soldOut') : t('product.addToCart')}
              </button>
            </div>
            {!soldOut ? (
              <button type="button" onClick={() => addToCart(true)} className="btn btn-dark h-12 w-full">
                {t('product.buyNow')}
              </button>
            ) : null}
          </div>

          <ul className="grid gap-3 text-sm text-ink-2">
            {[
              { icon: Truck, key: 'delivery' },
              { icon: PhoneCall, key: 'confirm' },
              { icon: ShieldCheck, key: 'secure' },
            ].map(({ icon: Icon, key }) => (
              <li key={key} className="flex items-center gap-3">
                <span className="grid size-8 place-items-center rounded-lg bg-accent-soft text-accent">
                  <Icon size={16} />
                </span>
                {t(`product.perks.${key}`)}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {related.length ? (
        <section className="mt-16 border-t border-line pt-10">
          <h2 className="mb-6 text-xl font-bold tracking-tight">{t('product.related')}</h2>
          <div className="product-grid">
            {related.map((item, index) => (
              <ProductCard key={item.id} product={item} index={index} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  )
}
