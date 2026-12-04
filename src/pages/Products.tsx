import { PackageSearch, Search, X } from 'lucide-react'
import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import ProductCard from '../components/ProductCard'
import { useCatalog } from '../data/catalog'
import { useTranslation } from '../i18n'
import type { ProductCategory } from '../types/product'
import { productName } from '../utils/productText'

type Filter = 'All' | ProductCategory | 'Featured'
type Sort = 'featured' | 'price-asc' | 'price-desc' | 'name'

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
    const needle = query.trim().toLowerCase()
    const list = products.filter((product) => {
      if (featuredOnly && !product.featured) return false
      if (category && product.category !== category) return false
      if (inStockOnly && product.soldOut) return false
      if (!needle) return true
      return (
        product.name.toLowerCase().includes(needle) ||
        productName(product, locale, t).toLowerCase().includes(needle) ||
        (product.nameAr ?? '').includes(needle)
      )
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
        <div className="card mb-6 flex flex-col gap-3 p-3 lg:flex-row lg:items-center">
          <div className="segmented scrollbar-none max-w-full overflow-x-auto" role="group" aria-label={t('home.filterLabel')}>
            {filters.map((filter) => (
              <button key={filter} type="button" aria-pressed={active === filter} onClick={() => applyFilter(filter)}>
                {label(filter)} <span className="count-pill">{counts[filter]}</span>
              </button>
            ))}
          </div>

          <div className="flex flex-1 flex-wrap items-center gap-2 lg:justify-end">
            <label className="relative min-w-48 flex-1 lg:max-w-72">
              <span className="sr-only">{t('shop.searchPlaceholder')}</span>
              <Search size={16} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-subtle" />
              <input
                type="search"
                value={query}
                onChange={(event) => update({ q: event.target.value || null })}
                placeholder={t('shop.searchPlaceholder')}
                className="field !min-h-10 ps-9"
              />
            </label>

            <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-line-strong bg-white px-3 text-sm font-medium text-ink-2 hover:bg-canvas">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(event) => update({ stock: event.target.checked ? '1' : null })}
                className="size-4 accent-[var(--color-accent)]"
              />
              {t('shop.inStockOnly')}
            </label>

            <label className="flex items-center gap-2 text-sm">
              <span className="sr-only">{t('shop.sort')}</span>
              <select
                value={sort}
                onChange={(event) => update({ sort: event.target.value === 'featured' ? null : event.target.value })}
                className="field !min-h-10 !w-auto cursor-pointer pe-8"
              >
                {sorts.map((option) => (
                  <option key={option} value={option}>
                    {t(sortKey[option])}
                  </option>
                ))}
              </select>
            </label>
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
