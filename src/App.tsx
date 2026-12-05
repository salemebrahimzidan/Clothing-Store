import { useEffect, type ReactNode } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { cart, useCart } from './cart'
import Footer from './components/Footer'
import Navbar from './components/Navbar'
import { useCatalog } from './data/catalog'
import { I18nProvider } from './i18n'
import Account from './pages/Account'
import Auth from './pages/Auth'
import Cart from './pages/Cart'
import Categories from './pages/Categories'
import Checkout from './pages/Checkout'
import Home from './pages/Home'
import ProductDetails from './pages/ProductDetails'
import Products from './pages/Products'

function ScrollToTop() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (!hash) window.scrollTo({ top: 0 })
  }, [pathname, hash])
  return null
}

function DropStaleCart() {
  const { products, ready } = useCatalog()
  const { items } = useCart()

  useEffect(() => {
    if (!ready) return
    const ids = new Set(products.flatMap((product) => [product.id, product.dbId].filter((id): id is string => Boolean(id))))
    for (const item of items) {
      const known = ids.has(item.product.id) || (item.product.dbId ? ids.has(item.product.dbId) : false)
      if (!known) cart.remove(item.key)
    }
  }, [ready, products, items])

  return null
}

function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col">
      <ScrollToTop />
      <DropStaleCart />
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  )
}

export default function App() {
  return (
    <I18nProvider>
      <BrowserRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/products" element={<Products />} />
            <Route path="/categories" element={<Categories />} />
            <Route path="/products/:id" element={<ProductDetails />} />
            <Route path="/cart" element={<Cart />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/account" element={<Account />} />
            <Route path="/account/login" element={<Auth key="login" mode="login" />} />
            <Route path="/account/register" element={<Auth key="register" mode="register" />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </I18nProvider>
  )
}
