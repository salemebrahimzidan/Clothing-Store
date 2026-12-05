import { ArrowLeft, ArrowRight, Check, ChevronLeft, ChevronRight, Loader2, LogIn, LogOut, MapPin, Package, Pencil, Phone, ShoppingBag, UserPlus, UserRound, X } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { useCart } from '../cart'
import { useTranslation } from '../i18n'
import GovernorateSelect, { matchGovernorate } from './GovernorateSelect'
import districts from '../data/districts.json'
import { saveDetails, signOut, useAuth, type CustomerDetails } from '../lib/auth'

type Props = { open: boolean; onClose: () => void }

// Side panel opened from the header's person icon: account summary, quick
// links and sign out for customers; sign in / create account for guests.
export default function AccountDrawer({ open, onClose }: Props) {
  const { t, dir } = useTranslation()
  const { user, details } = useAuth()
  const { count } = useCart()
  const panelRef = useRef<HTMLDivElement>(null)
  const Chevron = dir === 'rtl' ? ChevronLeft : ChevronRight
  const [view, setView] = useState<'menu' | 'edit'>('menu')
  const [saved, setSaved] = useState(false)
  // Closing the panel always returns it to the menu.
  if (!open && (view !== 'menu' || saved)) {
    setView('menu')
    setSaved(false)
  }

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    panelRef.current?.focus()
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = previous
    }
  }, [open, onClose])

  const name = details.full_name || user?.email?.split('@')[0] || ''
  const links = [
    { to: '/account', icon: Package, label: t('account.orders') },
    { to: '/cart', icon: ShoppingBag, label: t('nav.cart'), badge: count },
  ]

  // Portal to <body>: the header's backdrop blur would otherwise trap this
  // fixed panel inside the header's own box.
  return createPortal(
    <div className={`fixed inset-0 z-50 ${open ? "" : "pointer-events-none"}`} inert={!open}>
      <div
        className={`absolute inset-0 bg-slate-900/40 backdrop-blur-[2px] transition-opacity duration-200 ${open ? 'opacity-100' : 'opacity-0'}`}
        onClick={onClose}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={user ? t('nav.account') : t('nav.signIn')}
        tabIndex={-1}
        className={`absolute inset-y-0 end-0 flex w-full max-w-sm flex-col bg-white shadow-2xl outline-none transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          open ? 'translate-x-0' : 'ltr:translate-x-full rtl:-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          {view === 'edit' ? (
            <button type="button" onClick={() => setView('menu')} className="inline-flex items-center gap-2 font-bold">
              {dir === 'rtl' ? <ArrowRight size={18} /> : <ArrowLeft size={18} />} {t('drawer.editDetails')}
            </button>
          ) : (
            <h2 className="font-bold">{user ? t('nav.account') : t('nav.signIn')}</h2>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label={t('drawer.close')}
            className="grid size-9 place-items-center rounded-xl text-muted transition hover:bg-sand hover:text-ink"
          >
            <X size={18} />
          </button>
        </div>

        {user && view === 'edit' ? (
          <DetailsForm
            key={user.id}
            details={details}
            onDone={() => {
              setView('menu')
              setSaved(true)
            }}
          />
        ) : user ? (
          <>
            <div className="m-4 rounded-2xl border border-line bg-canvas p-4">
              <div className="flex items-center gap-3">
                <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-accent text-lg font-bold text-white uppercase">
                  {name.slice(0, 1)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{name}</p>
                  <p className="truncate text-sm text-muted" dir="ltr">
                    {user.email}
                  </p>
                </div>
              </div>
              <div className="mt-3 space-y-1.5 border-t border-line pt-3 text-sm text-ink-2">
                <p className="flex items-center gap-2">
                  <Phone size={14} className="shrink-0 text-subtle" />
                  {details.phone ? (
                    <span dir="ltr">{[details.phone, details.phone2].filter(Boolean).join(" · ")}</span>
                  ) : (
                    <span className="text-muted">{t("drawer.noPhone")}</span>
                  )}
                </p>
                {details.city || details.address ? (
                  <p className="flex items-start gap-2">
                    <MapPin size={14} className="mt-0.5 shrink-0 text-subtle" />
                    <span className="line-clamp-2">{[details.address, details.district, details.city].filter(Boolean).join("، ")}</span>
                  </p>
                ) : null}
              </div>
              <button type="button" onClick={() => setView("edit")} className="btn btn-ghost btn-sm mt-3 w-full">
                {saved ? <Check size={14} className="text-ok" /> : <Pencil size={14} />}
                {saved ? t("account.saved") : t("drawer.editDetails")}
              </button>
            </div>

            <nav className="flex-1 space-y-1 overflow-y-auto px-3">
              {links.map(({ to, icon: Icon, label, badge }) => (
                <Link
                  key={to}
                  to={to}
                  onClick={onClose}
                  className="group flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-ink-2 transition hover:bg-sand hover:text-ink"
                >
                  <span className="grid size-9 place-items-center rounded-lg bg-accent-soft text-accent">
                    <Icon size={17} />
                  </span>
                  <span className="flex-1">{label}</span>
                  {badge ? <span className="count-pill">{badge}</span> : null}
                  <Chevron size={16} className="text-subtle transition group-hover:text-ink" />
                </Link>
              ))}
            </nav>

            <div className="border-t border-line p-4">
              <button
                type="button"
                onClick={() => {
                  onClose()
                  void signOut()
                }}
                className="btn btn-ghost w-full !text-danger hover:!bg-danger-soft"
              >
                <LogOut size={16} className="rtl:-scale-x-100" /> {t('auth.signOut')}
              </button>
            </div>
          </>
        ) : (
          <div className="flex flex-1 flex-col px-5 py-8 text-center">
            <span className="mx-auto grid size-16 place-items-center rounded-2xl bg-accent-soft text-accent">
              <UserRound size={28} />
            </span>
            <p className="mt-4 font-semibold">{t('drawer.guestTitle')}</p>
            <p className="mt-1 text-sm text-muted">{t('drawer.guestBody')}</p>
            <div className="mt-6 space-y-2">
              <Link to="/account/login" onClick={onClose} className="btn btn-primary w-full">
                <LogIn size={16} className="rtl:-scale-x-100" /> {t('auth.signIn')}
              </Link>
              <Link to="/account/register" onClick={onClose} className="btn btn-ghost w-full">
                <UserPlus size={16} /> {t('auth.signUp')}
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body,
  )
}

type FormProps = { details: CustomerDetails; onDone: () => void }

const districtLists = districts as Record<string, string[]>

function DetailsForm({ details, onDone }: FormProps) {
  const { t } = useTranslation()
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)
  const [governorate, setGovernorate] = useState(matchGovernorate(details.city))
  const list = districtLists[governorate] ?? []
  const savedDistrict = governorate === matchGovernorate(details.city) ? details.district?.trim() ?? "" : ""
  const districtOptions = savedDistrict && !list.includes(savedDistrict) ? [savedDistrict, ...list] : list

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const field = (key: string) => String(form.get(key) ?? "").trim()
    setSaving(true)
    setFailed(false)
    const ok = await saveDetails({
      full_name: field("name"),
      phone: field("phone"),
      phone2: field("phone2"),
      city: field("city"),
      district: field("district"),
      address: field("address"),
    })
    setSaving(false)
    if (ok) onDone()
    else setFailed(true)
  }

  return (
    <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
      <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
        <label className="block">
          <span className="label">{t("account.fullName")}</span>
          <input required name="name" maxLength={200} autoComplete="name" defaultValue={details.full_name ?? ""} className="field" />
        </label>
        <label className="block">
          <span className="label">{t("account.phone")}</span>
          <input name="phone" type="tel" dir="ltr" minLength={6} maxLength={32} pattern="\+?[0-9 \(\)\-]{6,32}" autoComplete="tel" defaultValue={details.phone ?? ""} className="field text-start" />
        </label>
        <label className="block">
          <span className="label">{t("checkout.phone2")}</span>
          <input name="phone2" type="tel" dir="ltr" maxLength={32} pattern="\+?[0-9 \(\)\-]{6,32}" defaultValue={details.phone2 ?? ""} className="field text-start" />
        </label>

        <div className="space-y-3 border-t border-line pt-4">
          <label className="block">
            <span className="label">{t("checkout.governorate")}</span>
            <GovernorateSelect name="city" defaultValue={governorate} onChange={setGovernorate} placeholder={t('checkout.cityPick')} searchPlaceholder={t('checkout.citySearch')} emptyText={t('checkout.cityNone')} />
          </label>
          <label className="block">
            <span className="label">{t("checkout.district")}</span>
            <GovernorateSelect
              key={governorate || "district"}
              name="district"
              options={districtOptions}
              defaultValue={savedDistrict}
              placeholder={t("checkout.districtPick")}
              searchPlaceholder={t("checkout.districtSearch")}
              emptyText={t("checkout.districtNone")}
            />
          </label>
          <label className="block">
            <span className="label">{t("account.address")}</span>
            <input name="address" maxLength={500} autoComplete="street-address" defaultValue={details.address ?? ""} className="field" />
          </label>
        </div>
      </div>
      <div className="border-t border-line p-4">
        {failed ? <p className="mb-3 rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">{t("order.errors.generic")}</p> : null}
        <button type="submit" disabled={saving} className="btn btn-primary h-11 w-full">
          {saving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
          {t("account.save")}
        </button>
      </div>
    </form>
  )
}
