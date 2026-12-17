import { Link } from 'react-router'
import { CheckCircle2, Circle, Inbox, Package, ShoppingBag, Truck, type LucideIcon } from 'lucide-react'
import { adminApi } from '../client'
import { useResource } from '../hooks'
import { useMe } from '../session'
import { orderStatusInfo, type OrderStatus } from '../types'
import { Badge, Empty, LoadError, Loading, PageTitle, Panel } from '../ui'
import { naira, when } from '../format'

type Dashboard = {
  counts: { newOrders: number; openOrders: number; ordersThisMonth: number; newMessages: number; liveProducts: number; hiddenProducts: number; noPhoto: number }
  recentOrders: { id: string; reference: string; status: OrderStatus; customer: string; subtotal: number; createdAt: string }[]
  checklist: { key: string; label: string; done: boolean; to: string | null }[]
}

export function OverviewPage() {
  const me = useMe()
  const { data, error, reload } = useResource('/dashboard', () => adminApi<Dashboard>('/dashboard'))
  const first = (me.name || '').split(' ')[0]

  if (error && !data) return <LoadError message={error} retry={reload} />
  if (!data) return <Loading />
  const { counts } = data
  const todo = data.checklist.filter((c) => !c.done)

  return (
    <>
      <PageTitle title={first ? `Hello, ${first}` : 'Overview'} description="What needs your attention today." />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat to="/admin/orders?status=new" label="New orders" value={counts.newOrders} note="Waiting to be confirmed" icon={ShoppingBag} tone="gold" />
        <Stat to="/admin/orders" label="Orders in progress" value={counts.openOrders} note={`${counts.ordersThisMonth} in the last 30 days`} icon={Truck} tone="navy" />
        <Stat to="/admin/messages" label="New messages" value={counts.newMessages} note="From the contact page" icon={Inbox} tone="coral" />
        <Stat to="/admin/products" label="Products on the website" value={counts.liveProducts} note={counts.hiddenProducts ? `${counts.hiddenProducts} hidden` : 'None hidden'} icon={Package} tone="emerald" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_20rem]">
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
                    <span className="hidden tabular-nums sm:block">{naira(o.subtotal)}</span>
                    <Badge tone={orderStatusInfo[o.status].tone}>{orderStatusInfo[o.status].label}</Badge>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title={todo.length ? 'Before launch' : 'All set'}>
          <ul className="space-y-3 text-sm">
            {data.checklist.map((c) => (
              <li key={c.key} className="flex items-start gap-2.5">
                {c.done ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-ok" aria-label="Done" /> : <Circle className="mt-0.5 size-4 shrink-0 text-muted" aria-label="To do" />}
                {c.to && !c.done ? (
                  <Link to={c.to} className="underline underline-offset-4">
                    {c.label}
                  </Link>
                ) : (
                  <span className={c.done ? 'text-muted' : ''}>
                    {c.label}
                    {!c.done && !c.to && <span className="block text-xs text-muted">Your developer sets this up.</span>}
                  </span>
                )}
              </li>
            ))}
          </ul>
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

function Stat({ to, label, value, note, icon: Icon, tone }: { to: string; label: string; value: number; note: string; icon: LucideIcon; tone: keyof typeof statTones }) {
  const t = statTones[tone]
  return (
    <Link to={to} className={`group rounded-xl p-4 ring-1 sm:p-5 ring-ink/5 transition-shadow hover:shadow-md ${t.card}`}>
      <span className="flex items-start justify-between gap-3">
        <span className="text-sm/snug font-medium">{label}</span>
        <span className={`grid size-8 shrink-0 place-items-center rounded-lg text-paper sm:size-9 ${t.chip}`}>
          <Icon className="size-[18px]" aria-hidden="true" />
        </span>
      </span>
      <span className={`mt-2 block font-display text-3xl sm:text-4xl font-medium tracking-[-0.02em] tabular-nums ${t.text}`}>{value}</span>
      <span className="mt-1 block text-sm text-muted">{note}</span>
    </Link>
  )
}
