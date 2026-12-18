import type { ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { ArrowLeft, Printer } from 'lucide-react'
import logo from '../../assets/asooke-palace-logo.png'
import { adminApi } from '../client'
import { day, naira } from '../format'
import { useResource } from '../hooks'
import { methodLabel, paymentStatusInfo, type Order, type PaymentRecord, type Settings } from '../types'
import { Button, LoadError, Loading } from '../ui'

/** /admin/orders/:id/invoice: a printable invoice (or receipt, once paid) to save as PDF or send to the customer. */
export function InvoicePage() {
  const { id = '' } = useParams()
  const order = useResource(`/orders/${id}`, () => adminApi<Order>(`/orders/${id}`))
  const payments = useResource(`/orders/${id}/payments`, () => adminApi<PaymentRecord[]>(`/orders/${id}/payments`))
  const settings = useResource('/settings', () => adminApi<Settings>('/settings'))

  const error = order.error ?? payments.error ?? settings.error
  if (error && !(order.data && payments.data && settings.data)) return <LoadError message={error} retry={() => (order.reload(), payments.reload(), settings.reload())} />
  if (!order.data || !payments.data || !settings.data) return <Loading />
  const o = order.data
  const s = settings.data
  const paid = payments.data.filter((p) => p.status === 'success').sort((a, b) => String(a.paidAt).localeCompare(String(b.paidAt)))
  const cancelled = o.status === 'cancelled'
  const fullyPaid = o.paymentStatus === 'paid' && !cancelled

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link to={`/admin/orders/${o.id}`} className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink">
          <ArrowLeft className="size-4" aria-hidden="true" /> Back to the order
        </Link>
        <Button onClick={() => window.print()}>
          <Printer className="size-4" aria-hidden="true" /> Print or save as PDF
        </Button>
      </div>

      <article className="mx-auto max-w-3xl rounded-lg border border-seam bg-paper p-8 text-[15px] text-ink sm:p-12 print:max-w-none print:rounded-none print:border-0 print:p-0">
        <header className="flex flex-wrap items-start justify-between gap-6 border-b-2 border-gold pb-8">
          <div>
            <img src={logo} alt="Asòòkè Palace" className="h-14 w-auto" />
            <div className="mt-4 space-y-0.5 text-sm text-muted">
              {s.showroomAddress && <p className="whitespace-pre-line">{s.showroomAddress}</p>}
              {s.email && <p>{s.email}</p>}
              {s.whatsappNumber && <p>WhatsApp +{s.whatsappNumber}</p>}
            </div>
          </div>
          <div className="text-right">
            <h1 className="font-display text-3xl font-normal tracking-[-0.02em]">{cancelled ? 'Cancelled order' : fullyPaid ? 'Receipt' : 'Invoice'}</h1>
            <dl className="mt-3 space-y-0.5 text-sm">
              <Pair label="Order">{o.reference}</Pair>
              <Pair label="Date">{day(o.createdAt)}</Pair>
              <Pair label="Payment">{cancelled ? 'Cancelled' : paymentStatusInfo[o.paymentStatus].label}</Pair>
            </dl>
          </div>
        </header>

        <section className="grid gap-6 py-8 sm:grid-cols-2">
          <div>
            <h2 className="text-xs font-semibold tracking-wide text-muted uppercase">Billed to</h2>
            <p className="mt-2 font-medium">{o.customer.name}</p>
            <p>{o.customer.phone}</p>
            {o.customer.email && <p>{o.customer.email}</p>}
          </div>
          <div>
            <h2 className="text-xs font-semibold tracking-wide text-muted uppercase">Deliver to</h2>
            <p className="mt-2 whitespace-pre-line">{o.delivery.address}</p>
            <p>
              {o.delivery.city}, {o.delivery.country}
            </p>
          </div>
        </section>

        <table className="w-full border-collapse">
          <thead>
            <tr className="border-b border-ink text-left text-sm">
              <th className="py-2 font-medium">Item</th>
              <th className="py-2 text-right font-medium">Qty</th>
              <th className="py-2 text-right font-medium">Price</th>
              <th className="py-2 text-right font-medium">Amount</th>
            </tr>
          </thead>
          <tbody>
            {o.items.map((i, n) => (
              <tr key={n} className="border-b border-seam align-top">
                <td className="py-3">
                  {i.name}
                  <span className="block text-sm text-muted">{i.colour}</span>
                </td>
                <td className="py-3 text-right tabular-nums">
                  {i.quantity}
                  {i.priceNote === 'per guest' ? ' guests' : i.priceNote === 'per pair' ? ' pairs' : ''}
                </td>
                <td className="py-3 text-right tabular-nums">{naira(i.unitPrice)}</td>
                <td className="py-3 text-right tabular-nums">{naira(i.unitPrice * i.quantity)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <dl className="mt-4 ml-auto w-full max-w-xs space-y-1.5">
          <Total label="Pieces">{naira(o.subtotal)}</Total>
          <Total label="Delivery">{o.deliveryFee === null ? 'To be confirmed' : naira(o.deliveryFee)}</Total>
          {o.discount > 0 && <Total label="Discount">−{naira(o.discount)}</Total>}
          {o.refundDiscount > 0 && <Total label="Price reduced">−{naira(o.refundDiscount)}</Total>}
          <Total label="Total" strong>
            {o.deliveryFee === null ? '–' : naira(o.total)}
          </Total>
          {paid.map((p) => (
            <Total key={p.id} label={`${p.kind === 'refund' ? 'Refund' : 'Paid'} ${p.paidAt ? day(p.paidAt) : ''} (${methodLabel(p)})`}>
              {p.kind === 'refund' ? '+' : '−'}
              {naira(p.amount)}
            </Total>
          ))}
          {cancelled ? (
            <Total label="Order cancelled: to refund" strong>
              {naira(o.toRefund)}
            </Total>
          ) : (
            <>
              <Total label={fullyPaid ? 'Balance' : 'Amount due'} strong>
                {o.deliveryFee === null ? 'Once delivery is confirmed' : naira(o.balance)}
              </Total>
              {o.toRefund > 0 && <Total label="Paid over the total: to refund">{naira(o.toRefund)}</Total>}
            </>
          )}
        </dl>
        {o.amountRefundPending > 0 && <p className="mt-2 ml-auto max-w-xs text-right text-sm text-muted">A refund of {naira(o.amountRefundPending)} is on its way and isn’t shown above yet.</p>}

        <footer className="mt-10 border-t border-seam pt-6 text-sm text-muted">
          {o.balance > 0 && o.deliveryFee !== null && !cancelled ? (
            <>
              <p>
                Pay online at <span className="font-medium break-all text-ink">{o.payLink}</span>
              </p>
              {s.bankName && s.accountNumber && (
                <p className="mt-2">
                  Or by bank transfer to {s.accountName}, {s.bankName}, account <span className="font-medium text-ink">{s.accountNumber}</span>, with reference {o.reference}.
                </p>
              )}
            </>
          ) : (
            <p>{cancelled ? (o.toRefund > 0 ? `This order was cancelled. ${naira(o.toRefund)} will be refunded.` : 'This order was cancelled.') : 'Thank you for your order.'}</p>
          )}
          <p className="mt-4">Hand-woven aṣọ-òkè by Asòòkè Palace. Prices in Nigerian naira.</p>
        </footer>
      </article>
      <p className="mt-4 text-center text-sm text-muted print:hidden">Tip: choose “Save as PDF” in the print window to send it to the customer.</p>
    </>
  )
}

function Pair({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex justify-end gap-3">
      <dt className="text-muted">{label}</dt>
      <dd className="font-medium">{children}</dd>
    </div>
  )
}

function Total({ label, strong, children }: { label: string; strong?: boolean; children: ReactNode }) {
  return (
    <div className={`flex justify-between gap-4 ${strong ? 'border-t border-ink pt-1.5 font-medium' : 'text-sm'}`}>
      <dt>{label}</dt>
      <dd className="tabular-nums">{children}</dd>
    </div>
  )
}
