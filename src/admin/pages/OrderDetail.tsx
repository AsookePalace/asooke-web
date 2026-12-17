import { useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { ArrowLeft, FileText, Mail, MessageCircle, Phone } from 'lucide-react'
import { adminApi } from '../client'
import { useAction, useResource } from '../hooks'
import { useConfirm } from '../confirm'
import { useMe } from '../session'
import { orderStatuses, orderStatusInfo, paymentStatusInfo, showPaymentBadge, type Order, type OrderStatus } from '../types'
import { OrderMoney } from './OrderMoney'
import { Badge, Button, LoadError, Loading, Panel } from '../ui'
import { button, inputClass } from '../styles'
import { day, naira, when } from '../format'

export function OrderDetailPage() {
  const { id = '' } = useParams()
  const { data: order, error, reload, setData } = useResource(`/orders/${id}`, () => adminApi<Order>(`/orders/${id}`))

  if (error && !order) return <LoadError message={error} retry={reload} />
  if (!order) return <Loading />
  // Keyed by status too: when it changes elsewhere (a payment request or payment), the status list starts from it
  return <OrderView key={`${order.id}-${order.status}`} order={order} onSaved={setData} />
}

function OrderView({ order, onSaved }: { order: Order; onSaved: (o: Order) => void }) {
  const { canWrite } = useMe()
  const { run, busy } = useAction()
  const confirm = useConfirm()
  const [note, setNote] = useState(order.adminNote)
  // The status picked in the list; nothing changes until "Update status" is pressed and confirmed
  const [picked, setPicked] = useState<OrderStatus>(order.status)
  const info = orderStatusInfo[order.status]

  const updateStatus = async () => {
    const label = orderStatusInfo[picked].label
    const ok = await confirm({
      title: `Mark this order as ${label.toLowerCase()}?`,
      description: `Order ${order.reference} for ${order.customer.name} moves from “${info.label}” to “${label}”. It’s added to the order’s history.`,
      confirmLabel: `Mark as ${label.toLowerCase()}`,
    })
    if (ok) await save({ status: picked }, `Marked as ${label.toLowerCase()}.`)
  }
  const saveNote = async () => {
    if (await confirm({ title: 'Save this note?', description: 'Only the team sees team notes.', confirmLabel: 'Save note' })) await save({ adminNote: note }, 'Note saved.')
  }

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
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <Badge tone={info.tone}>{info.label}</Badge>
          {showPaymentBadge(order) && <Badge tone={paymentStatusInfo[order.paymentStatus].tone}>{paymentStatusInfo[order.paymentStatus].label}</Badge>}
          <Link to={`/admin/orders/${order.id}/invoice`} className={`${button.secondary} ml-1`}>
            <FileText className="size-4" aria-hidden="true" /> Invoice
          </Link>
        </div>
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
              <span>Pieces</span>
              <span className="tabular-nums">{naira(order.subtotal)}</span>
            </div>
          </Panel>

          <OrderMoney order={order} onSaved={onSaved} />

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
          <Panel title="Status" info={info.hint}>
            <div className="grid gap-1.5" role="group" aria-label="Change status">
              {orderStatuses.map((s) => (
                <button
                  key={s}
                  type="button"
                  aria-pressed={picked === s}
                  disabled={!canWrite || busy}
                  onClick={() => setPicked(s)}
                  className={`flex cursor-pointer items-center justify-between rounded-md border px-3.5 py-2.5 text-left text-sm transition-colors disabled:cursor-not-allowed ${picked === s ? 'border-cloth-wine bg-cloth-wine text-paper' : 'border-seam hover:border-ink disabled:hover:border-seam'}`}
                >
                  {orderStatusInfo[s].label}
                  {order.status === s && <span className={`text-xs ${picked === s ? 'text-paper/75' : 'text-muted'}`}>Current</span>}
                </button>
              ))}
            </div>
            {canWrite && (
              <Button className="mt-4 w-full" busy={busy} disabled={picked === order.status} onClick={() => void updateStatus()}>
                Update status
              </Button>
            )}
          </Panel>

          <Panel title="Team notes" info="Only the team sees these. Customers never do.">
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={4}
              disabled={!canWrite}
              placeholder="e.g. Delivery ₦6,000, paid by transfer on 3 March"
              className={`${inputClass} resize-y`}
            />
            {canWrite && (
              <Button variant="secondary" className="mt-3" busy={busy} disabled={note === order.adminNote} onClick={() => void saveNote()}>
                Save note
              </Button>
            )}
          </Panel>

          <Panel title="History">
            <ol className="space-y-2.5 text-sm">
              {[...order.history].reverse().map((h, n) => (
                <li key={n}>
                  <span className="font-medium">{h.note || `Marked as ${(orderStatusInfo[h.status]?.label ?? h.status).toLowerCase()}`}</span>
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
