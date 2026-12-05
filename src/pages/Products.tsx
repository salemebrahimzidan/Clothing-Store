import { ArrowUpDown, Check, ChevronDown, PackageSearch, Search, X } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import ProductCard from '../components/ProductCard'
import { useCatalog } from '../data/catalog'
import { useTranslation } from '../i18n'
import type { ProductCategory } from '../types/product'
import { productName } from '../utils/productText'

type Filter = 'All' | ProductCategory | 'Featured'
type Sort = 'featured' | 'price-asc' | 'price-desc' | 'name'

function fold(value: string) {
  return value
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function SortMenu({
  value,
  label,
  options,
  onChange,
}: {
  value: Sort
  label: string
  options: { value: Sort; label: string }[]
  onChange: (value: Sort) => void
}) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const rootRef = useRef<HTMLDivElement>(null)
  const listId = useId()
  const selected = options.find((option) => option.value === value) ?? options[0]

  useEffect(() => {
    if (!open) return
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', onPointer)
    return () => document.removeEventListener('pointerdown', onPointer)
  }, [open])

  function show() {
    setActive(Math.max(0, options.findIndex((option) => option.value === value)))
    setOpen(true)
  }

  function choose(option: (typeof options)[number] | undefined) {
    if (!option) return
    onChange(option.value)
    setOpen(false)
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (!open) {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp' || event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        show()
      }
      return
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActive((index) => (index + 1) % options.length)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActive((index) => (index - 1 + options.length) % options.length)
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      choose(options[active])
    } else if (event.key === 'Escape' || event.key === 'Tab') {
      setOpen(false)
    }
  }

  return (
    <div ref={rootRef} className="relative min-w-0 sm:w-52">
      <button
        type="button"
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKeyDown}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={`${label}: ${selected.label}`}
        aria-activedescendant={open ? `${listId}-${active}` : undefined}
        className={`flex h-11 w-full items-center gap-2 rounded-xl border bg-white ps-3 pe-2.5 text-sm whitespace-nowrap transition-colors ${
          open ? 'border-accent ring-3 ring-accent/15' : 'border-line-strong hover:bg-canvas'
        }`}
      >
        <ArrowUpDown size={15} className="shrink-0 text-subtle" />
        <span className="flex-1 truncate text-start font-medium text-ink">{selected.label}</span>
        <ChevronDown size={15} className={`shrink-0 text-subtle transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open ? (
        <ul
          id={listId}
          role="listbox"
          aria-label={label}
          className="absolute start-0 top-full z-30 mt-1.5 min-w-full overflow-hidden rounded-xl border border-line bg-white p-1 shadow-[0_16px_40px_-20px_rgb(15_23_42/35%)]"
          style={{ animation: 'fade-in 0.12s both' }}
        >
          {options.map((option, index) => {
            const isSelected = option.value === selected.value
            return (
              <li
                key={option.value}
                id={`${listId}-${index}`}
                role="option"
                aria-selected={isSelected}
                onMouseEnter={() => setActive(index)}
                onClick={() => choose(option)}
                className={`flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm whitespace-nowrap ${
                  index === active ? 'bg-sand text-ink' : 'text-ink-2'
                } ${isSelected ? 'font-semibold text-accent' : ''}`}
              >
                <span className="flex-1">{option.label}</span>
                <Check size={15} className={isSelected ? 'text-accent' : 'invisible'} />
              </li>
            )
          })}
        </ul>
      ) : null}
    </div>
  )
}

const filters: Filter[] = ['All', 'Women', 'Men', 'Featured']
const sorts: Sort[] = ['featured', 'price-asc', 'price-desc', 'name']
const sortKey: Record<Sort, string> = {
  featured: 'shop.sortFeatured',
  'price-asc': 'shop.sortPriceAsc',
  'price-desc': 'shop.sortPriceDesc',
  name: 'shop.sortName',
}

export default function Products() {
  const [params, setParams] = useSearchParams()
  const { t, locale } = useTranslation()
  const { products } = useCatalog()

  const category = params.get('category') as ProductCategory | null
  const featuredOnly = params.get('featured') === '1'
  const inStockOnly = params.get('stock') === '1'
  const query = params.get('q') ?? ''
  const sort = (sorts.includes(params.get('sort') as Sort) ? params.get('sort') : 'featured') as Sort
  const active: Filter = featuredOnly ? 'Featured' : (category ?? 'All')

  function update(changes: Record<string, string | null>) {
    const next = new URLSearchParams(params)
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    setParams(next, { replace: true })
  }

  function applyFilter(filter: Filter) {
    update({
      category: filter === 'Women' || filter === 'Men' ? filter : null,
      featured: filter === 'Featured' ? '1' : null,
    })
  }

  const counts = useMemo(
    () => ({
      All: products.length,
      Women: products.filter((product) => product.category === 'Women').length,
      Men: products.filter((product) => product.category === 'Men').length,
      Featured: products.filter((product) => product.featured).length,
    }),
    [products],
  )

  const visible = useMemo(() => {
    const words = fold(query).split(' ').filter(Boolean)
    const list = products.filter((product) => {
      if (featuredOnly && !product.featured) return false
      if (category && product.category !== category) return false
      if (inStockOnly && product.soldOut) return false
      if (words.length === 0) return true
      const haystack = fold(
        [product.name, product.nameAr, product.description, product.descriptionAr, ...product.colors.map((color) => color.name)]
          .filter(Boolean)
          .join(' '),
      )
      return words.every((word) => haystack.includes(word))
    })
    const byName = (a: (typeof list)[number], b: (typeof list)[number]) =>
      productName(a, locale, t).localeCompare(productName(b, locale, t), locale)
    return [...list].sort((a, b) => {
      if (sort === 'price-asc') return a.price - b.price
      if (sort === 'price-desc') return b.price - a.price
      if (sort === 'name') return byName(a, b)
      // Featured first, then in-stock before sold out.
      return Number(Boolean(b.featured)) - Number(Boolean(a.featured)) || Number(Boolean(a.soldOut)) - Number(Boolean(b.soldOut))
    })
  }, [products, query, featuredOnly, category, inStockOnly, sort, locale, t])

  const label = (filter: Filter) =>
    filter === 'All' ? t('shop.all') : filter === 'Featured' ? t('categories.Offers') : t(`categories.${filter}`)
  const hasFilters = active !== 'All' || Boolean(query) || inStockOnly

  return (
    <div>
      <section className="border-b border-line bg-white">
        <div className="container-x py-10 md:py-12">
          <p className="text-sm font-semibold text-accent">{t('shop.eyebrow')}</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight md:text-4xl">{t('shop.title')}</h1>
          <p className="mt-2 max-w-xl text-muted">{t('shop.body')}</p>
        </div>
      </section>

      <section className="container-x py-8">
        {/* Toolbar */}
        <div className="card mb-6 flex flex-col gap-3 p-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="segmented scrollbar-none w-fit max-w-full self-start overflow-x-auto" role="group" aria-label={t('home.filterLabel')}>
            {filters.map((filter) => (
              <button key={filter} type="button" aria-pressed={active === filter} onClick={() => applyFilter(filter)}>
                {label(filter)} <span className="count-pill">{counts[filter]}</span>
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <label className="relative block min-w-0 sm:w-80">
              <span className="sr-only">{t('shop.searchPlaceholder')}</span>
              <Search size={16} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-subtle" />
              <input
                type="search"
                value={query}
                onChange={(event) => update({ q: event.target.value || null })}
                placeholder={t('shop.searchPlaceholder')}
                className="field !h-11 !min-h-11 ps-9 pe-9"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => update({ q: null })}
                  aria-label={t('shop.clearSearch')}
                  className="absolute end-1.5 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-lg text-muted hover:bg-sand hover:text-ink"
                >
                  <X size={14} />
                </button>
              ) : null}
            </label>

            <button
              type="button"
              aria-pressed={inStockOnly}
              onClick={() => update({ stock: inStockOnly ? null : '1' })}
              className={`inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl border px-3 text-sm font-medium transition-colors ${
                inStockOnly
                  ? 'border-accent bg-accent-soft text-accent'
                  : 'border-line-strong bg-white text-ink-2 hover:bg-canvas'
              }`}
            >
              <span
                className={`grid size-4 place-items-center rounded-[5px] border ${
                  inStockOnly ? 'border-accent bg-accent text-white' : 'border-line-strong bg-white'
                }`}
              >
                {inStockOnly ? <Check size={11} strokeWidth={3} /> : null}
              </span>
              {t('shop.inStockOnly')}
            </button>

            <SortMenu
              value={sort}
              label={t('shop.sort')}
              options={sorts.map((option) => ({ value: option, label: t(sortKey[option]) }))}
              onChange={(next) => update({ sort: next === 'featured' ? null : next })}
            />
          </div>
        </div>

        <div className="mb-4 flex items-center justify-between gap-3 text-sm text-muted">
          <p className="tabular">{t('shop.results', { count: visible.length })}</p>
          {hasFilters ? (
            <button
              type="button"
              onClick={() => setParams({}, { replace: true })}
              className="inline-flex items-center gap-1 font-medium text-accent hover:underline"
            >
              <X size={14} /> {t('shop.clear')}
            </button>
          ) : null}
        </div>

        {visible.length ? (
          <div key={`${active}-${sort}`} className="product-grid">
            {visible.map((product, index) => (
              <ProductCard key={product.id} product={product} index={index} />
            ))}
          </div>
        ) : (
          <div className="card flex flex-col items-center px-6 py-16 text-center">
            <span className="grid size-14 place-items-center rounded-2xl bg-sand text-muted">
              <PackageSearch size={26} />
            </span>
            <h2 className="mt-4 text-lg font-semibold">{t('shop.emptyTitle')}</h2>
            <p className="mt-1 text-sm text-muted">{t('shop.emptyBody')}</p>
            <button type="button" onClick={() => setParams({}, { replace: true })} className="btn btn-ghost btn-sm mt-5">
              {t('shop.clear')}
            </button>
          </div>
        )}
      </section>
    </div>
  )
}
