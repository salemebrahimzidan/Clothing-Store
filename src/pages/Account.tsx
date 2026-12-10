import { Loader2, Package, UserRound } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useTranslation } from '../i18n'
import { useAuth } from '../lib/auth'
import { supabase } from '../lib/supabase'
import { formatCurrency } from '../utils/formatCurrency'
import { orderCode } from '../utils/orderCode'
import { hideBroken } from '../utils/image'

type OrderRow = {
  id: string
  status: 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled'
  total: number | string
  created_at: string
  city: string
  order_items: { id: string; product_name: string; quantity: number; size: string | null; color_name: string | null; image: string | null }[]
}

const statusTone: Record<OrderRow['status'], string> = {
  pending: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  confirmed: 'bg-sky-50 text-sky-700 ring-sky-600/20',
  shipped: 'bg-violet-50 text-violet-700 ring-violet-600/20',
  delivered: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  cancelled: 'bg-slate-100 text-slate-600 ring-slate-500/20',
}

export default function Account() {
  const { ready, user, details } = useAuth()
  const { t, locale } = useTranslation()
  const [orders, setOrders] = useState<OrderRow[] | null>(null)
  const userId = user?.id

  useEffect(() => {
    if (!userId) return
    let ignore = false
    // RLS returns only this customer's own orders.
    void supabase
      .from('orders')
      .select('id, status, total, created_at, city, order_items(id, product_name, quantity, size, color_name, image)')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        if (!ignore) setOrders((data ?? []) as OrderRow[])
      })
    return () => {
      ignore = true
    }
  }, [userId])

  if (!ready) {
    return (
      <div className="grid place-items-center py-32 text-muted">
        <Loader2 className="animate-spin" />
      </div>
    )
  }
  if (!user) return <Navigate to="/account/login" replace />

  const name = details.full_name || user.email?.split('@')[0] || ''
  const dateFormat = new Intl.DateTimeFormat(locale === 'ar' ? 'ar-EG' : 'en-GB', { dateStyle: 'medium' })

  return (
    <section className="container-x py-8 md:py-12">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <span className="grid size-14 place-items-center rounded-2xl bg-accent text-xl font-bold text-white uppercase">
            {name.slice(0, 1) || <UserRound />}
          </span>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">{t('account.welcome', { name })}</h1>
            <p className="text-sm text-muted" dir="ltr">{user.email}</p>
          </div>
        </div>
      </div>

      <div>
        {/* Orders */}
        <div className="card">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <h2 className="font-semibold">{t('account.orders')}</h2>
            {orders?.length ? <span className="count-pill">{orders.length}</span> : null}
          </div>
          {orders === null ? (
            <div className="grid place-items-center py-16 text-muted">
              <Loader2 className="animate-spin" />
            </div>
          ) : orders.length === 0 ? (
            <div className="flex flex-col items-center px-6 py-14 text-center">
              <span className="grid size-14 place-items-center rounded-2xl bg-sand text-muted">
                <Package size={26} />
              </span>
              <p className="mt-4 text-sm text-muted">{t('account.ordersEmpty')}</p>
              <Link to="/products" className="btn btn-primary btn-sm mt-5">
                {t('account.startShopping')}
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {orders.map((order) => {
                const count = order.order_items.reduce((sum, item) => sum + item.quantity, 0)
                return (
                  <li key={order.id} className="p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold">{t('account.orderNo', { id: orderCode(order.id) })}</p>
                        <p className="mt-0.5 text-sm text-muted">
                          {dateFormat.format(new Date(order.created_at))} · {t('account.items', { count })}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className={`rounded-md px-2 py-0.5 text-xs font-semibold ring-1 ring-inset ${statusTone[order.status]}`}>
                          {t(`account.status.${order.status}`)}
                        </span>
                        <span className="tabular font-bold">{formatCurrency(Number(order.total), locale)}</span>
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {order.order_items.map((item) => (
                        <div key={item.id} className="flex items-center gap-2 rounded-xl border border-line bg-canvas p-1.5 pe-3 text-xs">
                          {item.image ? (
                            <img onError={hideBroken} src={item.image} alt="" className="size-9 rounded-lg bg-sand object-cover" />
                          ) : null}
                          <div>
                            <p className="font-medium">
                              {item.product_name} <span className="text-muted">×{item.quantity}</span>
                            </p>
                            <p className="text-muted">{[item.color_name, item.size].filter(Boolean).join(' · ')}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>
    </section>
  )
}
