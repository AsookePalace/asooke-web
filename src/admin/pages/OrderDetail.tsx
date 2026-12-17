import { useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { ArrowLeft, Mail, MessageCircle, Phone } from 'lucide-react'
import { adminApi } from '../client'
import { useAction, useResource } from '../hooks'
import { useMe } from '../session'
import { orderStatuses, orderStatusInfo, type Order, type OrderStatus } from '../types'
import { Badge, Button, LoadError, Loading, Panel } from '../ui'
import { button, inputClass } from '../styles'
import { day, naira, when } from '../format'

export function OrderDetailPage() {
  const { id = '' } = useParams()
  const { data: order, error, reload, setData } = useResource(`/orders/${id}`, () => adminApi<Order>(`/orders/${id}`))

  if (error && !order) return <LoadError message={error} retry={reload} />
  if (!order) return <Loading />
  return <OrderView key={order.id} order={order} onSaved={setData} />
}

function OrderView({ order, onSaved }: { order: Order; onSaved: (o: Order) => void }) {
  const { canWrite } = useMe()
  const { run, busy } = useAction()
  const [note, setNote] = useState(order.adminNote)
  const info = orderStatusInfo[order.status]

  const save = async (changes: { status?: OrderStatus; adminNote?: string }, success: string) => {
    const result = await run(() => adminApi<Order>(`/orders/${order.id}`, { method: 'PATCH', body: changes }), success)
    if (result.ok) onSaved(result.data)
  }

  const firstName = order.customer.name.split(' ')[0]
  const waText = `Hello ${firstName}, this is Asòòkè Palace about your order ${order.reference}.`
  let wa = order.customer.phone.replace(/\D/g, '')
  if (wa.startsWith('0')) wa = `234${wa.slice(1)}`
  const itemsCount = order.items.reduce((n, i) => n + i.quantity, 0)

  return (
    <>
      <Link to="/admin/orders" className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden="true" /> All orders
      </Link>
      <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-muted">Order {order.reference}</p>
          <h1 className="mt-1 font-display text-3xl font-normal tracking-[-0.02em]">{order.customer.name}</h1>
          <p className="mt-1.5 text-sm text-muted">Placed {when(order.createdAt)}</p>
        </div>
        <span className="self-start sm:self-auto">
          <Badge tone={info.tone}>{info.label}</Badge>
        </span>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-6">
          <Panel title={`Pieces (${itemsCount})`}>
            <ul className="-my-3 divide-y divide-seam">
              {order.items.map((i, n) => (
                <li key={n} className="flex items-center gap-4 py-3">
                  {i.image ? <img src={i.image} alt="" className="size-14 shrink-0 rounded object-cover" /> : <span className="size-14 shrink-0 rounded bg-shelf" aria-hidden="true" />}
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{i.name}</span>
                    <span className="block text-sm text-muted">
                      {i.colour} · {i.quantity} {i.priceNote === 'per guest' ? 'guests' : i.priceNote === 'per pair' ? 'pairs' : i.quantity === 1 ? 'piece' : 'pieces'} × {naira(i.unitPrice)}
                    </span>
                  </span>
                  <span className="tabular-nums">{naira(i.unitPrice * i.quantity)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex justify-between border-t border-seam pt-4 font-medium">
              <span>Subtotal (before delivery)</span>
              <span className="tabular-nums">{naira(order.subtotal)}</span>
            </div>
          </Panel>

          <Panel title="Customer and delivery">
            <dl className="grid gap-4 text-[15px] sm:grid-cols-2">
              <Detail label="Phone">{order.customer.phone}</Detail>
              <Detail label="Email">{order.customer.email || '—'}</Detail>
              <Detail label="Deliver to">
                {order.delivery.address}
                <br />
                {order.delivery.city}, {order.delivery.country}
              </Detail>
              {order.eventDate && <Detail label="Event date">{/^\d{4}-\d{2}-\d{2}$/.test(order.eventDate) ? day(`${order.eventDate}T12:00:00Z`) : order.eventDate}</Detail>}
              {order.notes && (
                <div className="sm:col-span-2">
                  <Detail label="Customer’s notes">
                    <span className="whitespace-pre-line">{order.notes}</span>
                  </Detail>
                </div>
              )}
            </dl>
            <div className="mt-5 flex flex-wrap gap-2 border-t border-seam pt-5">
              <a href={`https://wa.me/${wa}?text=${encodeURIComponent(waText)}`} target="_blank" rel="noreferrer" className={button.primary}>
                <MessageCircle className="size-4" aria-hidden="true" /> WhatsApp {firstName}
              </a>
              <a href={`tel:${order.customer.phone.replace(/[^\d+]/g, '')}`} className={button.secondary}>
                <Phone className="size-4" aria-hidden="true" /> Call
              </a>
              {order.customer.email && (
                <a href={`mailto:${order.customer.email}?subject=${encodeURIComponent(`Your order ${order.reference}`)}`} className={button.secondary}>
                  <Mail className="size-4" aria-hidden="true" /> Email
                </a>
              )}
            </div>
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="Status">
            <p className="mb-4 text-sm text-muted">{info.hint}</p>
            <div className="grid gap-1.5" role="radiogroup" aria-label="Order status">
              {orderStatuses.map((s) => (
                <button
                  key={s}
                  type="button"
                  role="radio"
                  aria-checked={order.status === s}
                  disabled={!canWrite || busy}
                  onClick={() => s !== order.status && save({ status: s }, `Marked as ${orderStatusInfo[s].label.toLowerCase()}.`)}
                  className={`flex cursor-pointer items-center justify-between rounded-md border px-3.5 py-2.5 text-left text-sm transition-colors disabled:cursor-not-allowed ${order.status === s ? 'border-ink bg-ink text-paper' : 'border-seam hover:border-ink disabled:hover:border-seam'}`}
                >
                  {orderStatusInfo[s].label}
                  {order.status === s && <span className="text-xs text-paper/70">Current</span>}
                </button>
              ))}
            </div>
          </Panel>

          <Panel title="Team notes">
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={4}
              disabled={!canWrite}
              placeholder="e.g. Delivery ₦6,000, paid by transfer on 3 March"
              className={`${inputClass} resize-y`}
            />
            <p className="mt-1.5 text-xs text-muted">Only the team sees these.</p>
            {canWrite && (
              <Button variant="secondary" className="mt-3" busy={busy} disabled={note === order.adminNote} onClick={() => save({ adminNote: note }, 'Note saved.')}>
                Save note
              </Button>
            )}
          </Panel>

          <Panel title="History">
            <ol className="space-y-2.5 text-sm">
              {[...order.history].reverse().map((h, n) => (
                <li key={n}>
                  <span className="font-medium">{orderStatusInfo[h.status]?.label ?? h.status}</span>
                  <span className="block text-muted">
                    {when(h.at)} · {h.by === 'customer' ? 'placed on the website' : h.by}
                  </span>
                </li>
              ))}
            </ol>
          </Panel>
        </div>
      </div>
    </>
  )
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-0.5">{children}</dd>
    </div>
  )
}
