import { ArrowLeft, ArrowRight, Check, Copy, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { MAX_LINE_QUANTITY, useCart } from '../cart'
import { useCatalog } from '../data/catalog'
import { useShippingFee } from '../data/shipping'
import { useTranslation } from '../i18n'
import { useAuth } from '../lib/auth'
import { formatCurrency } from '../utils/formatCurrency'
import { rememberedOrder } from '../utils/orderCode'
import { createWhatsAppOrderUrl } from '../utils/whatsapp'
import { hideBroken } from '../utils/image'
import { productName } from '../utils/productText'

export default function Cart() {
  const cart = useCart()
  const { findById } = useCatalog()
  const { details } = useAuth()
  const shipping = useShippingFee(details.city, details.district)
  const { t, locale, dir } = useTranslation()
  const Arrow = dir === 'rtl' ? ArrowLeft : ArrowRight
  const savedOrder = rememberedOrder()
  const [copied, setCopied] = useState(false)

  // Show the live catalog price and stock, not the copy saved in the cart.
  const lines = cart.items.map((item) => {
    const product = findById(item.product.id) ?? item.product
    const image = product.colors.find((color) => color.name === item.color)?.image ?? product.image
    return { ...item, product, image }
  })
  const total = lines.reduce((sum, line) => sum + line.product.price * line.quantity, 0)
  const blocked = lines.some((line) => line.product.soldOut)

  if (lines.length === 0) {
    return (
      <section className="container-x py-20">
        <div className="card mx-auto flex max-w-md flex-col items-center px-6 py-14 text-center">
          <span className="grid size-16 place-items-center rounded-2xl bg-accent-soft text-accent">
            <ShoppingBag size={28} />
          </span>
          <h1 className="mt-5 text-xl font-bold">{t('cart.emptyTitle')}</h1>
          <p className="mt-1 text-sm text-muted">{t('cart.emptyBody')}</p>
          {savedOrder ? (
            <div className="mt-6 w-full rounded-2xl bg-canvas px-4 py-4">
              <p className="text-xs font-semibold text-muted">{t('checkout.orderCodeLabel')}</p>
              <p className="mt-1 font-mono text-2xl font-bold tracking-[0.18em] text-ink" dir="ltr">{savedOrder}</p>
              <button
                type="button"
                className="btn btn-ghost btn-sm mx-auto mt-3"
                onClick={() => {
                  void navigator.clipboard.writeText(savedOrder).then(() => {
                    setCopied(true)
                    window.setTimeout(() => setCopied(false), 2000)
                  })
                }}
              >
                {copied ? <Check size={14} /> : <Copy size={14} />}
                {copied ? t('checkout.copiedOrder') : t('checkout.copyOrder')}
              </button>
              <p className="mt-3 text-sm text-muted">{t('checkout.guestKeep')}</p>
              <a href={createWhatsAppOrderUrl(t('checkout.reviewMessage', { id: savedOrder }))} target="_blank" rel="noreferrer" className="btn btn-primary mt-4">
                {t('checkout.reviewOrder')}
              </a>
            </div>
          ) : null}
          <Link to="/products" className={savedOrder ? 'btn btn-ghost mt-4' : 'btn btn-primary mt-6'}>
            {t('cart.continueShopping')}
          </Link>
        </div>
      </section>
    )
  }

  return (
    <section className="container-x py-8 md:py-12">
      <div className="mb-6 flex items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">{t('cart.title')}</h1>
          <p className="tabular mt-1 text-sm text-muted">{t('cart.items', { count: cart.count })}</p>
        </div>
        <Link to="/products" className="text-sm font-semibold text-accent hover:underline">
          {t('cart.continueShopping')}
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px] lg:items-start">
        <ul className="card divide-y divide-line">
          {lines.map((line) => {
            const name = productName(line.product, locale, t)
            return (
              <li key={line.key} className="flex gap-4 p-4 md:p-5">
                <Link to={`/products/${line.product.id}`} className="shrink-0 overflow-hidden rounded-xl bg-sand">
                  <img onError={hideBroken} src={line.image} alt="" className="h-28 w-22 object-cover md:h-32 md:w-26" />
                </Link>
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link to={`/products/${line.product.id}`} className="line-clamp-2 font-semibold hover:text-accent">
                        {name}
                      </Link>
                      <p className="mt-1 flex flex-wrap gap-x-3 text-sm text-muted">
                        {line.color ? <span>{t('cart.color')}: {line.color}</span> : null}
                        {line.size ? <span>{t('cart.size')}: {line.size}</span> : null}
                      </p>
                    </div>
                    <p className="tabular shrink-0 font-bold">{formatCurrency(line.product.price * line.quantity, locale)}</p>
                  </div>

                  {line.product.soldOut ? (
                    <p className="mt-2 rounded-lg bg-danger-soft px-2.5 py-1.5 text-xs text-danger">{t('cart.soldOut')}</p>
                  ) : null}

                  <div className="mt-auto flex items-center justify-between gap-3 pt-3">
                    <div className="inline-flex items-center rounded-xl border border-line-strong bg-white">
                      <button
                        type="button"
                        onClick={() => cart.setQuantity(line.key, line.quantity - 1)}
                        aria-label={t('cart.decrease')}
                        className="grid size-9 place-items-center text-ink-2 hover:text-ink"
                      >
                        <Minus size={15} />
                      </button>
                      <span className="tabular w-8 text-center text-sm font-semibold">{line.quantity}</span>
                      <button
                        type="button"
                        onClick={() => cart.setQuantity(line.key, line.quantity + 1)}
                        disabled={line.quantity >= MAX_LINE_QUANTITY}
                        aria-label={t('cart.increase')}
                        className="grid size-9 place-items-center text-ink-2 hover:text-ink disabled:opacity-40"
                      >
                        <Plus size={15} />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => cart.remove(line.key)}
                      className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm text-muted transition hover:bg-danger-soft hover:text-danger"
                    >
                      <Trash2 size={15} /> {t('cart.remove')}
                    </button>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>

        <aside className="card p-5 lg:sticky lg:top-24">
          <h2 className="font-semibold">{t('cart.summary')}</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">{t('cart.subtotal')}</dt>
              <dd className="tabular font-medium">{formatCurrency(total, locale)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">{t('cart.shipping')}</dt>
              <dd className={shipping == null ? 'text-muted' : 'tabular font-medium'}>
                {shipping == null ? t(details.city ? 'cart.shippingMissing' : 'cart.shippingNote') : formatCurrency(shipping, locale)}
              </dd>
            </div>
            <div className="flex justify-between border-t border-line pt-3 text-base">
              <dt className="font-semibold">{t('cart.total')}</dt>
              <dd className="tabular font-bold">{formatCurrency(total + (shipping ?? 0), locale)}</dd>
            </div>
          </dl>
          {blocked ? (
            <button type="button" disabled className="btn btn-primary mt-5 h-12 w-full">
              {t('cart.checkout')}
            </button>
          ) : (
            <Link to="/checkout" className="btn btn-primary mt-5 h-12 w-full">
              {t('cart.checkout')} <Arrow size={16} />
            </Link>
          )}
          <p className="mt-3 text-center text-xs text-muted">{t('checkout.payOnDelivery')}</p>
        </aside>
      </div>
    </section>
  )
}
