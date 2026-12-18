import { Link } from 'react-router'
import { Clock, ShoppingBag, TrendingUp, Wallet, type LucideIcon } from 'lucide-react'
import { adminApi } from '../client'
import { useResource } from '../hooks'
import { useMe } from '../session'
import { orderStatusInfo, paymentStatusInfo, refundBadge, showPaymentBadge, type OrderStatus, type PaymentStatus } from '../types'
import { Badge, Empty, LoadError, Loading, PageTitle, Panel } from '../ui'
import { naira, when } from '../format'

type Dashboard = {
  counts: { newOrders: number; openOrders: number; ordersThisMonth: number; newMessages: number; liveProducts: number; hiddenProducts: number; noPhoto: number; awaitingPayment: number; needDeliveryCost: number }
  money: { received: number; refunded: number; net: number; owed: number }
  recentOrders: { id: string; reference: string; status: OrderStatus; customer: string; subtotal: number; total: number; paymentStatus: PaymentStatus; toRefund: number; createdAt: string }[]
}

export function OverviewPage() {
  const me = useMe()
  const { data, error, reload } = useResource('/dashboard', () => adminApi<Dashboard>('/dashboard'))
  const first = (me.name || '').split(' ')[0]

  if (error && !data) return <LoadError message={error} retry={reload} />
  if (!data) return <Loading />
  const { counts } = data

  return (
    <>
      <PageTitle title={first ? `Hello, ${first}` : 'Overview'} description="What needs your attention today." />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat to="/admin/orders?status=new" label="New orders" value={counts.newOrders} note={counts.needDeliveryCost ? `${counts.needDeliveryCost} need a delivery cost` : 'Waiting to be confirmed'} icon={ShoppingBag} tone="gold" />
        <Stat to="/admin/orders" label="Waiting for payment" value={counts.awaitingPayment} note="Delivery agreed, not fully paid" icon={Clock} tone="navy" />
        <Stat to="/admin/payments" label="Money in, last 30 days" value={naira(data.money.net)} note={data.money.refunded ? `After ${naira(data.money.refunded)} refunded` : `${counts.ordersThisMonth} ${counts.ordersThisMonth === 1 ? 'order' : 'orders'} in 30 days`} icon={TrendingUp} tone="emerald" />
        <Stat to="/admin/orders" label="Still owed" value={naira(data.money.owed)} note="On orders with delivery agreed" icon={Wallet} tone="coral" />
      </div>

      <div className="mt-6">
        <Panel title="Latest orders" actions={<Link to="/admin/orders" className="text-sm underline underline-offset-4">All orders</Link>}>
          {data.recentOrders.length === 0 ? (
            <Empty title="No orders yet">Orders placed on the website appear here, and you’ll get an email for each one.</Empty>
          ) : (
            <ul className="-my-3 divide-y divide-seam">
              {data.recentOrders.map((o) => (
                <li key={o.id}>
                  <Link to={`/admin/orders/${o.id}`} className="flex items-center gap-4 py-3 hover:bg-shelf/60">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{o.customer}</span>
                      <span className="block text-sm text-muted">
                        {o.reference} · {when(o.createdAt)}
                      </span>
                    </span>
                    <span className="hidden tabular-nums sm:block">{naira(o.total)}</span>
                    <span className="flex flex-wrap justify-end gap-1.5">
                      <Badge tone={orderStatusInfo[o.status].tone}>{orderStatusInfo[o.status].label}</Badge>
                      {showPaymentBadge(o) && <Badge tone={paymentStatusInfo[o.paymentStatus].tone}>{paymentStatusInfo[o.paymentStatus].label}</Badge>}
                      {refundBadge(o) && <Badge tone="red">{refundBadge(o)}</Badge>}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>

      </div>
    </>
  )
}

/** Each card in its own cloth colour: a tinted card, a solid icon chip and the number in the same colour. */
const statTones = {
  gold: { card: 'bg-gold-soft', chip: 'bg-gold', text: 'text-gold' },
  navy: { card: 'bg-navy-soft', chip: 'bg-cloth-navy', text: 'text-cloth-navy' },
  coral: { card: 'bg-coral-soft', chip: 'bg-cloth-wine', text: 'text-cloth-wine' },
  emerald: { card: 'bg-emerald-soft', chip: 'bg-cloth-emerald', text: 'text-cloth-emerald' },
}

function Stat({ to, label, value, note, icon: Icon, tone }: { to: string; label: string; value: number | string; note: string; icon: LucideIcon; tone: keyof typeof statTones }) {
  const t = statTones[tone]
  return (
    <Link to={to} className={`group rounded-xl p-4 ring-1 sm:p-5 ring-ink/5 transition-shadow hover:shadow-md ${t.card}`}>
      <span className="flex items-start justify-between gap-3">
        <span className="text-sm/snug font-medium">{label}</span>
        <span className={`grid size-8 shrink-0 place-items-center rounded-lg text-paper sm:size-9 ${t.chip}`}>
          <Icon className="size-[18px]" aria-hidden="true" />
        </span>
      </span>
      <span className={`mt-2 block font-display font-medium tracking-[-0.02em] tabular-nums ${typeof value === 'string' ? 'text-xl sm:text-3xl' : 'text-3xl sm:text-4xl'} ${t.text}`}>{value}</span>
      <span className="mt-1 block text-sm text-muted">{note}</span>
    </Link>
  )
}
