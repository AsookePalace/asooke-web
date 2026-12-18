import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { container, fieldInput, fieldLabel, focus, pageBottom, primaryButton, secondaryButton, textLink } from '../components/layout'
import { PageHeader } from '../components/ui'
import { WhatsAppLink } from '../components/WhatsAppLink'
import { formatPrice } from '../data/catalog'
import { api, ApiError, errorText } from '../lib/api'

type PayPage = {
  reference: string
  firstName: string
  hasEmail: boolean
  status: string
  items: { name: string; colour: string; quantity: number; unitPrice: number; priceNote: string }[]
  subtotal: number
  deliveryFee: number | null
  discount: number
  /** Taken off the total by refunds (a price that came down) */
  refundDiscount: number
  total: number
  /** Everything paid in (before refunds) */
  amountPaid: number
  amountRefunded: number
  balance: number
  paymentStatus: 'unpaid' | 'part-paid' | 'paid' | 'refunded'
  /** A payment they came back from Paystack with that the bank is still clearing: no new payment until it's settled */
  confirming: { reference: string; amount: number } | null
  canPay: boolean
  onlinePayment: boolean
  practice: boolean
  bank: { bankName: string; accountName: string; accountNumber: string } | null
  /** After coming back from Paystack: how that payment went */
  payment?: { status: 'pending' | 'success' | 'failed'; amount: number; reference: string; paidAt: string | null }
  /** Paystack couldn't be asked just now: the payment's result isn't known yet */
  checkFailed?: boolean
}

/** A payment still clearing is checked again every 5 seconds for 2 minutes, one check at a time. */
const POLL_MS = 5000
const POLL_TIMES = 24

const naira = (n: number) => formatPrice(n, 'NGN')
const unit = (i: PayPage['items'][number]) => (i.priceNote === 'per guest' ? 'guests' : i.priceNote === 'per pair' ? (i.quantity === 1 ? 'pair' : 'pairs') : i.quantity === 1 ? 'piece' : 'pieces')

/**
 * /pay/:token: the customer's own payment page, from the link the team sends. Shows the order and what's owed, then
 * hands over to Paystack. Paystack sends them back here with ?reference=, and the page checks the payment. While a
 * payment is still clearing (also after a refresh: the shop remembers it), the page says so and offers no Pay button.
 */
export function PayPage() {
  const { token = '' } = useParams()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  // The payment they came back with. Kept after the address is tidied, so the page still says "Checking your payment…"
  const [returning] = useState(() => params.get('reference') ?? params.get('trxref'))
  const [page, setPage] = useState<PayPage | null>(null)
  const [problem, setProblem] = useState<string | null>(null)
  /** The payment they just came back with, once Paystack has answered (success or failed) */
  const [outcome, setOutcome] = useState<PayPage['payment'] | null>(null)
  /** Still checking a clearing payment */
  const [polling, setPolling] = useState<string | null>(null)
  const [gaveUp, setGaveUp] = useState(false)
  const started = useRef(false)
  // Only the newest answer counts, so a slow old one can't overwrite a newer result
  const latest = useRef(0)

  /** Asks the shop how a payment went. Never shows "not paid" just because it couldn't ask. */
  const confirm = useCallback(
    async (reference: string): Promise<'done' | 'pending' | 'gone'> => {
      const ask = ++latest.current
      try {
        const result = await api<PayPage>(`/pay/${token}/confirm`, { method: 'POST', body: { reference } })
        if (ask !== latest.current) return 'pending'
        setPage(result)
        const status = result.payment?.status
        if (status === 'success' || status === 'failed') setOutcome(result.payment!)
        return status === 'pending' || result.checkFailed ? 'pending' : 'done'
      } catch (error) {
        // The link or payment doesn't exist: a real problem, not "still confirming"
        if (error instanceof ApiError && error.code === 'PAY_LINK_NOT_FOUND') {
          setProblem(errorText(error))
          return 'gone'
        }
        return 'pending'
      }
    },
    [token],
  )

  // First visit: back from Paystack (check that payment), or simply opening the link
  useEffect(() => {
    if (started.current) return
    started.current = true
    const load = async () => {
      if (returning) {
        // Tidy the address so a refresh doesn't send it again; the shop remembers the payment anyway
        navigate(`/pay/${token}`, { replace: true })
        if ((await confirm(returning)) === 'pending') setPolling(returning)
      }
      try {
        const fresh = await api<PayPage>(`/pay/${token}`)
        setPage((current) => current ?? fresh)
        // A payment still clearing from an earlier visit (or before a refresh): keep checking it
        if (!returning && fresh.confirming) setPolling(fresh.confirming.reference)
      } catch (error) {
        setProblem((current) => current ?? errorText(error))
      }
    }
    void load()
  }, [returning, token, navigate, confirm])

  /** Loads the page's figures again (after Pay was refused: the order may be paid, or a payment clearing) */
  const reload = useCallback(async () => {
    try {
      const fresh = await api<PayPage>(`/pay/${token}`)
      latest.current++
      setPage(fresh)
      if (fresh.confirming) setPolling(fresh.confirming.reference)
    } catch {
      // keep what's shown; the error message explains
    }
  }, [token])

  // Checking a clearing payment: one request at a time, every 5 seconds, for 2 minutes
  useEffect(() => {
    if (!polling) return
    let stopped = false
    let timer: ReturnType<typeof setTimeout>
    let tries = 0
    setGaveUp(false)
    const tick = async () => {
      tries++
      const state = await confirm(polling)
      if (stopped) return
      if (state !== 'pending') return setPolling(null)
      if (tries >= POLL_TIMES) {
        setPolling(null)
        setGaveUp(true)
        return
      }
      timer = setTimeout(tick, POLL_MS)
    }
    timer = setTimeout(tick, POLL_MS)
    return () => {
      stopped = true
      clearTimeout(timer)
    }
  }, [polling, confirm])

  return (
    <>
      <PageHeader crumbs={[{ label: 'Payment' }]} title={page ? `Order ${page.reference}` : 'Your payment'} />
      <div className={`${container} ${pageBottom}`}>
        {problem ? (
          <Notice title="We couldn’t open this payment page">
            <p>{problem}</p>
            <p className="mt-4">
              <WhatsAppLink message="Hello, I’m having trouble with my payment link." className={textLink}>
                Chat with us on WhatsApp
              </WhatsAppLink>{' '}
              and we’ll sort it out.
            </p>
          </Notice>
        ) : !page ? (
          <div aria-busy="true" className="min-h-[50svh]">
            <p className="text-muted">{returning ? 'Checking your payment…' : 'Loading your order…'}</p>
          </div>
        ) : (
          <div className="grid gap-12 lg:grid-cols-[1fr_24rem] lg:gap-16">
            <div className="order-2 lg:order-1">
              <Summary page={page} />
            </div>
            {/* One stable live region, so screen readers hear when "Confirming…" becomes "Payment received" */}
            <div className="order-1 lg:order-2" aria-live="polite">
              <PayPanel token={token} page={page} outcome={outcome} polling={Boolean(polling)} gaveUp={gaveUp} onRefused={reload} />
            </div>
          </div>
        )}
      </div>
    </>
  )
}

function Summary({ page }: { page: PayPage }) {
  const row = 'flex items-baseline justify-between gap-6 py-3'
  const deliveryKnown = page.deliveryFee !== null
  return (
    <section aria-labelledby="summary-title">
      <h2 id="summary-title" className="text-lg font-medium">
        Your order
      </h2>
      <ul className="mt-4 divide-y divide-seam border-y border-seam">
        {page.items.map((i, n) => (
          <li key={n} className={row}>
            <span>
              <span className="block">{i.name}</span>
              <span className="block text-sm text-muted">
                {i.colour} · {i.quantity} {unit(i)} × {naira(i.unitPrice)}
              </span>
            </span>
            <span className="tabular-nums">{naira(i.unitPrice * i.quantity)}</span>
          </li>
        ))}
      </ul>
      <dl className="mt-2 text-ui">
        <div className={row}>
          <dt className="text-muted">Pieces</dt>
          <dd className="tabular-nums">{naira(page.subtotal)}</dd>
        </div>
        <div className={row}>
          <dt className="text-muted">Delivery</dt>
          <dd className="tabular-nums">{!deliveryKnown ? 'Being confirmed' : page.deliveryFee === 0 ? 'Free' : naira(page.deliveryFee!)}</dd>
        </div>
        {page.discount > 0 && (
          <div className={row}>
            <dt className="text-muted">Discount</dt>
            <dd className="tabular-nums">−{naira(page.discount)}</dd>
          </div>
        )}
        {page.refundDiscount > 0 && (
          <div className={row}>
            <dt className="text-muted">Price reduced</dt>
            <dd className="tabular-nums">−{naira(page.refundDiscount)}</dd>
          </div>
        )}
        <div className={`${row} border-t border-ink text-lg font-medium`}>
          <dt>Total</dt>
          <dd className="tabular-nums">{deliveryKnown ? naira(page.total) : '–'}</dd>
        </div>
        {page.amountPaid > 0 && (
          <div className={row}>
            <dt className="text-muted">Paid</dt>
            <dd className="tabular-nums">{naira(page.amountPaid)}</dd>
          </div>
        )}
        {page.amountRefunded > 0 && (
          <div className={row}>
            <dt className="text-muted">Refunded to you</dt>
            <dd className="tabular-nums">{naira(page.amountRefunded)}</dd>
          </div>
        )}
        {page.amountPaid > 0 && page.status !== 'cancelled' && (
          <div className={`${row} font-medium`}>
            <dt>Left to pay</dt>
            <dd className="tabular-nums">{deliveryKnown ? naira(page.balance) : '–'}</dd>
          </div>
        )}
      </dl>
      <p className="mt-6 text-sm text-muted">
        Questions about your order?{' '}
        <WhatsAppLink message={`Hello, it’s about my order ${page.reference}.`} className="underline underline-offset-2 hover:text-ink">
          Chat with us on WhatsApp
        </WhatsAppLink>
        .
      </p>
    </section>
  )
}

function PayPanel({
  token,
  page,
  outcome,
  polling,
  gaveUp,
  onRefused,
}: {
  token: string
  page: PayPage
  outcome: PayPage['payment'] | null
  polling: boolean
  gaveUp: boolean
  onRefused: () => Promise<void>
}) {
  const [email, setEmail] = useState('')
  const [starting, setStarting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Coming back to this page with the browser's Back button (from Paystack) restores it as it was: re-enable Pay
  useEffect(() => {
    // …and load the figures again, in case anything changed meanwhile
    const onShow = (e: PageTransitionEvent) => {
      if (!e.persisted) return
      setStarting(false)
      void onRefused()
    }
    window.addEventListener('pageshow', onShow)
    return () => window.removeEventListener('pageshow', onShow)
  }, [onRefused])

  const pay = async (e: FormEvent) => {
    e.preventDefault()
    if (starting) return
    setStarting(true)
    setError(null)
    try {
      const { url } = await api<{ url: string }>(`/pay/${token}/start`, { method: 'POST', body: { ...(page.hasEmail ? {} : { email }), expected: page.balance } })
      window.location.assign(url)
    } catch (err) {
      setError(errorText(err))
      setStarting(false)
      // Refused (already paid, a payment clearing, cancelled…): show the order as it is now
      if (err instanceof ApiError && err.status >= 400 && err.status < 500) await onRefused()
    }
  }

  // Cancelled comes first: a cancelled order never says "paid in full" or "we'll start weaving"
  if (page.status === 'cancelled') {
    const kept = page.amountPaid - page.amountRefunded
    return (
      <Box>
        <p className="font-medium">This order was cancelled</p>
        <p className="mt-2 text-muted">
          {kept > 0
            ? `You’ve paid ${naira(kept)}, which we’ll refund. Chat with us on WhatsApp if you have questions.`
            : page.amountRefunded > 0
              ? `We’ve refunded ${naira(page.amountRefunded)} to you.`
              : 'If that’s a mistake, chat with us on WhatsApp and we’ll help.'}
        </p>
      </Box>
    )
  }

  // Back from Paystack and it went through
  if (outcome?.status === 'success') {
    return (
      <Box>
        <p className="text-sm font-medium text-ok">Payment received</p>
        <p className="mt-2 font-display text-4xl tracking-[-0.02em] tabular-nums">{naira(outcome.amount)}</p>
        <p className="mt-4">
          Thank you, {page.firstName}. {page.balance > 0 ? `${naira(page.balance)} is left to pay.` : 'Your order is paid in full, and we’ll start weaving.'}
        </p>
        <dl className="mt-6 space-y-1 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-muted">Payment reference</dt>
            <dd className="font-medium">{outcome.reference}</dd>
          </div>
        </dl>
        {page.hasEmail && <p className="mt-4 text-sm text-muted">We’ve emailed you a receipt.</p>}
        <div className="mt-6 flex flex-wrap gap-3 print:hidden">
          <button type="button" onClick={() => window.print()} className={secondaryButton}>
            Print receipt
          </button>
          <Link to="/shop" className={`${textLink} self-center`}>
            Back to the shop
          </Link>
        </div>
        {page.practice && <PracticeNote />}
      </Box>
    )
  }

  // A payment is still clearing (just now, or from before a refresh): never "not paid", and no second Pay button
  if (page.confirming && page.paymentStatus !== 'paid') {
    return (
      <Box>
        <p className="font-medium">{gaveUp ? 'Your payment is still being confirmed' : 'Confirming your payment…'}</p>
        <p className="mt-2 text-muted">
          {gaveUp
            ? 'This can take a little longer with some banks. Please don’t pay again: we’ll email your receipt as soon as it’s confirmed. You can also refresh this page later to see it.'
            : 'Your bank is confirming the payment. This page updates by itself; please don’t pay again.'}
        </p>
        {polling && <p className="mt-4 text-sm text-muted">Checking…</p>}
        {gaveUp && (
          <p className="mt-4 text-sm">
            <WhatsAppLink message={`Hello, I’ve paid for order ${page.reference} (payment ${page.confirming.reference}) and it’s still being confirmed.`} className="underline underline-offset-2">
              Chat with us on WhatsApp
            </WhatsAppLink>{' '}
            if you’d like us to check.
          </p>
        )}
        {page.practice && <PracticeNote />}
      </Box>
    )
  }

  if (page.paymentStatus === 'paid') {
    return (
      <Box>
        <p className="text-sm font-medium text-ok">Paid in full</p>
        <p className="mt-2 font-display text-4xl tracking-[-0.02em] tabular-nums">{naira(page.amountPaid - page.amountRefunded)}</p>
        <p className="mt-4">Thank you, {page.firstName}. There’s nothing left to pay on this order.</p>
        <button type="button" onClick={() => window.print()} className={`${secondaryButton} mt-6 print:hidden`}>
          Print receipt
        </button>
      </Box>
    )
  }

  // Couldn't check with Paystack just now and the payment isn't known to be clearing: still never "not paid"
  if (polling) {
    return (
      <Box>
        <p className="font-medium">Checking your payment…</p>
        <p className="mt-2 text-muted">This page updates by itself. Please don’t pay again while it checks.</p>
      </Box>
    )
  }

  if (page.deliveryFee === null) {
    return (
      <Box>
        <p className="font-medium">We’re confirming your delivery cost</p>
        <p className="mt-2 text-muted">We’ll be in touch shortly, then you can pay the total here.</p>
      </Box>
    )
  }

  if (page.balance <= 0) {
    return (
      <Box>
        <p className="font-medium">{page.paymentStatus === 'refunded' ? 'Refunded' : 'Nothing to pay'}</p>
        <p className="mt-2 text-muted">{page.paymentStatus === 'refunded' ? `We’ve refunded ${naira(page.amountRefunded)} to you.` : 'There’s nothing left to pay on this order.'}</p>
      </Box>
    )
  }

  return (
    <Box>
      {outcome?.status === 'failed' && (
        <p role="alert" className="mb-5 bg-shelf px-4 py-3 text-ui">
          Your payment didn’t go through. If money left your account anyway, please don’t pay again:{' '}
          <WhatsAppLink message={`Hello, my payment ${outcome.reference} for order ${page.reference} didn’t go through.`} className="underline underline-offset-2">
            chat with us
          </WhatsAppLink>{' '}
          and we’ll check. Otherwise, try again below.
        </p>
      )}
      <p className="text-sm text-muted">{page.amountPaid > 0 ? 'Left to pay' : 'To pay'}</p>
      <p className="mt-1 font-display text-5xl tracking-[-0.02em] tabular-nums">{naira(page.balance)}</p>

      {page.canPay ? (
        <form onSubmit={pay} className="mt-6">
          {!page.hasEmail && (
            <label className="mb-4 block">
              <span className={fieldLabel}>Your email address</span>
              <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={fieldInput} />
              <span className="mt-1 block text-sm text-muted">For your receipt.</span>
            </label>
          )}
          {error && (
            <p role="alert" className="mb-4 bg-shelf px-4 py-3 text-ui">
              {error}
            </p>
          )}
          <button type="submit" disabled={starting} className={`${primaryButton} w-full`}>
            {starting ? 'Opening Paystack…' : `Pay ${naira(page.balance)}`}
          </button>
          <p className="mt-3 text-sm text-muted">Secure payment by card, bank transfer or USSD, through Paystack.</p>
          {page.practice && <PracticeNote />}
        </form>
      ) : (
        !page.onlinePayment && <p className="mt-4 text-muted">Online payment isn’t available just now. Please pay by bank transfer below, or chat with us.</p>
      )}

      {page.bank && (
        <div className="mt-8 border-t border-seam pt-6">
          <p className="font-medium">Prefer to pay by bank transfer?</p>
          <dl className="mt-3 space-y-1.5 text-ui">
            <Detail label="Bank">{page.bank.bankName}</Detail>
            <Detail label="Account name">{page.bank.accountName}</Detail>
            <Detail label="Account number">
              <span className="font-medium tracking-wide tabular-nums">{page.bank.accountNumber}</span>
            </Detail>
            <Detail label="Reference">{page.reference}</Detail>
          </dl>
          <p className="mt-3 text-sm text-muted">Use your order reference, then send us the receipt on WhatsApp so we can confirm it.</p>
        </div>
      )}
    </Box>
  )
}

function Box({ children }: { children: ReactNode }) {
  return <div className="border border-seam p-6 sm:p-8 lg:sticky lg:top-28">{children}</div>
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-muted">{label}</dt>
      <dd className="text-right">{children}</dd>
    </div>
  )
}

function Notice({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="max-w-xl">
      <p className="text-lg font-medium">{title}</p>
      <div className="mt-2 text-muted">{children}</div>
      <Link to="/" className={`${textLink} mt-6 inline-block ${focus}`}>
        Back to the website
      </Link>
    </div>
  )
}

/** Only on a developer's computer: makes it obvious no real money moved. */
function PracticeNote() {
  return <p className="mt-4 bg-warn-soft px-3 py-2 text-sm text-warn">Practice mode: no real money is taken. This only happens on a test computer.</p>
}
