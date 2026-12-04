import { Banknote, Check, CheckCircle2, Loader2, Mail, PackageCheck, Pencil, Phone, PhoneCall, ShieldCheck } from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'
import AddressSearch from '../components/AddressSearch'
import LocationPicker, { type PickedLocation } from '../components/LocationPicker'
import { Link, Navigate } from 'react-router-dom'
import { useCart } from '../cart'
import { refreshCatalog, useCatalog } from '../data/catalog'
import { useTranslation } from '../i18n'
import { saveDetails, useAuth } from '../lib/auth'
import { supabase } from '../lib/supabase'
import { formatCurrency } from '../utils/formatCurrency'
import { hideBroken } from '../utils/image'
import { productName } from '../utils/productText'

const ORDER_ERRORS = [
  'insufficient_stock',
  'product_unavailable',
  'phone_required',
  'customer_name_required',
  'address_required',
  'city_required',
  'account_blocked',
] as const

export default function Checkout() {
  const cart = useCart()
  const { findById } = useCatalog()
  const { ready, user, details } = useAuth()
  const { t, locale } = useTranslation()
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [orderId, setOrderId] = useState('')
  const [editContact, setEditContact] = useState(false)
  const [pin, setPin] = useState<PickedLocation | null>(null)
  const cityRef = useRef<HTMLInputElement>(null)
  const addressRef = useRef<HTMLInputElement>(null)
  // Before the customer touches the map, start from the pin saved on the account.
  const location = pin ?? (details.lat && details.lng ? { lat: details.lat, lng: details.lng } : null)
  // Name and phone come from the account; inputs show only when missing or being changed.
  const hasContact = Boolean(details.full_name?.trim() && details.phone?.trim())
  const showContactInputs = editContact || !hasContact

  if (orderId) {
    return (
      <section className="container-x py-16">
        <div className="card mx-auto max-w-lg p-8 text-center" style={{ animation: 'rise-in 0.4s both' }}>
          <span className="mx-auto grid size-16 place-items-center rounded-full bg-ok-soft text-ok">
            <CheckCircle2 size={32} />
          </span>
          <h1 className="mt-5 text-2xl font-bold">{t('checkout.successTitle')}</h1>
          <p className="mt-2 text-muted">{t('checkout.successBody', { id: orderId })}</p>
          <div className="mt-7 flex flex-wrap justify-center gap-2">
            <Link to="/account" className="btn btn-primary">
              {t('checkout.viewOrders')}
            </Link>
            <Link to="/products" className="btn btn-ghost">
              {t('checkout.backToShop')}
            </Link>
          </div>
        </div>
      </section>
    )
  }

  // Orders need a customer account: guests are sent to sign in first.
  if (!ready) {
    return (
      <div className="grid place-items-center py-32 text-muted">
        <Loader2 className="animate-spin" />
      </div>
    )
  }
  if (!user) return <Navigate to="/account/login?next=/checkout" replace />
  if (cart.items.length === 0) return <Navigate to="/cart" replace />

  const lines = cart.items.map((item) => {
    const product = findById(item.product.id) ?? item.product
    const image = product.colors.find((color) => color.name === item.color)?.image ?? product.image
    return { ...item, product, image }
  })
  const total = lines.reduce((sum, line) => sum + line.product.price * line.quantity, 0)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const field = (key: string) => String(form.get(key) ?? '').trim()
    if (lines.some((line) => !line.product.dbId)) {
      setError(t('order.errors.product_unavailable'))
      return
    }
    setSubmitting(true)
    setError('')
    const { data, error: orderError } = await supabase.rpc('create_store_order', {
      p_customer_name: field('name'),
      p_email: user?.email ?? null,
      p_phone: field('phone'),
      p_address: field('address'),
      p_city: field('city'),
      p_postal_code: null,
      // The order has one phone column; a second contact number travels in the notes.
      p_notes:
        [
          field('phone2') ? `${t('checkout.phone2Note')}: ${field('phone2')}` : '',
          location ? `${t('checkout.locationNote')}: https://www.google.com/maps?q=${location.lat},${location.lng}` : '',
          field('notes'),
        ].filter(Boolean).join('\n') || null,
      p_items: lines.map((line) => ({
        product_id: line.product.dbId,
        size: line.size,
        color_name: line.color,
        quantity: line.quantity,
      })),
    })
    if (orderError) {
      setSubmitting(false)
      const known = ORDER_ERRORS.find((code) => orderError.message.includes(code))
      setError(t(known ? `order.errors.${known}` : 'order.errors.generic'))
      return
    }
    if (form.get('remember')) {
      await saveDetails({ full_name: field('name'), phone: field('phone'), phone2: field('phone2'), city: field('city'), address: field('address'), lat: location?.lat, lng: location?.lng })
    }
    setSubmitting(false)
    cart.clear()
    refreshCatalog()
    setOrderId(String(data).slice(0, 8).toUpperCase())
    window.scrollTo({ top: 0 })
  }

  return (
    <section className="container-x py-8 md:py-12">
      <h1 className="mb-6 text-3xl font-extrabold tracking-tight">{t('checkout.title')}</h1>

      {/* Remount once the account loads so its saved details fill the form. */}
      <form key={user.id} onSubmit={submit} className="grid gap-6 lg:grid-cols-[1fr_380px] lg:items-start">
        <div className="space-y-6">
          <fieldset className="card p-5 md:p-6">
            <legend className="sr-only">{t('checkout.contact')}</legend>
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-semibold">{t('checkout.contact')}</h2>
                <p className="text-xs text-muted">{t('checkout.fromAccount')}</p>
              </div>
              {hasContact ? (
                <button
                  type="button"
                  onClick={() => setEditContact((value) => !value)}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm font-medium text-accent transition hover:bg-accent-soft"
                >
                  {editContact ? <Check size={14} /> : <Pencil size={14} />}
                  {editContact ? t('checkout.done') : t('checkout.change')}
                </button>
              ) : null}
            </div>

            {showContactInputs ? (
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {!hasContact ? <p className="rounded-xl bg-accent-soft px-3 py-2.5 text-sm text-accent sm:col-span-2">{t('checkout.missingContact')}</p> : null}
                <label className="block">
                  <span className="label">{t('checkout.fullName')}</span>
                  <input required name="name" maxLength={200} autoComplete="name" defaultValue={details.full_name ?? ''} className="field" />
                </label>
                <label className="block">
                  <span className="label">{t('checkout.phone')}</span>
                  <input required name="phone" type="tel" dir="ltr" minLength={6} maxLength={32} autoComplete="tel" defaultValue={details.phone ?? ''} className="field text-start" />
                </label>
              </div>
            ) : (
              <div className="mt-4 flex items-center gap-3 rounded-xl border border-line bg-canvas p-3.5">
                <input type="hidden" name="name" value={details.full_name ?? ''} />
                <input type="hidden" name="phone" value={details.phone ?? ''} />
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-accent text-base font-bold text-white uppercase">
                  {(details.full_name ?? '').slice(0, 1)}
                </span>
                <div className="min-w-0 flex-1 text-sm">
                  <p className="truncate font-semibold">{details.full_name}</p>
                  <p className="mt-0.5 flex flex-wrap gap-x-4 gap-y-0.5 text-muted">
                    <span className="inline-flex items-center gap-1.5" dir="ltr">
                      <Phone size={13} /> {details.phone}
                    </span>
                    <span className="inline-flex min-w-0 items-center gap-1.5" dir="ltr">
                      <Mail size={13} /> <span className="truncate">{user.email}</span>
                    </span>
                  </p>
                </div>
              </div>
            )}

            <label className="mt-4 block">
              <span className="label">{t('checkout.phone2')}</span>
              <input name="phone2" type="tel" dir="ltr" maxLength={32} pattern="\+?[0-9 \(\)\-]{6,32}" autoComplete="tel" defaultValue={details.phone2 ?? ''} className="field text-start" />
              <span className="mt-1 block text-xs text-muted">{t('checkout.phone2Hint')}</span>
            </label>
          </fieldset>

          <fieldset className="card space-y-4 p-5 md:p-6">
            <legend className="sr-only">{t('checkout.delivery')}</legend>
            <h2 className="font-semibold">{t('checkout.delivery')}</h2>
            <LocationPicker
              key={user.id}
              value={location}
              onChange={setPin}
              onAddress={({ city, address }) => {
                if (city && cityRef.current) cityRef.current.value = city
                if (address && addressRef.current) addressRef.current.value = address
              }}
            />
            <div className="grid gap-4 sm:grid-cols-[1fr_2fr]">
              <label className="block">
                <span className="label">{t('checkout.city')}</span>
                <input ref={cityRef} required name="city" maxLength={120} autoComplete="address-level2" defaultValue={details.city ?? ''} className="field" />
              </label>
              <label className="block">
                <span className="label">{t('checkout.address')}</span>
                <AddressSearch
                inputRef={addressRef}
                required
                defaultValue={details.address ?? ''}
                onPick={(place) => {
                  if (cityRef.current) cityRef.current.value = locale === 'ar' ? place.gov : place.govEn || place.gov
                  setPin({ lat: place.lat, lng: place.lng })
                }}
              />
              </label>
            </div>
            <label className="block">
              <span className="label">{t('checkout.notes')}</span>
              <textarea name="notes" rows={2} maxLength={2000} className="field" />
            </label>
            <label className="flex items-center gap-2 text-sm text-ink-2">
              <input type="checkbox" name="remember" defaultChecked className="size-4 accent-[var(--color-accent)]" />
              {t('checkout.saveDetails')}
            </label>
          </fieldset>
        </div>

        <aside className="card overflow-hidden lg:sticky lg:top-24">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <div className="flex items-center gap-2">
              <h2 className="font-semibold">{t('cart.summary')}</h2>
              <span className="count-pill">{cart.count}</span>
            </div>
            <Link
              to="/cart"
              className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm font-medium text-accent transition hover:bg-accent-soft"
            >
              <Pencil size={14} /> {t('checkout.editCart')}
            </Link>
          </div>

          <ul className="max-h-80 divide-y divide-line overflow-y-auto px-5">
            {lines.map((line) => (
              <li key={line.key} className="flex gap-3 py-4">
                <img onError={hideBroken} src={line.image} alt="" className="h-20 w-16 shrink-0 rounded-xl bg-sand object-cover" />
                <div className="flex min-w-0 flex-1 flex-col text-sm">
                  <p className="line-clamp-2 font-semibold">{productName(line.product, locale, t)}</p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {[line.color, line.size].filter(Boolean).map((value) => (
                      <span key={value} className="rounded-md bg-sand px-1.5 py-0.5 text-xs font-medium text-ink-2">
                        {value}
                      </span>
                    ))}
                  </div>
                  <p className="tabular mt-auto pt-1.5 text-xs text-muted">
                    {line.quantity.toLocaleString(locale === 'ar' ? 'ar-EG' : 'en')} × {formatCurrency(line.product.price, locale)}
                  </p>
                </div>
                <p className="tabular shrink-0 text-sm font-bold">{formatCurrency(line.product.price * line.quantity, locale)}</p>
              </li>
            ))}
          </ul>

          <div className="border-t border-line bg-canvas px-5 py-5">
            <dl className="space-y-2.5 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted">{t('cart.subtotal')}</dt>
                <dd className="tabular font-medium">{formatCurrency(total, locale)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">{t('cart.shipping')}</dt>
                <dd className="rounded-md bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700">{t('cart.shippingNote')}</dd>
              </div>
              <div className="flex items-baseline justify-between border-t border-dashed border-line-strong pt-3">
                <dt className="font-semibold">{t('cart.total')}</dt>
                <dd className="tabular text-xl font-extrabold tracking-tight">{formatCurrency(total, locale)}</dd>
              </div>
            </dl>

            {error ? (
              <p role="alert" className="mt-4 rounded-xl bg-danger-soft px-3 py-2.5 text-sm text-danger">
                {error}
              </p>
            ) : null}

            <button type="submit" disabled={submitting} className="btn btn-primary mt-5 h-12 w-full text-[15px] shadow-lg shadow-accent/25">
              {submitting ? <Loader2 size={16} className="animate-spin" /> : <ShieldCheck size={17} />}
              {submitting ? t('checkout.placing') : t('checkout.place', { total: formatCurrency(total, locale) })}
            </button>

            <ul className="mt-5 space-y-2.5 text-xs text-ink-2">
              {[
                { icon: Banknote, text: t('checkout.perkCash') },
                { icon: PhoneCall, text: t('checkout.perkCall') },
                { icon: PackageCheck, text: t('checkout.perkTrack') },
              ].map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-center gap-2.5">
                  <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-white text-accent ring-1 ring-line">
                    <Icon size={14} />
                  </span>
                  {text}
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </form>
    </section>
  )
}
