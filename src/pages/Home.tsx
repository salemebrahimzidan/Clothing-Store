import { ArrowLeft, ArrowRight, Box, Clock, PhoneCall, Sparkles } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { hideBroken } from '../utils/image'
import ProductCard from '../components/ProductCard'
import { useCatalog } from '../data/catalog'
import { useTranslation } from '../i18n'
import type { Product, ProductCategory } from '../types/product'
import { formatCurrency } from '../utils/formatCurrency'
import { productName } from '../utils/productText'

// The store's main photo: always shown at the top, whatever products exist.
const HERO_IMAGE =
  'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1400&q=80'

type FeaturedFilter = 'all' | ProductCategory

function homeProducts(products: Product[], limit = 8): Product[] {
  const featured = products.filter((product) => product.featured)
  const rest = products.filter((product) => !product.featured)
  return [...featured, ...rest].slice(0, limit)
}

function categoryImage(products: Product[], category: ProductCategory) {
  return products.find((product) => product.category === category && product.image)?.image
}

export default function Home() {
  const { t, locale, dir } = useTranslation()
  const { hash } = useLocation()
  const { products, featured } = useCatalog()
  const [filter, setFilter] = useState<FeaturedFilter>('all')
  const Arrow = dir === 'rtl' ? ArrowLeft : ArrowRight

  const picks = homeProducts(products, 8)
  const filters = [
    { id: 'all' as const, label: t('shop.all'), count: picks.length },
    ...(['Women', 'Men'] as ProductCategory[])
      .map((category) => ({
        id: category,
        label: t(`categories.${category}`),
        count: picks.filter((product) => product.category === category).length,
      }))
      .filter((item) => item.count > 0),
  ]
  const visible = filter === 'all' ? picks : picks.filter((product) => product.category === filter)
  const spotlight = products.find((product) => product.featured && !product.soldOut) ?? products.find((p) => !p.soldOut)
  const offerImage = featured.find((product) => product.image)?.image
  const heroImage = HERO_IMAGE

  useEffect(() => {
    if (!hash) return
    requestAnimationFrame(() => document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' }))
  }, [hash])

  const categories = [
    { id: 'Women', label: t('categories.Women'), to: '/products?category=Women', image: categoryImage(products, 'Women'), count: products.filter((p) => p.category === 'Women').length },
    { id: 'Men', label: t('categories.Men'), to: '/products?category=Men', image: categoryImage(products, 'Men'), count: products.filter((p) => p.category === 'Men').length },
    { id: 'Offers', label: t('categories.Offers'), to: '/products?featured=1', image: offerImage, count: featured.length },
  ].filter((category) => category.count > 0)

  const features = [
    { id: 'live', icon: Box },
    { id: 'fast', icon: Clock },
    { id: 'confirm', icon: PhoneCall },
  ]

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-line bg-white">
        <div className="hero-grid pointer-events-none absolute inset-0" aria-hidden />
        <div
          className="pointer-events-none absolute -top-40 start-1/2 size-[560px] -translate-x-1/2 rounded-full bg-accent/10 blur-3xl"
          aria-hidden
        />
        <div className={`container-x relative grid items-center gap-12 py-14 md:py-20 ${heroImage ? 'lg:grid-cols-[1.05fr_1fr]' : ''}`}>
          <div className="animate-in">
            <span className="eyebrow">
              <Sparkles size={13} /> {t('hero.eyebrow')}
            </span>
            <h1 className="mt-5 text-4xl font-extrabold leading-[1.1] tracking-tight text-balance md:text-6xl">
              {t('hero.title')}
            </h1>
            <p className="mt-5 max-w-lg text-base leading-relaxed text-muted md:text-lg">{t('hero.body')}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/products" className="btn btn-primary h-12 px-6">
                {t('hero.cta')} <Arrow size={16} />
              </Link>
              <Link to="/categories" className="btn btn-ghost h-12 px-6">
                {t('hero.secondary')}
              </Link>
            </div>

            <dl className="mt-10 grid max-w-md grid-cols-3 divide-x divide-line rounded-2xl border border-line bg-white/70 py-4 backdrop-blur rtl:divide-x-reverse">
              <div className="px-4">
                <dt className="text-xs text-muted">{t('hero.statProducts')}</dt>
                <dd className="tabular mt-1 text-2xl font-bold">{products.length}</dd>
              </div>
              <div className="px-4">
                <dt className="text-xs text-muted">{t('hero.statCategories')}</dt>
                <dd className="tabular mt-1 text-2xl font-bold">2</dd>
              </div>
              <div className="px-4">
                <dt className="text-xs text-muted">{t('hero.floatTitle')}</dt>
                <dd className="tabular mt-1 flex items-center gap-2 text-2xl font-bold">
                  <span className="relative flex size-2">
                    <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                    <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
                  </span>
                  {products.filter((product) => !product.soldOut).length}
                </dd>
              </div>
            </dl>
          </div>

          {heroImage ? <div className="relative animate-in [animation-delay:120ms]">
            <div className="overflow-hidden rounded-[28px] border border-line bg-sand shadow-[var(--shadow-lift)]">
              <img onError={hideBroken} src={heroImage} alt={t('hero.imageAlt')} className="aspect-[5/4] w-full object-cover lg:aspect-[4/5]" />
            </div>
            {spotlight ? (
              <Link
                to={`/products/${spotlight.id}`}
                className="card absolute -bottom-5 start-4 flex w-64 items-center gap-3 p-3 shadow-[var(--shadow-lift)] transition hover:-translate-y-0.5 md:start-[-1.5rem]"
              >
                <img onError={hideBroken} src={spotlight.image} alt="" className="size-14 rounded-xl object-cover" />
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 text-[11px] font-semibold text-ok">
                    <span className="size-1.5 rounded-full bg-emerald-500" /> {t('hero.floatTitle')}
                  </p>
                  <p className="truncate text-sm font-semibold">{productName(spotlight, locale, t)}</p>
                  <p className="tabular text-sm text-muted">{formatCurrency(spotlight.price, locale)}</p>
                </div>
              </Link>
            ) : null}
          </div> : null}
        </div>
      </section>

      {/* Features */}
      <section className="container-x py-12">
        <div className="grid gap-4 md:grid-cols-3">
          {features.map(({ id, icon: Icon }) => (
            <div key={id} className="card flex items-start gap-4 p-5">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent">
                <Icon size={20} />
              </span>
              <div>
                <h3 className="font-semibold">{t(`home.features.${id}.title`)}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted">{t(`home.features.${id}.body`)}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Categories */}
      {categories.length > 0 ? (
      <section id="categories" className="container-x scroll-mt-24 pb-14">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-accent">{t('home.categoriesEyebrow')}</p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight md:text-3xl">{t('home.categoriesTitle')}</h2>
          </div>
          <Link to="/categories" className="hidden items-center gap-1 text-sm font-semibold text-accent hover:underline sm:inline-flex">
            {t('home.viewAll')} <Arrow size={15} />
          </Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          {categories.map((category) => (
            <Link key={category.id} to={category.to} className="cat-tile group">
              {category.image ? <img onError={hideBroken} src={category.image} alt="" loading="lazy" /> : null}
              <div className="cat-tile__body">
                <div>
                  <p className="text-xl font-bold">{category.label}</p>
                  <p className="text-sm text-white/75">{t('categoriesPage.items', { count: category.count })}</p>
                </div>
                <span className="grid size-10 place-items-center rounded-full bg-white text-ink transition group-hover:scale-110">
                  <Arrow size={17} />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>
      ) : null}

      {/* Featured products */}
      <section id="featured" className="scroll-mt-24 border-y border-line bg-white" aria-labelledby="featured-title">
        <div className="container-x py-14 md:py-20">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-5">
            <div className="max-w-xl">
              <p className="text-sm font-semibold text-accent">{t('home.featured')}</p>
              <h2 id="featured-title" className="mt-1 text-2xl font-bold tracking-tight md:text-3xl">
                {t('home.title')}
              </h2>
              <p className="mt-2 text-sm text-muted md:text-base">{t('home.featuredSubtitle')}</p>
            </div>
            <div className="segmented" role="group" aria-label={t('home.filterLabel')}>
              {filters.map((item) => (
                <button key={item.id} type="button" aria-pressed={filter === item.id} onClick={() => setFilter(item.id)}>
                  {item.label} <span className="count-pill">{item.count}</span>
                </button>
              ))}
            </div>
          </div>

          <div key={filter} className="product-grid">
            {visible.map((product, index) => (
              <ProductCard key={product.id} product={product} index={index} />
            ))}
          </div>

          <div className="mt-10 flex justify-center">
            <Link to="/products" className="btn btn-ghost">
              {t('home.viewAll')} <Arrow size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* Offers banner */}
      <section id="offers" className="container-x scroll-mt-24 py-14">
        <div className="relative grid overflow-hidden rounded-[28px] bg-gradient-to-br from-indigo-600 via-indigo-600 to-violet-600 text-white md:grid-cols-2">
          <div
            className="pointer-events-none absolute inset-0 opacity-20 [background-image:radial-gradient(rgb(255_255_255/0.5)_1px,transparent_1px)] [background-size:18px_18px]"
            aria-hidden
          />
          <div className="relative p-8 md:p-12">
            <span className="inline-flex rounded-full bg-white/15 px-3 py-1 text-xs font-semibold ring-1 ring-white/25">
              {t('home.offerEyebrow')}
            </span>
            <h2 className="mt-4 text-3xl font-extrabold tracking-tight md:text-4xl">{t('home.offerTitle')}</h2>
            <p className="mt-3 max-w-md text-white/80">{t('home.offerBody')}</p>
            <Link to="/products?featured=1" className="btn mt-7 bg-white text-indigo-700 hover:bg-indigo-50">
              {t('home.offerCta')} <Arrow size={16} />
            </Link>
          </div>
          {offerImage ? (
            <div className="relative hidden md:block">
              <img onError={hideBroken} src={offerImage} alt="" className="absolute inset-0 size-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-l from-transparent to-indigo-600 rtl:bg-gradient-to-r" />
            </div>
          ) : null}
        </div>
      </section>
    </div>
  )
}
