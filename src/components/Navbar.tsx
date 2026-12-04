import { Menu, Search, Shirt, ShoppingBag, UserRound, X } from 'lucide-react'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link, NavLink, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useCart } from '../cart'
import { useTranslation } from '../i18n'
import { useAuth } from '../lib/auth'
import AccountDrawer from './AccountDrawer'
import LanguageSwitcher from './LanguageSwitcher'

export default function Navbar() {
  const { t } = useTranslation()
  const location = useLocation()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [open, setOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const closeAccount = useCallback(() => setAccountOpen(false), [])
  const [scrolled, setScrolled] = useState(false)
  const [query, setQuery] = useState(params.get('q') ?? '')
  const { count } = useCart()
  const { user } = useAuth()
  const iconButton =
    'relative grid size-10 place-items-center rounded-xl border border-line bg-white text-ink-2 transition hover:border-line-strong hover:bg-sand hover:text-ink'

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Close the mobile menu on navigation and keep the search box in sync.
  const routeKey = location.pathname + location.search
  const [lastRoute, setLastRoute] = useState(routeKey)
  if (routeKey !== lastRoute) {
    setLastRoute(routeKey)
    setOpen(false)
    setQuery(params.get('q') ?? '')
  }

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  function submitSearch(event: FormEvent) {
    event.preventDefault()
    const value = query.trim()
    navigate(value ? `/products?q=${encodeURIComponent(value)}` : '/products')
  }

  const links = [
    { to: '/', label: t('nav.home'), end: true },
    { to: '/products', label: t('nav.shop') },
    { to: '/categories', label: t('nav.categories') },
  ]

  const searchBox = (className: string) => (
    <form role="search" onSubmit={submitSearch} className={className}>
      <label className="relative block">
        <span className="sr-only">{t('nav.search')}</span>
        <Search size={16} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-subtle" />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t('nav.search')}
          className="h-10 w-full rounded-xl border border-line bg-canvas ps-9 pe-3 text-sm outline-none transition placeholder:text-subtle hover:border-line-strong focus:border-accent focus:bg-white focus:ring-3 focus:ring-accent/15"
        />
      </label>
    </form>
  )

  return (
    <header
      className={`sticky top-0 z-40 border-b bg-white/85 backdrop-blur-md transition-[border-color,box-shadow] ${
        scrolled ? 'border-line shadow-[0_1px_12px_rgb(15_23_42/0.06)]' : 'border-transparent'
      }`}
    >
      <div className="container-x flex h-16 items-center gap-4">
        <Link to="/" className="flex shrink-0 items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-xl bg-accent text-white shadow-sm shadow-accent/30">
            <Shirt size={18} strokeWidth={2.2} />
          </span>
          <span className="text-[15px] font-bold tracking-tight">{t('brand')}</span>
        </Link>

        <nav className="ms-4 hidden items-center gap-1 md:flex">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) =>
                `rounded-lg px-3 py-2 text-sm font-medium transition ${
                  isActive ? 'bg-sand text-ink' : 'text-muted hover:bg-sand/70 hover:text-ink'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="ms-auto flex items-center gap-2">
          {searchBox('hidden w-64 lg:block')}
          <LanguageSwitcher />
          <button
            type="button"
            onClick={() => setAccountOpen(true)}
            className={iconButton}
            aria-haspopup="dialog"
            aria-expanded={accountOpen}
            aria-label={user ? t('nav.account') : t('nav.signIn')}
            title={user ? t('nav.account') : t('nav.signIn')}
          >
            <UserRound size={18} />
            {user ? <span className="absolute -end-0.5 -top-0.5 size-2.5 rounded-full border-2 border-white bg-emerald-500" /> : null}
          </button>
          <Link to="/cart" className={iconButton} aria-label={`${t('nav.cart')} (${count})`} title={t('nav.cart')}>
            <ShoppingBag size={18} />
            {count ? (
              <span className="tabular absolute -end-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1 text-[11px] font-bold text-white ring-2 ring-white">
                {count > 99 ? '99+' : count}
              </span>
            ) : null}
          </Link>
          <button
            type="button"
            className="grid size-10 place-items-center rounded-xl border border-line bg-white text-ink-2 transition hover:bg-sand md:hidden"
            aria-label={t('nav.toggleMenu')}
            aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {open ? (
        <div className="border-t border-line bg-white md:hidden" style={{ animation: 'fade-in 0.15s both' }}>
          <div className="container-x flex flex-col gap-1 py-3">
            {searchBox('mb-2')}
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) =>
                  `rounded-xl px-3 py-2.5 text-sm font-medium ${
                    isActive ? 'bg-accent-soft text-accent' : 'text-ink-2 hover:bg-sand'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </div>
        </div>
      ) : null}
      <AccountDrawer open={accountOpen} onClose={closeAccount} />
    </header>
  )
}
