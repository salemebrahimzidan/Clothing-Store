import { Banknote, Check, CheckCircle2, Copy, Loader2, Mail, PackageCheck, Pencil, Phone, PhoneCall, ShieldCheck } from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import GovernorateSelect, { matchGovernorate } from '../components/GovernorateSelect'
import { useCart } from '../cart'
import { refreshCatalog, useCatalog } from '../data/catalog'
import districts from '../data/districts.json'
import { useShippingFee } from '../data/shipping'
import { useTranslation } from '../i18n'
import { saveDetails, useAuth, type CustomerDetails } from '../lib/auth'
import { supabase } from '../lib/supabase'
import { formatCurrency } from '../utils/formatCurrency'
import { orderCode, rememberOrder } from '../utils/orderCode'
import { createWhatsAppOrderUrl } from '../utils/whatsapp'
import { hideBroken } from '../utils/image'
import { productName } from '../utils/productText'

const districtLists = districts as Record<string, string[]>

type AddressFields = { city: string; district: string; address: string }

function addressFrom(details: CustomerDetails): AddressFields {
  return {
    city: matchGovernorate(details.city),
    district: details.district?.trim() ?? '',
    address: details.address?.trim() ?? '',
  }
}

function DeliveryAddress({ details, onPlace, persist }: { details: CustomerDetails; onPlace: (city: string, district: string) => void; persist: boolean }) {
  const { t } = useTranslation()
  const initial = addressFrom(details)
  const [committed, setCommitted] = useState(initial)
  const [editing, setEditing] = useState(!(initial.city && initial.address))
  const [governorate, setGovernorate] = useState(initial.city)
  const [district, setDistrict] = useState(initial.district)
  const [address, setAddress] = useState(initial.address)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState(false)
  const pendingSave = useRef<string | null>(null)

  function placeLine(city: string, center: string) {
    return [center.trim(), city.trim()].filter(Boolean).join('، ')
  }

  function applyPlace(city: string, center: string) {
    setAddress(placeLine(city, center))
  }

  useEffect(() => {
    const incoming = addressFrom(details)
    const key = JSON.stringify(incoming)
    if (pendingSave.current && pendingSave.current !== key) return
    pendingSave.current = null
    setCommitted((current) =>
      current.city === incoming.city && current.district === incoming.district && current.address === incoming.address ? current : incoming,
    )
  }, [details.city, details.district, details.address])

  const activeCity = editing ? governorate : committed.city
  const activeDistrict = editing ? district : committed.district
  useEffect(() => {
    onPlace(activeCity, activeDistrict)
  }, [activeCity, activeDistrict, onPlace])

  const hasSaved = Boolean(committed.city && committed.address)
  const dirty = governorate !== committed.city || district.trim() !== committed.district || address.trim() !== committed.address
  const list = districtLists[governorate] ?? []
  const canSave = Boolean(governorate && address.trim() && (list.length === 0 || district.trim()))

  function showSaved() {
    setGovernorate(committed.city)
    setDistrict(committed.district)
    setAddress(committed.address)
    setSaveError(false)
    setEditing(false)
  }

  function onGovernorate(value: string) {
    setSaveError(false)
    if (value === governorate) return
    const nextDistrict = value === committed.city ? committed.district : ''
    setGovernorate(value)
    setDistrict(nextDistrict)
    applyPlace(value, nextDistrict)
  }

  async function saveAddress() {
    if (!dirty || !canSave || saving) return
    const next: AddressFields = { city: governorate, district: district.trim(), address: address.trim() }
    setSaving(true)
    setSaveError(false)
    const ok = await saveDetails(next)
    setSaving(false)
    if (!ok) {
      setSaveError(true)
      return
    }
    pendingSave.current = JSON.stringify(next)
    setCommitted(next)
    setDistrict(next.district)
    setAddress(next.address)
    setEditing(false)
  }

  if (!editing) {
    return (
      <div className="flex items-start justify-between gap-3 rounded-xl border border-line bg-canvas p-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-accent">{t('checkout.defaultAddress')}</p>
          <p className="mt-1 text-sm font-semibold">{[committed.city, committed.district].filter(Boolean).join('، ')}</p>
          <p className="mt-0.5 text-sm text-muted">{committed.address}</p>
        </div>
        <button type="button" onClick={() => setEditing(true)} className="btn btn-ghost btn-sm shrink-0">
          {t('checkout.changeAddress')}
        </button>
        <input type="hidden" name="city" value={committed.city} />
        <input type="hidden" name="district" value={committed.district} />
        <input type="hidden" name="address" value={committed.address} />
      </div>
    )
  }

  const districtOptions = district && !list.includes(district) ? [district, ...list] : list

  return (
    <div className="space-y-4">
      {hasSaved ? (
        <button type="button" onClick={showSaved} className="text-sm font-semibold text-accent hover:underline">
          {t('checkout.useSavedAddress')}
        </button>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="label">{t('checkout.governorate')}</span>
          <GovernorateSelect
            name="city"
            required
            defaultValue={governorate}
            onChange={onGovernorate}
            placeholder={t('checkout.cityPick')}
            searchPlaceholder={t('checkout.citySearch')}
            emptyText={t('checkout.cityNone')}
          />
        </label>
        <label className="block">
          <span className="label">{t('checkout.district')}</span>
          <GovernorateSelect
            key={governorate || 'district'}
            name="district"
            options={districtOptions}
            required={districtOptions.length > 0}
            defaultValue={district}
            onChange={(value) => {
              setDistrict(value)
              setSaveError(false)
              applyPlace(governorate, value)
            }}
            placeholder={t('checkout.districtPick')}
            searchPlaceholder={t('checkout.districtSearch')}
            emptyText={t('checkout.districtNone')}
          />
        </label>
      </div>
      <label className="block">
        <span className="label">{t('checkout.address')}</span>
        <input
          required
          name="address"
          maxLength={500}
          autoComplete="street-address"
          value={address}
          onChange={(event) => {
            setAddress(event.target.value)
            setSaveError(false)
          }}
          className="field"
        />
      </label>
      {persist && (dirty || saveError) ? (
        <div className="flex flex-wrap items-center justify-end gap-3">
          {saveError ? (
            <p role="alert" className="text-sm text-danger">
              {t('order.errors.generic')}
            </p>
          ) : null}
          <button type="button" onClick={() => void saveAddress()} disabled={!dirty || !canSave || saving} className="btn btn-primary btn-sm">
            {saving ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
            {saving ? t('checkout.savingAddress') : t('checkout.saveAddress')}
          </button>
        </div>
      ) : null}
    </div>
  )
}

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
  const [params, setParams] = useSearchParams()
  // The cart clears in the same moment the order is saved. That update can
  // paint before the address bar has the order number, and the empty-cart
  // redirect would hide it. The ref is already set, so the number stays.
  const heldOrder = useRef(params.get('order') ?? '')
  const placedOrder = params.get('order') || heldOrder.current
  useEffect(() => {
    if (placedOrder) rememberOrder(placedOrder)
  }, [placedOrder])
  const [copied, setCopied] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [editContact, setEditContact] = useState(false)
  const [shipPlace, setShipPlace] = useState(() => ({
    city: matchGovernorate(details.city),
    district: details.district?.trim() ?? '',
  }))
  const onPlace = useCallback((city: string, district: string) => {
    setShipPlace((current) => (current.city === city && current.district === district ? current : { city, district }))
  }, [])
  const shipping = useShippingFee(shipPlace.city, shipPlace.district)
  // A signed-in customer can reuse the name and phone saved on the account.
  // A guest types them on this order; an account is not required.
  const hasContact = Boolean(user && details.full_name?.trim() && details.phone?.trim())
  const showContactInputs = !user || editContact || !hasContact

  if (!ready) {
    return (
      <div className="grid place-items-center py-32 text-muted">
        <Loader2 className="animate-spin" />
      </div>
    )
  }

  if (placedOrder) {
    const reviewUrl = createWhatsAppOrderUrl(t('checkout.reviewMessage', { id: placedOrder }))
    return (
      <section className="container-x py-16">
        <div className="card mx-auto max-w-lg p-8 text-center" style={{ animation: 'rise-in 0.4s both' }}>
          <span className="mx-auto grid size-16 place-items-center rounded-full bg-ok-soft text-ok">
            <CheckCircle2 size={32} />
          </span>
          <h1 className="mt-5 text-2xl font-bold">{t('checkout.successTitle')}</h1>
          <p className="mt-2 text-muted">{t('checkout.successBody')}</p>
          <p className="mt-6 text-xs font-semibold tracking-wide text-muted">{t('checkout.orderCodeLabel')}</p>
          <p className="mt-1 font-mono text-3xl font-bold tracking-[0.18em] text-ink" dir="ltr">{placedOrder}</p>
          <button
            type="button"
            className="btn btn-ghost btn-sm mx-auto mt-3"
            onClick={() => {
              void navigator.clipboard.writeText(placedOrder).then(() => {
                setCopied(true)
                window.setTimeout(() => setCopied(false), 2000)
              })
            }}
          >
            {copied ? <Check size={14} /> : <Copy size={14} />}
            {copied ? t('checkout.copiedOrder') : t('checkout.copyOrder')}
          </button>
          {!user ? <p className="mt-4 text-sm text-muted">{t('checkout.guestKeep')}</p> : null}
          <div className="mt-7 flex flex-wrap justify-center gap-2">
            {!user ? (
              <a href={reviewUrl} target="_blank" rel="noreferrer" className="btn btn-primary">
                {t('checkout.reviewOrder')}
              </a>
            ) : (
              <Link to="/account" className="btn btn-primary">
                {t('checkout.viewOrders')}
              </Link>
            )}
            <Link to="/products" className="btn btn-ghost">
              {t('checkout.backToShop')}
            </Link>
          </div>
        </div>
      </section>
    )
  }

  if (cart.items.length === 0) return <Navigate to="/cart" replace />

  const lines = cart.items.map((item) => {
    const product = findById(item.product.id) ?? item.product
    const image = product.colors.find((color) => color.name === item.color)?.image ?? product.image
    return { ...item, product, image }
  })
  const total = lines.reduce((sum, line) => sum + line.product.price * line.quantity, 0)
  const grand = total + (shipping ?? 0)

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
    const order = {
      p_customer_name: field('name'),
      p_email: user?.email ?? null,
      p_phone: field('phone'),
      p_address: field('address').startsWith(field('district')) && field('district')
        ? field('address')
        : [field('district'), field('address')].filter(Boolean).join('، '),
      p_city: field('city'),
      p_items: lines.map((line) => ({
        product_id: line.product.dbId,
        size: line.size,
        color_name: line.color,
        quantity: line.quantity,
      })),
    }
    // The order has one phone column; a second contact number travels in the notes.
    const notes = (extra = '') =>
      [field('phone2') ? `${t('checkout.phone2Note')}: ${field('phone2')}` : '', extra, field('notes')].filter(Boolean).join('\n') || null
    // The server adds the shipping price from the admin's table to the order.
    let { data, error: orderError } = await supabase.rpc('create_store_order_v2', {
      ...order,
      p_notes: notes(),
      p_center: field('district') || null,
    })
    // Until the shipping SQL is installed, fall back to the original checkout.
    if (orderError?.code === 'PGRST202') {
      ;({ data, error: orderError } = await supabase.rpc('create_store_order', {
        ...order,
        p_postal_code: null,
        p_notes: notes(shipping != null ? `${t('cart.shipping')}: ${formatCurrency(shipping, locale)}` : ''),
      }))
    }
    if (orderError) {
      setSubmitting(false)
      const known = ORDER_ERRORS.find((code) => orderError.message.includes(code))
      setError(t(known ? `order.errors.${known}` : 'order.errors.generic'))
      return
    }
    if (user && form.get('remember')) {
      await saveDetails({ full_name: field('name'), phone: field('phone'), phone2: field('phone2'), city: field('city'), district: field('district'), address: field('address') })
    }
    const code = orderCode(typeof data === 'string' ? data : '')
    if (!code) {
      setSubmitting(false)
      setError(t('order.errors.generic'))
      return
    }
    heldOrder.current = code
    rememberOrder(code)
    setParams({ order: code }, { replace: true })
    setSubmitting(false)
    cart.clear()
    refreshCatalog()
    window.scrollTo({ top: 0 })
  }

  return (
    <section className="container-x py-8 md:py-12">
      <h1 className="mb-6 text-3xl font-extrabold tracking-tight">{t('checkout.title')}</h1>

      {/* Remount once the account loads so its saved details fill the form. */}
      <form key={user?.id ?? 'guest'} onSubmit={submit} className="grid gap-6 lg:grid-cols-[1fr_380px] lg:items-start">
        <div className="space-y-6">
          <fieldset className="card p-3">
            <legend className="sr-only">{t('checkout.contact')}</legend>
            {!user ? <p className="mb-2.5 rounded-lg bg-canvas px-2.5 py-2 text-xs text-muted">{t('checkout.guestNote')}</p> : null}
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold leading-none">{t('checkout.contact')}</h2>
              {hasContact && !showContactInputs ? (
                <span className="text-[11px] text-subtle">{t('checkout.fromAccount')}</span>
              ) : null}
              {hasContact ? (
                <button
                  type="button"
                  onClick={() => setEditContact((value) => !value)}
                  className="ms-auto inline-flex h-7 items-center gap-1 rounded-lg px-2 text-xs font-medium text-accent transition hover:bg-accent-soft"
                >
                  {editContact ? <Check size={13} /> : <Pencil size={13} />}
                  {editContact ? t('checkout.done') : t('checkout.change')}
                </button>
              ) : null}
            </div>

            {showContactInputs ? (
              <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                {user && !hasContact ? <p className="rounded-lg bg-accent-soft px-2.5 py-2 text-xs text-accent sm:col-span-2">{t('checkout.missingContact')}</p> : null}
                <label className="block">
                  <span className="label mb-1 text-xs">{t('checkout.fullName')}</span>
                  <input required name="name" maxLength={200} autoComplete="name" defaultValue={details.full_name ?? ''} className="field min-h-9 py-1.5" />
                </label>
                <label className="block">
                  <span className="label mb-1 text-xs">{t('checkout.phone')}</span>
                  <input required name="phone" type="tel" dir="ltr" minLength={6} maxLength={32} autoComplete="tel" defaultValue={details.phone ?? ''} className="field min-h-9 py-1.5 text-start" />
                </label>
              </div>
            ) : (
              <div className="mt-2.5 flex min-w-0 items-center gap-2.5">
                <input type="hidden" name="name" value={details.full_name ?? ''} />
                <input type="hidden" name="phone" value={details.phone ?? ''} />
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-accent text-xs font-bold text-white uppercase">
                  {(details.full_name ?? '').slice(0, 1)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold leading-5">{details.full_name}</p>
                  <p className="flex min-w-0 items-center gap-1.5 text-xs leading-5 text-muted">
                    <span className="inline-flex shrink-0 items-center gap-1">
                      <Phone size={12} className="text-subtle" />
                      <span className="tabular" dir="ltr">{details.phone}</span>
                    </span>
                    <span className="text-subtle" aria-hidden>·</span>
                    <span className="inline-flex min-w-0 items-center gap-1">
                      <Mail size={12} className="shrink-0 text-subtle" />
                      <span className="truncate" dir="ltr">{user?.email}</span>
                    </span>
                  </p>
                </div>
              </div>
            )}

            <label className="mt-2.5 flex items-center gap-2 rounded-lg border border-line bg-canvas px-2.5 focus-within:border-accent focus-within:ring-[3px] focus-within:ring-accent/15">
              <Phone size={14} className="shrink-0 text-subtle" aria-hidden />
              <input
                name="phone2"
                type="tel"
                dir="ltr"
                maxLength={32}
                pattern="\+?[0-9 \(\)\-]{6,32}"
                autoComplete="tel"
                defaultValue={details.phone2 ?? ''}
                placeholder={t('checkout.phone2')}
                aria-label={t('checkout.phone2')}
                title={t('checkout.phone2Hint')}
                className="h-9 min-w-0 flex-1 bg-transparent text-end text-sm outline-none placeholder:text-subtle"
              />
            </label>
          </fieldset>

          <fieldset className="card space-y-4 p-5 md:p-6">
            <legend className="sr-only">{t('checkout.delivery')}</legend>
            <h2 className="font-semibold">{t('checkout.delivery')}</h2>
            <DeliveryAddress details={details} onPlace={onPlace} persist={Boolean(user)} />
            <label className="block">
              <span className="label">{t('checkout.notes')}</span>
              <textarea name="notes" rows={2} maxLength={2000} className="field" />
            </label>
            {user ? (
              <label className="flex items-center gap-2 text-sm text-ink-2">
                <input type="checkbox" name="remember" defaultChecked className="size-4 accent-[var(--color-accent)]" />
                {t('checkout.saveDetails')}
              </label>
            ) : null}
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
                <dd className={shipping == null ? 'rounded-md bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700' : 'tabular font-medium'}>
                  {shipping == null ? t(shipPlace.city ? 'cart.shippingMissing' : 'cart.shippingNote') : formatCurrency(shipping, locale)}
                </dd>
              </div>
              <div className="flex items-baseline justify-between border-t border-dashed border-line-strong pt-3">
                <dt className="font-semibold">{t('cart.total')}</dt>
                <dd className="tabular text-xl font-extrabold tracking-tight">{formatCurrency(grand, locale)}</dd>
              </div>
            </dl>

            {error ? (
              <p role="alert" className="mt-4 rounded-xl bg-danger-soft px-3 py-2.5 text-sm text-danger">
                {error}
              </p>
            ) : null}

            <button type="submit" disabled={submitting} className="btn btn-primary mt-5 h-12 w-full text-[15px] shadow-lg shadow-accent/25">
              {submitting ? <Loader2 size={16} className="animate-spin" /> : <ShieldCheck size={17} />}
              {submitting ? t('checkout.placing') : t('checkout.place', { total: formatCurrency(grand, locale) })}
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
