// The money side of an order in the admin: delivery cost, totals, the payment link, payments and refunds.
import { lazy, Suspense, useState, type FormEvent, type ReactNode } from 'react'
import { AlertTriangle, Check, Copy, MessageCircle, Plus, RefreshCw, RotateCcw, Send } from 'lucide-react'
import { toast } from 'sonner'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/Select'
import { newRequestKey } from '../../lib/requestKey'
import { adminApi } from '../client'
import { useConfirm } from '../confirm'
import { day, naira, waLink } from '../format'
import { useAction, useResource } from '../hooks'
import { useMe } from '../session'
import { button, inputClass } from '../styles'
import { methodLabel, type Order, type PaymentRecord } from '../types'
import { Badge, Button, Field, InfoTip, Modal, NairaInput, Panel } from '../ui'

const DatePicker = lazy(() => import('../../components/DatePicker').then((m) => ({ default: m.DatePicker })))

export function OrderMoney({ order, onSaved }: { order: Order; onSaved: (o: Order) => void }) {
  const { canWrite } = useMe()
  const confirm = useConfirm()
  const { run, busy } = useAction()
  const payments = useResource(`/orders/${order.id}/payments#${order.amountPaid}-${order.amountRefunded}`, () => adminApi<PaymentRecord[]>(`/orders/${order.id}/payments`))
  const [fee, setFee] = useState<number | null>(order.deliveryFee)
  const [discount, setDiscount] = useState<number | null>(order.discount || null)
  const [recording, setRecording] = useState<'payment' | 'refund' | null>(null)
  const [refunding, setRefunding] = useState<PaymentRecord | null>(null)
  const [justSent, setJustSent] = useState<{ emailed: boolean } | null>(null)

  const cancelled = order.status === 'cancelled'
  const feeChanged = fee !== order.deliveryFee || (discount ?? 0) !== order.discount
  const newTotal = Math.max(0, order.subtotal + (fee ?? 0) - (discount ?? 0))

  const saveFee = async () => {
    if (fee === null) return
    const ok = await confirm({
      title: `Save the total as ${naira(newTotal)}?`,
      description: `Pieces ${naira(order.subtotal)} + delivery ${naira(fee)}${discount ? ` − discount ${naira(discount)}` : ''}.${order.paymentRequestedAt ? ' If you already sent a payment link, it shows the new total straight away.' : ''}`,
      confirmLabel: 'Save',
    })
    if (!ok) return
    const result = await run(() => adminApi<Order>(`/orders/${order.id}`, { method: 'PATCH', body: { deliveryFee: fee, discount: discount ?? 0 } }), 'Saved.')
    if (result.ok) onSaved(result.data)
  }

  const checkPaystack = async () => {
    const result = await run(() => adminApi<Order>(`/orders/${order.id}/payments/check`, { method: 'POST' }), 'Checked with Paystack.')
    if (result.ok) {
      onSaved(result.data)
      payments.reload()
    }
  }

  const requestPayment = async () => {
    const ok = await confirm({
      title: `Ask ${order.customer.name.split(' ')[0]} to pay ${naira(order.balance)}?`,
      description: order.customer.email
        ? `We’ll email ${order.customer.email} a secure link to pay online. You can also send it on WhatsApp.${order.status === 'new' ? ' The order is marked confirmed.' : ''}`
        : `They didn’t give an email address, so send the link on WhatsApp after this.${order.status === 'new' ? ' The order is marked confirmed.' : ''}`,
      confirmLabel: order.customer.email ? 'Email the payment link' : 'Get the payment link',
    })
    if (!ok) return
    const result = await run(() => adminApi<{ order: Order; link: string; emailed: boolean }>(`/orders/${order.id}/payment-request`, { method: 'POST' }), 'Payment link ready.')
    if (result.ok) {
      onSaved(result.data.order)
      setJustSent({ emailed: result.data.emailed })
    }
  }

  const records = payments.data ?? []
  // Money that moved, plus refunds on their way or that failed (so nobody thinks they went through)
  const shown = records.filter((p) => p.status === 'success' || p.kind === 'refund')
  const attempts = records.filter((p) => p.kind === 'payment' && p.status !== 'success')
  const openAttempts = attempts.filter((p) => p.status === 'pending')

  return (
    <Panel title="Payment" info="Add the delivery cost, send the customer a payment link, and record payments made another way. Every change is added to the order’s history.">
      {/* Delivery cost and discount */}
      <div className="flex flex-wrap items-end gap-3">
        <div className="w-40">
          <Field label="Delivery cost" hint="What you agreed with the customer. Enter 0 for free delivery or collection.">
            <NairaInput value={fee} onChange={setFee} placeholder="e.g. 6,000" />
          </Field>
        </div>
        <div className="w-40">
          <Field label="Discount" hint="Optional: taken off the total, e.g. a price you agreed.">
            <NairaInput value={discount} onChange={setDiscount} placeholder="0" />
          </Field>
        </div>
        {canWrite && feeChanged && fee !== null && (
          <Button onClick={() => void saveFee()} busy={busy}>
            Save
          </Button>
        )}
      </div>

      {/* Totals */}
      <dl className="mt-5 space-y-2 border-t border-seam pt-4 text-[15px]">
        <Row label="Pieces">{naira(order.subtotal)}</Row>
        <Row label="Delivery">{order.deliveryFee === null ? <span className="text-muted">Not set yet</span> : naira(order.deliveryFee)}</Row>
        {order.discount > 0 && <Row label="Discount">−{naira(order.discount)}</Row>}
        <Row label="Total" strong>
          {order.deliveryFee === null ? '–' : naira(order.total)}
        </Row>
        <Row label="Paid">{naira(order.amountPaid + order.amountRefunded)}</Row>
        {order.amountRefunded > 0 && <Row label="Refunded">−{naira(order.amountRefunded)}</Row>}
        <Row label="Left to pay" strong>
          <span className={order.balance > 0 && order.deliveryFee !== null ? 'text-cloth-wine' : 'text-ok'}>{order.deliveryFee === null ? '–' : naira(order.balance)}</span>
        </Row>
      </dl>

      {order.toRefund > 0 && (
        <p role="alert" className="mt-5 flex gap-2.5 rounded-md bg-danger-soft px-4 py-3 text-sm text-danger">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>
            {order.status === 'cancelled'
              ? `This order is cancelled, so ${naira(order.toRefund)} paid should go back to the customer.`
              : `The customer has paid ${naira(order.toRefund)} more than the total.`}{' '}
            Refund it below: use Refund beside an online payment, or pay it back yourself and record the refund.
          </span>
        </p>
      )}

      {/* Payment link */}
      {!cancelled && order.deliveryFee !== null && order.balance > 0 && (
        <div className="mt-5 border-t border-seam pt-5">
          {order.paymentRequestedAt ? (
            <PayLink order={order} justSent={justSent} />
          ) : (
            <p className="mb-3 text-sm text-muted">Delivery is set. Send the customer their payment link when you’re ready.</p>
          )}
          {canWrite && (
            <Button className="mt-3" variant={order.paymentRequestedAt ? 'secondary' : 'primary'} busy={busy} onClick={() => void requestPayment()}>
              <Send className="size-4" aria-hidden="true" /> {order.paymentRequestedAt ? 'Send the link again' : `Request payment of ${naira(order.balance)}`}
            </Button>
          )}
        </div>
      )}
      {!cancelled && order.deliveryFee === null && <p className="mt-5 border-t border-seam pt-4 text-sm text-muted">Add the delivery cost to send the customer a payment link.</p>}

      {/* Records */}
      <div className="mt-5 border-t border-seam pt-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-medium">Payments and refunds</h3>
          {canWrite && (
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" onClick={() => setRecording('payment')}>
                <Plus className="size-4" aria-hidden="true" /> Record a payment
              </Button>
              {order.amountPaid > 0 && (
                <Button variant="secondary" onClick={() => setRecording('refund')}>
                  <RotateCcw className="size-4" aria-hidden="true" /> Record a refund
                </Button>
              )}
            </div>
          )}
        </div>
        {shown.length === 0 ? (
          <p className="mt-3 text-sm text-muted">Nothing paid yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-seam">
            {shown.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2 font-medium">
                    {p.kind === 'refund' ? 'Refund' : 'Payment'} · {methodLabel(p)}
                    {p.practice && <Badge tone="amber">Practice</Badge>}
                    {p.status === 'pending' && <Badge tone="blue">Processing</Badge>}
                    {p.status === 'failed' && <Badge tone="red">Failed: not refunded</Badge>}
                  </span>
                  <span className="block text-sm text-muted">
                    {p.paidAt ? day(p.paidAt) : ''} · {p.reference} · {p.recordedBy}
                    {p.note ? ` · ${p.note}` : ''}
                  </span>
                </span>
                <span className={`tabular-nums ${p.status === 'failed' ? 'text-muted line-through' : p.kind === 'refund' ? 'text-danger' : ''}`}>
                  {p.kind === 'refund' ? '−' : ''}
                  {naira(p.amount)}
                </span>
                {canWrite && p.kind === 'payment' && p.method === 'paystack' && p.status === 'success' && (
                  <Button variant="ghost" className="px-2.5 py-1.5" onClick={() => setRefunding(p)}>
                    Refund
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
        {attempts.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-md bg-shelf px-3 py-2">
            <p className="flex items-center gap-1.5 text-sm text-muted">
              {attempts.length} online payment {attempts.length === 1 ? 'attempt' : 'attempts'} not completed
              <InfoTip label="Unfinished payments">
                The customer opened Paystack but hasn’t finished, a bank transfer hasn’t cleared yet, or a payment failed. Nothing is counted until Paystack confirms it. These are checked with Paystack every few minutes; if the customer says they’ve paid, press Check with Paystack.
              </InfoTip>
            </p>
            {canWrite && openAttempts.length > 0 && (
              <Button variant="ghost" className="px-2.5 py-1.5" busy={busy} onClick={() => void checkPaystack()}>
                <RefreshCw className="size-4" aria-hidden="true" /> Check with Paystack
              </Button>
            )}
          </div>
        )}
      </div>

      <RecordDialog order={order} kind={recording} onClose={() => setRecording(null)} onSaved={onSaved} />
      <RefundDialog order={order} payment={refunding} payments={records} onClose={() => setRefunding(null)} onSaved={onSaved} onTried={payments.reload} />
    </Panel>
  )
}

function Row({ label, strong, children }: { label: string; strong?: boolean; children: ReactNode }) {
  return (
    <div className={`flex justify-between gap-4 ${strong ? 'font-medium' : ''}`}>
      <dt className={strong ? '' : 'text-muted'}>{label}</dt>
      <dd className="tabular-nums">{children}</dd>
    </div>
  )
}

/** The customer's payment link, to copy or send on WhatsApp. */
function PayLink({ order, justSent }: { order: Order; justSent: { emailed: boolean } | null }) {
  const [copied, setCopied] = useState(false)
  const first = order.customer.name.split(' ')[0]
  const message = `Hello ${first}, this is Asòòkè Palace. Your order ${order.reference} comes to ${naira(order.balance)} with delivery. You can pay securely here: ${order.payLink}`
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(order.payLink)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error('Couldn’t copy. Select the link and copy it instead.')
    }
  }
  return (
    <div className="rounded-md bg-shelf p-4">
      <p className="text-sm">
        {justSent ? (justSent.emailed ? `Emailed to ${order.customer.email}. ` : 'Ready to send. ') : `Payment link sent ${day(order.paymentRequestedAt!)}. `}
        Send it on WhatsApp too if you like.
      </p>
      <p className="mt-2 truncate rounded border border-seam bg-paper px-3 py-2 font-mono text-xs" title={order.payLink}>
        {order.payLink}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <a href={waLink(order.customer.phone, message)} target="_blank" rel="noreferrer" className={button.secondary}>
          <MessageCircle className="size-4" aria-hidden="true" /> Send on WhatsApp
        </a>
        <Button variant="secondary" onClick={() => void copy()}>
          {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />} {copied ? 'Copied' : 'Copy link'}
        </Button>
      </div>
    </div>
  )
}

const today = () => new Date().toISOString().slice(0, 10)

/** Record money received (or paid back) by transfer, cash or another way. */
function RecordDialog({ order, kind, onClose, onSaved }: { order: Order; kind: 'payment' | 'refund' | null; onClose: () => void; onSaved: (o: Order) => void }) {
  const confirm = useConfirm()
  const { run, busy } = useAction()
  const [amount, setAmount] = useState<number | null>(null)
  const [method, setMethod] = useState<'transfer' | 'cash' | 'other'>('transfer')
  const [date, setDate] = useState(today())
  const [note, setNote] = useState('')
  const [error, setError] = useState<string>()
  // One key per recording: pressing the button again or a retry records it once; a new one after it's saved
  const [requestKey, setRequestKey] = useState(newRequestKey)
  const isRefund = kind === 'refund'

  const reset = () => {
    setRequestKey(newRequestKey())
    setAmount(null)
    setMethod('transfer')
    setDate(today())
    setNote('')
    setError(undefined)
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!amount) return setError('Enter the amount.')
    if (isRefund && amount > order.amountPaid) return setError(`You can refund at most ${naira(order.amountPaid)}.`)
    const how = { transfer: 'by bank transfer', cash: 'in cash', other: 'another way' }[method]
    const ok = await confirm({
      title: isRefund ? `Record a refund of ${naira(amount)}?` : `Record ${naira(amount)} received?`,
      description: isRefund
        ? `This records that ${naira(amount)} was paid back ${how}. It doesn’t send any money: do that from your bank first. The customer won’t be asked to pay it again.`
        : `This records ${naira(amount)} received ${how} on ${day(`${date}T12:00:00Z`)}.${order.customer.email ? ' The customer is emailed a receipt.' : ''}`,
      confirmLabel: isRefund ? 'Record refund' : 'Record payment',
    })
    if (!ok) return
    const result = await run(
      () => adminApi<Order>(`/orders/${order.id}/payments`, { method: 'POST', body: { kind, method, amount, note: note.trim(), paidAt: `${date}T12:00:00Z`, idempotencyKey: requestKey } }),
      isRefund ? 'Refund recorded.' : 'Payment recorded.',
    )
    if (result.ok) {
      onSaved(result.data)
      reset()
      onClose()
    }
  }

  return (
    <Modal
      open={kind !== null}
      onOpenChange={(open) => {
        if (!open) {
          reset()
          onClose()
        }
      }}
      title={isRefund ? 'Record a refund' : 'Record a payment'}
      description={isRefund ? 'For money you paid back yourself, e.g. by bank transfer. To refund an online payment, use Refund beside it.' : 'For money received by bank transfer, cash or another way. Online payments are recorded by themselves.'}
    >
      <form onSubmit={submit} className="grid gap-4">
        <Field label="Amount" error={error}>
          <NairaInput value={amount} onChange={(v) => (setAmount(v), setError(undefined))} placeholder={isRefund ? undefined : order.balance > 0 ? order.balance.toLocaleString('en-NG') : undefined} autoFocus />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="How">
            <Select value={method} onValueChange={(v) => setMethod(v as typeof method)}>
              <SelectTrigger aria-label="How" className={`${inputClass} justify-between font-normal`}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="transfer">Bank transfer</SelectItem>
                <SelectItem value="cash">Cash</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field label="Date">
            <Suspense fallback={<div className={inputClass}>{date}</div>}>
              <DatePicker value={date} onChange={(v) => setDate(v || today())} placeholder="Choose a date" className={`${inputClass} text-left`} />
            </Suspense>
          </Field>
        </div>
        <Field label="Note (optional)">
          <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder={isRefund ? 'e.g. Cheaper courier' : 'e.g. Deposit, GTBank transfer'} className={inputClass} />
        </Field>
        <div className="mt-2 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => (reset(), onClose())}>
            Cancel
          </Button>
          <Button type="submit" busy={busy}>
            {isRefund ? 'Record refund' : 'Record payment'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}

/** Send money back through Paystack for an online payment. */
function RefundDialog({
  order,
  payment,
  payments,
  onClose,
  onSaved,
  onTried,
}: {
  order: Order
  payment: PaymentRecord | null
  payments: PaymentRecord[]
  onClose: () => void
  onSaved: (o: Order) => void
  /** Refresh the list either way: a refund Paystack refused shows as failed */
  onTried: () => void
}) {
  const confirm = useConfirm()
  const { run, busy } = useAction()
  const [amount, setAmount] = useState<number | null>(null)
  const [note, setNote] = useState('')
  const [error, setError] = useState<string>()
  const [requestKey, setRequestKey] = useState(newRequestKey)
  const already = payment ? payments.filter((p) => p.refundOf === payment.id && p.status !== 'failed').reduce((s, p) => s + p.amount, 0) : 0
  const left = payment ? payment.amount - already : 0

  const close = () => {
    setRequestKey(newRequestKey())
    setAmount(null)
    setNote('')
    setError(undefined)
    onClose()
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!payment) return
    const value = amount ?? left
    if (!value) return setError('Enter the amount.')
    if (value > left) return setError(`You can refund at most ${naira(left)} of this payment.`)
    const ok = await confirm({
      title: `Refund ${naira(value)} to ${order.customer.name.split(' ')[0]}?`,
      description: `Paystack sends ${naira(value)} back to the card or account they paid with. It usually arrives within 5 to 10 working days, and the customer won’t be asked to pay it again. This can’t be undone.`,
      confirmLabel: `Refund ${naira(value)}`,
      danger: true,
    })
    if (!ok) return
    const result = await run(() => adminApi<Order>(`/orders/${order.id}/refunds`, { method: 'POST', body: { paymentId: payment.id, amount: value, note: note.trim(), idempotencyKey: requestKey } }), 'Refund sent through Paystack.')
    onTried()
    if (result.ok) {
      onSaved(result.data)
      close()
    }
  }

  return (
    <Modal open={payment !== null} onOpenChange={(open) => !open && close()} title="Refund an online payment" description={payment ? `${naira(payment.amount)} paid online on ${payment.paidAt ? day(payment.paidAt) : ''}${already ? `, ${naira(already)} already refunded` : ''}.` : undefined}>
      <form onSubmit={submit} className="grid gap-4">
        <Field label="Amount to refund" error={error} hint="Leave as is to refund all of it, or enter part of it.">
          <NairaInput value={amount ?? left} onChange={(v) => (setAmount(v), setError(undefined))} autoFocus />
        </Field>
        <Field label="Reason (optional)">
          <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder="e.g. Order cancelled" className={inputClass} />
        </Field>
        <div className="mt-2 flex justify-end gap-2">
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button type="submit" variant="danger" busy={busy}>
            Refund
          </Button>
        </div>
      </form>
    </Modal>
  )
}
