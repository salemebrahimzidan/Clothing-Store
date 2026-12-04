import { ArrowLeft, ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { hideBroken } from '../utils/image'
import { useCatalog } from '../data/catalog'
import { useTranslation } from '../i18n'
import type { Product, ProductCategory } from '../types/product'

function entry(products: Product[], category: ProductCategory) {
  const items = products.filter((product) => product.category === category)
  return {
    id: category,
    labelKey: `categories.${category}`,
    to: `/products?category=${category}`,
    images: items.slice(0, 3).map((product) => product.image),
    count: items.length,
  }
}

export default function Categories() {
  const { t, dir } = useTranslation()
  const { products, featured } = useCatalog()
  const Arrow = dir === 'rtl' ? ArrowLeft : ArrowRight

  const categories = [
    entry(products, 'Women'),
    entry(products, 'Men'),
    {
      id: 'offers',
      labelKey: 'categories.Offers',
      to: '/products?featured=1',
      images: featured.slice(0, 3).map((product) => product.image),
      count: featured.length,
    },
  ]

  return (
    <div>
      <section className="border-b border-line bg-white">
        <div className="container-x py-10 md:py-12">
          <p className="text-sm font-semibold text-accent">{t('categoriesPage.eyebrow')}</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight md:text-4xl">{t('categoriesPage.title')}</h1>
          <p className="mt-2 max-w-xl text-muted">{t('categoriesPage.body')}</p>
        </div>
      </section>

      <section className="container-x grid gap-5 py-10 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((category, index) => (
          <Link
            key={category.id}
            to={category.to}
            className="card group overflow-hidden transition hover:-translate-y-1 hover:shadow-[var(--shadow-lift)]"
            style={{ animation: `rise-in 0.5s ${index * 60}ms both` }}
          >
            <div className="grid aspect-[4/3] grid-cols-3 grid-rows-2 gap-1 bg-sand p-1">
              {[0, 1, 2].map((slot) => (
                <div
                  key={slot}
                  className={`overflow-hidden rounded-xl bg-sand-deep ${slot === 0 ? 'col-span-2 row-span-2' : ''}`}
                >
                  {category.images[slot] ? (
                    <img onError={hideBroken}
                      src={category.images[slot]}
                      alt=""
                      loading="lazy"
                      className="size-full object-cover transition duration-700 group-hover:scale-105"
                    />
                  ) : null}
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between gap-3 p-5">
              <div>
                <h2 className="text-lg font-bold">{t(category.labelKey)}</h2>
                <p className="tabular text-sm text-muted">{t('categoriesPage.items', { count: category.count })}</p>
              </div>
              <span className="btn btn-ghost btn-sm group-hover:border-accent group-hover:text-accent">
                {t('categoriesPage.browse')} <Arrow size={15} />
              </span>
            </div>
          </Link>
        ))}
      </section>
    </div>
  )
}
