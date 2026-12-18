// The money side of an order in the admin: delivery cost, discount, totals, the payment link, payments and refunds.
//
// Double-recording guards: each dialog keeps one request key for as long as it's being used for the same money
// (closing and reopening doesn't change it); a new key is made only after the server has recorded it. If the server
// says the key was used for a different amount (KEY_MISMATCH), the dialog takes a fresh key and asks to try again.
// After any error the order and its records are loaded again, so the screen never shows stale figures.
import { lazy, Suspense, useState, type FormEvent, type ReactNode } from 'react'
import { AlertTriangle, Check, Copy, MessageCircle, Plus, RefreshCw, RotateCcw, Send } from 'lucide-react'
import { toast } from 'sonner'
import { Checkbox } from '../../components/Checkbox'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/Select'
import { newRequestKey } from '../../lib/requestKey'
import { adminApi } from '../client'
import { useConfirm } from '../confirm'
import { day, lagosToday, naira, waLink } from '../format'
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
  const payments = useResource(`/orders/${order.id}/payments#${order.amountPaid}-${order.amountRefunded}-${order.amountRefundPending}`, () => adminApi<PaymentRecord[]>(`/orders/${order.id}/payments`))
  const [fee, setFee] = useState<number | null>(order.deliveryFee)
  const [discount, setDiscount] = useState<number | null>(order.discount || null)
  // When the saved figures change some other way (a refund that lowered the total, another admin), the fields follow,
  // so pressing Save can never put back an old figure
  const [shownFigures, setShownFigures] = useState(`${order.deliveryFee}|${order.discount}`)
  if (shownFigures !== `${order.deliveryFee}|${order.discount}`) {
    setShownFigures(`${order.deliveryFee}|${order.discount}`)
    setFee(order.deliveryFee)
    setDiscount(order.discount || null)
  }
  const [recording, setRecording] = useState<'payment' | 'refund' | null>(null)
  const [refunding, setRefunding] = useState<PaymentRecord | null>(null)
  const [justSent, setJustSent] = useState<{ emailed: boolean } | null>(null)

  /** Loads the order and its records again (after an error, so the figures are never stale). */
  const refresh = async () => {
    try {
      onSaved(await adminApi<Order>(`/orders/${order.id}`))
    } catch {
      // the toast already explained the problem
    }
    payments.reload()
  }

  const cancelled = order.status === 'cancelled'
  const feeChanged = fee !== order.deliveryFee || (discount ?? 0) !== order.discount
  const newTotal = Math.max(0, order.subtotal + (fee ?? 0) - (discount ?? 0) - order.refundDiscount)

  const saveFee = async () => {
    if (fee === null) return
    const ok = await confirm({
      title: `Save the total as ${naira(newTotal)}?`,
      description: `Pieces ${naira(order.subtotal)} + delivery ${naira(fee)}${discount ? ` − discount ${naira(discount)}` : ''}${order.refundDiscount ? ` − ${naira(order.refundDiscount)} taken off with refunds` : ''}.${order.paymentRequestedAt ? ' If you already sent a payment link, it shows the new total straight away.' : ''}`,
      confirmLabel: 'Save',
    })
    if (!ok) return
    // Only what changed, with the figures this page was showing: if they've changed since, the server refuses
    const body: Record<string, unknown> = { expected: { deliveryFee: order.deliveryFee, discount: order.discount } }
    if (fee !== order.deliveryFee) body.deliveryFee = fee
    if ((discount ?? 0) !== order.discount) body.discount = discount ?? 0
    const result = await run(() => adminApi<Order>(`/orders/${order.id}`, { method: 'PATCH', body }), 'Saved.')
    if (result.ok) onSaved(result.data)
    else void refresh()
  }

  const requestPayment = async () => {
    const first = order.customer.name.split(' ')[0]
    const ok = await confirm({
      title: `Ask ${first} to pay ${naira(order.balance)}?`,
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
    } else void refresh()
  }

  const checkPaystack = async () => {
    const result = await run(() => adminApi<Order>(`/orders/${order.id}/payments/check`, { method: 'POST' }), 'Checked with Paystack.')
    if (result.ok) onSaved(result.data)
    payments.reload()
  }

  const resolve = async (refund: PaymentRecord, outcome: 'sent' | 'not-sent') => {
    const ok = await confirm(
      outcome === 'sent'
        ? { title: `Mark the ${naira(refund.amount)} refund as sent?`, description: 'Only if the Paystack dashboard shows this refund as processed. It then counts as refunded.', confirmLabel: 'It was sent' }
        : { title: `Mark the ${naira(refund.amount)} refund as not sent?`, description: 'Only if the Paystack dashboard has no such refund. Nothing went back, so the money can be refunded again.', confirmLabel: 'It wasn’t sent', danger: true },
    )
    if (!ok) return
    const result = await run(() => adminApi<Order>(`/orders/${order.id}/refunds/${refund.id}/resolve`, { method: 'POST', body: { outcome } }), 'Saved.')
    if (result.ok) onSaved(result.data)
    payments.reload()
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
        {order.refundDiscount > 0 && <Row label="Taken off with refunds">−{naira(order.refundDiscount)}</Row>}
        <Row label="Total" strong>
          {order.deliveryFee === null ? '–' : naira(order.total)}
        </Row>
        <Row label="Paid">{naira(order.amountPaid + order.amountRefunded)}</Row>
        {order.amountRefunded > 0 && <Row label="Refunded">−{naira(order.amountRefunded)}</Row>}
        {order.amountRefundPending > 0 && <Row label="Refund processing">{naira(order.amountRefundPending)}</Row>}
        <Row label={cancelled ? 'Left to pay (cancelled)' : 'Left to pay'} strong>
          <span className={order.balance > 0 ? 'text-cloth-wine' : 'text-ok'}>{order.deliveryFee === null && !cancelled ? '–' : naira(order.balance)}</span>
        </Row>
      </dl>

      {order.toRefund > 0 && (
        <p role="alert" className="mt-5 flex gap-2.5 rounded-md bg-danger-soft px-4 py-3 text-sm text-danger">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>
            {cancelled ? `This order is cancelled, so ${naira(order.toRefund)} paid should go back to the customer.` : `The customer has paid ${naira(order.toRefund)} more than the total.`} Refund it below:
            use Refund beside an online payment, or pay it back yourself and record the refund.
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
              {order.refundable > 0 && (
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
              <li key={p.id} className="py-3">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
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
                      {p.discountApplied > 0 && p.status === 'success' ? ` · ${naira(p.discountApplied)} taken off the total` : ''}
                    </span>
                  </span>
                  <span className={`tabular-nums ${p.status === 'failed' ? 'text-muted line-through' : p.kind === 'refund' ? 'text-danger' : ''}`}>
                    {p.kind === 'refund' ? '−' : ''}
                    {naira(p.amount)}
                  </span>
                  {canWrite && p.kind === 'payment' && p.method === 'paystack' && p.status === 'success' && order.refundable > 0 && refundLeft(p, records) > 0 && (
                    <Button variant="ghost" className="px-2.5 py-1.5" onClick={() => setRefunding(p)}>
                      Refund
                    </Button>
                  )}
                </div>
                {p.needsReview && p.status === 'pending' && (
                  <div className="mt-2 rounded-md bg-warn-soft px-3 py-2.5 text-sm text-warn">
                    <p>Paystack hasn’t confirmed this refund. Look it up in the Paystack dashboard (Transactions, then Refunds) and say what you find.</p>
                    {canWrite && (
                      <div className="mt-2 flex flex-wrap gap-2">
                        <Button variant="secondary" className="px-3 py-1.5" busy={busy} onClick={() => void resolve(p, 'sent')}>
                          It was sent
                        </Button>
                        <Button variant="secondary" className="px-3 py-1.5" busy={busy} onClick={() => void resolve(p, 'not-sent')}>
                          It wasn’t sent
                        </Button>
                      </div>
                    )}
                  </div>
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

      <RecordDialog order={order} kind={recording} onClose={() => setRecording(null)} onSaved={onSaved} onError={refresh} />
      <RefundDialog order={order} payment={refunding} payments={records} onClose={() => setRefunding(null)} onSaved={onSaved} onError={refresh} />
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
  const owed = order.balance < order.total ? `${naira(order.balance)} is left to pay on your order ${order.reference}` : `your order ${order.reference} comes to ${naira(order.balance)} with delivery`
  const message = `Hello ${first}, this is Asòòkè Palace. ${owed.charAt(0).toUpperCase()}${owed.slice(1)}. You can pay securely here: ${order.payLink}`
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

/**
 * Whether a refund of `amount` would leave the customer owing (so it's worth offering to take it off the total), and
 * how much of it would.
 */
function owedAfterRefund(order: Order, amount: number) {
  if (order.status === 'cancelled' || order.deliveryFee === null) return 0
  const keptAfter = order.refundable - amount
  return Math.max(0, Math.min(amount, order.total - Math.max(0, keptAfter)))
}

/** "Take it off the total too", for refunds that would otherwise leave the customer owing. */
function LowerTotal({ order, amount, checked, onChange }: { order: Order; amount: number; checked: boolean; onChange: (v: boolean) => void }) {
  const owed = owedAfterRefund(order, amount)
  if (!amount || owed <= 0) return null
  return (
    <label className="flex cursor-pointer items-start gap-2.5 rounded-md bg-shelf px-3 py-2.5 text-sm">
      <Checkbox checked={checked} onCheckedChange={(v) => onChange(v === true)} className="mt-0.5" />
      <span>
        Take {naira(owed)} off the total too
        <span className="block text-muted">
          {checked ? 'For a price that came down (a cheaper courier, a piece dropped): the customer won’t owe it.' : `Leave it unticked if they should pay it again: they’ll owe ${naira(owed)}.`}
        </span>
      </span>
    </label>
  )
}

/** What's left of an online payment to refund (refunds made or still on their way count). */
function refundLeft(payment: PaymentRecord, records: PaymentRecord[]) {
  return payment.amount - records.filter((r) => r.refundOf === payment.id && r.status !== 'failed').reduce((s, r) => s + r.amount, 0)
}

/**
 * The request key for a dialog. The same key is reused only while it's for the same money (same kind or payment)
 * and nothing has changed on the order since it was made, so a retry after a lost answer counts once while a new,
 * different payment or refund always gets its own key. `unanswered` says the last try got no answer: if the order
 * has changed since, that try was probably recorded, and the dialog says so.
 */
function useRequestKey(target: string | null, order: Order) {
  const figures = `${order.amountPaid}|${order.amountRefunded}|${order.amountRefundPending}|${order.total}`
  type Slot = { key: string; figures: string; unanswered: boolean; maybeDone: boolean }
  // One slot per kind of money (a payment, a refund, each online payment), so switching dialogs loses nothing
  const [slots, setSlots] = useState<Record<string, Slot>>({})
  const slot = target === null ? undefined : slots[target]
  if (target !== null && (!slot || slot.figures !== figures)) {
    setSlots((all) => ({ ...all, [target]: { key: newRequestKey(), figures, unanswered: false, maybeDone: Boolean(slot?.unanswered) } }))
  }
  const update = (change: (s: Slot) => Slot) => target !== null && setSlots((all) => (all[target] ? { ...all, [target]: change(all[target]) } : all))
  return {
    key: slot?.key ?? '',
    /** The last try for this money got no answer and the order changed since: it was probably recorded */
    maybeDone: slot?.maybeDone ?? false,
    /** After it's recorded: the next one gets a fresh key */
    done: () => update((s) => ({ ...s, key: newRequestKey(), unanswered: false, maybeDone: false })),
    /** No answer (a dropped connection, Paystack silent): keep the key, so a retry can't record it twice */
    noAnswer: () => update((s) => ({ ...s, unanswered: true })),
    /** Refused: a fresh key */
    fresh: () => update((s) => ({ ...s, key: newRequestKey(), unanswered: false })),
    /** The server says this key was already used (so the earlier try WAS recorded): a fresh key, and say so */
    alreadyUsed: () => update((s) => ({ ...s, key: newRequestKey(), unanswered: false, maybeDone: true })),
  }
}

/** Shown when the last try for this money got no answer and the order has changed since. */
function MaybeRecorded() {
  return (
    <p role="alert" className="rounded-md bg-warn-soft px-3 py-2.5 text-sm text-warn">
      Your last try didn’t get an answer, and the order has changed since: it was probably recorded. Check the payments list before recording it again.
    </p>
  )
}

/** Record money received (or paid back) by transfer, cash or another way. */
function RecordDialog({ order, kind, onClose, onSaved, onError }: { order: Order; kind: 'payment' | 'refund' | null; onClose: () => void; onSaved: (o: Order) => void; onError: () => void }) {
  const confirm = useConfirm()
  const { run, busy } = useAction()
  const [amount, setAmount] = useState<number | null>(null)
  const [method, setMethod] = useState<'transfer' | 'cash' | 'other'>('transfer')
  const [date, setDate] = useState(lagosToday)
  const [note, setNote] = useState('')
  const [lowerTotal, setLowerTotal] = useState(true)
  const [error, setError] = useState<string>()
  const request = useRequestKey(kind, order)
  const isRefund = kind === 'refund'
  // Each opening starts with empty fields (what was typed for a payment never appears in a refund)
  const [openedAs, setOpenedAs] = useState<string | null>(null)
  if (kind !== openedAs) {
    setOpenedAs(kind)
    if (kind !== null) {
      setAmount(null)
      setMethod('transfer')
      setDate(lagosToday())
      setNote('')
      setLowerTotal(true)
      setError(undefined)
    }
  }

  const clear = () => {
    setAmount(null)
    setMethod('transfer')
    setDate(lagosToday())
    setNote('')
    setLowerTotal(true)
    setError(undefined)
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    if (!amount) return setError('Enter the amount.')
    if (!request.key) return
    if (isRefund && amount > order.refundable) return setError(`You can refund at most ${naira(order.refundable)}.`)
    const how = { transfer: 'by bank transfer', cash: 'in cash', other: 'another way' }[method]
    const takesOff = isRefund && lowerTotal ? owedAfterRefund(order, amount) : 0
    const ok = await confirm({
      title: isRefund ? `Record a refund of ${naira(amount)}?` : `Record ${naira(amount)} received?`,
      description: isRefund
        ? `This records that ${naira(amount)} was paid back ${how}. It doesn’t send any money: do that from your bank first.${takesOff ? ` ${naira(takesOff)} also comes off the total.` : ''}`
        : `This records ${naira(amount)} received ${how} on ${day(`${date}T12:00:00Z`)}.${order.customer.email ? ' The customer is emailed a receipt.' : ''}`,
      confirmLabel: isRefund ? 'Record refund' : 'Record payment',
    })
    if (!ok) return
    const result = await run(
      () =>
        adminApi<Order>(`/orders/${order.id}/payments`, {
          method: 'POST',
          body: { kind, method, amount, note: note.trim(), paidAt: `${date}T12:00:00Z`, idempotencyKey: request.key, lowerTotal: takesOff > 0 },
        }),
      isRefund ? 'Refund recorded.' : 'Payment recorded.',
    )
    if (result.ok) {
      onSaved(result.data)
      request.done()
      clear()
      onClose()
    } else {
      // No answer, or the order was busy (it may have been recorded): keep the key, so a retry can't record it twice
      if (result.status === undefined || result.status === 0 || result.status >= 500 || result.code === 'ORDER_BUSY') request.noAnswer()
      else if (result.code === 'KEY_MISMATCH') request.alreadyUsed()
      else request.fresh()
      onError()
    }
  }

  return (
    <Modal
      open={kind !== null}
      onOpenChange={(open) => !open && onClose()}
      title={isRefund ? 'Record a refund' : 'Record a payment'}
      description={isRefund ? 'For money you paid back yourself, e.g. by bank transfer. To refund an online payment, use Refund beside it.' : 'For money received by bank transfer, cash or another way. Online payments are recorded by themselves.'}
    >
      <form onSubmit={submit} className="grid gap-4">
        {request.maybeDone && <MaybeRecorded />}
        <Field label="Amount" error={error}>
          <NairaInput value={amount} onChange={(v) => (setAmount(v), setError(undefined))} placeholder={!isRefund && order.balance > 0 ? order.balance.toLocaleString('en-NG') : undefined} autoFocus />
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
              <DatePicker value={date} onChange={(v) => setDate(v || lagosToday())} placeholder="Choose a date" className={`${inputClass} text-left`} />
            </Suspense>
          </Field>
        </div>
        <Field label="Note (optional)">
          <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder={isRefund ? 'e.g. Cheaper courier' : 'e.g. Deposit, GTBank transfer'} className={inputClass} />
        </Field>
        {isRefund && <LowerTotal order={order} amount={amount ?? 0} checked={lowerTotal} onChange={setLowerTotal} />}
        <div className="mt-2 flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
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
  onError,
}: {
  order: Order
  payment: PaymentRecord | null
  payments: PaymentRecord[]
  onClose: () => void
  onSaved: (o: Order) => void
  onError: () => void
}) {
  const confirm = useConfirm()
  const { run, busy } = useAction()
  const [amount, setAmount] = useState<number | null>(null)
  const [note, setNote] = useState('')
  const [lowerTotal, setLowerTotal] = useState(true)
  const [error, setError] = useState<string>()
  const [openFor, setOpenFor] = useState<string | null>(null)
  const request = useRequestKey(payment?.id ?? null, order)
  const already = payment ? payment.amount - refundLeft(payment, payments) : 0
  const left = payment ? Math.max(0, Math.min(refundLeft(payment, payments), order.refundable)) : 0

  // Opening for a payment fills in the most that can be refunded; the field can then be cleared and typed freely
  if (payment && openFor !== payment.id) {
    setOpenFor(payment.id)
    setAmount(left)
    setNote('')
    setLowerTotal(true)
    setError(undefined)
  }

  const close = () => {
    setOpenFor(null)
    onClose()
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!payment || busy || !request.key) return
    if (!amount) return setError('Enter the amount.')
    if (amount > left) return setError(`You can refund at most ${naira(left)} of this payment.`)
    const takesOff = lowerTotal ? owedAfterRefund(order, amount) : 0
    const ok = await confirm({
      title: `Refund ${naira(amount)} to ${order.customer.name.split(' ')[0]}?`,
      description: `Paystack sends ${naira(amount)} back to the card or account they paid with. It usually arrives within 5 to 10 working days.${takesOff ? ` ${naira(takesOff)} also comes off the total.` : ''} This can’t be undone.`,
      confirmLabel: `Refund ${naira(amount)}`,
      danger: true,
    })
    if (!ok) return
    const result = await run(
      () => adminApi<Order>(`/orders/${order.id}/refunds`, { method: 'POST', body: { paymentId: payment.id, amount, note: note.trim(), idempotencyKey: request.key, lowerTotal: takesOff > 0 } }),
      'Refund sent through Paystack.',
    )
    if (result.ok) {
      onSaved(result.data)
      request.done()
      setNote('')
      close()
    } else {
      // No answer at all (a dropped connection, or Paystack silent): the same key stays, so trying again can't send
      // the refund twice. Refused, or a different refund: a fresh key.
      const unanswered = result.code === 'REFUND_UNCONFIRMED' || result.code === 'ORDER_BUSY' || result.status === undefined || result.status === 0 || (result.status >= 500 && result.code !== 'REFUND_FAILED' && result.code !== 'PAYSTACK_ERROR')
      if (unanswered) request.noAnswer()
      else if (result.code === 'KEY_MISMATCH') request.alreadyUsed()
      else request.fresh()
      if (result.code === 'REFUND_UNCONFIRMED') close()
      onError()
    }
  }

  return (
    <Modal
      open={payment !== null}
      onOpenChange={(open) => !open && close()}
      title="Refund an online payment"
      description={payment ? `${naira(payment.amount)} paid online on ${payment.paidAt ? day(payment.paidAt) : ''}${already ? `, ${naira(already)} already refunded or being refunded` : ''}.` : undefined}
    >
      <form onSubmit={submit} className="grid gap-4">
        {request.maybeDone && <MaybeRecorded />}
        <Field label="Amount to refund" error={error} hint="Filled in with the most you can refund. Change it to refund part of it.">
          <NairaInput value={amount} onChange={(v) => (setAmount(v), setError(undefined))} autoFocus />
        </Field>
        <Field label="Reason (optional)">
          <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder="e.g. Cheaper courier" className={inputClass} />
        </Field>
        <LowerTotal order={order} amount={amount ?? 0} checked={lowerTotal} onChange={setLowerTotal} />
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
