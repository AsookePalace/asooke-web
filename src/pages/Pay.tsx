import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { container, fieldInput, fieldLabel, focus, pageBottom, primaryButton, secondaryButton, textLink } from '../components/layout'
import { PageHeader } from '../components/ui'
import { WhatsAppLink } from '../components/WhatsAppLink'
import { formatPrice } from '../data/catalog'
import { api, errorText } from '../lib/api'

type PayPage = {
  reference: string
  firstName: string
  hasEmail: boolean
  status: string
  items: { name: string; colour: string; quantity: number; unitPrice: number; priceNote: string }[]
  subtotal: number
  deliveryFee: number | null
  discount: number
  total: number
  /** Everything paid in (before refunds) */
  amountPaid: number
  amountRefunded: number
  balance: number
  paymentStatus: 'unpaid' | 'part-paid' | 'paid' | 'refunded'
  canPay: boolean
  onlinePayment: boolean
  practice: boolean
  bank: { bankName: string; accountName: string; accountNumber: string } | null
  payment?: { status: 'pending' | 'success' | 'failed'; amount: number; reference: string; paidAt: string | null }
  /** Paystack couldn't be asked just now: the payment's result isn't known yet */
  checkFailed?: boolean
}

/** Checks a returning payment again every 5 seconds for 2 minutes (bank transfers can take a little while). */
const POLL_MS = 5000
const POLL_TIMES = 24

const naira = (n: number) => formatPrice(n, 'NGN')
const unit = (i: PayPage['items'][number]) => (i.priceNote === 'per guest' ? 'guests' : i.priceNote === 'per pair' ? (i.quantity === 1 ? 'pair' : 'pairs') : i.quantity === 1 ? 'piece' : 'pieces')

/**
 * /pay/:token: the customer's own payment page, from the link the team sends. Shows the order and what's owed, then
 * hands over to Paystack. Paystack sends them back here with ?reference=, and the page checks the payment.
 */
export function PayPage() {
  const { token = '' } = useParams()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const returning = params.get('reference') ?? params.get('trxref')
  const [page, setPage] = useState<PayPage | null>(null)
  const [problem, setProblem] = useState<string | null>(null)
  const [justPaid, setJustPaid] = useState<PayPage['payment'] | null>(null)
  /** The payment we came back with, while it's still being confirmed */
  const [waitingFor, setWaitingFor] = useState<string | null>(null)
  const [gaveUp, setGaveUp] = useState(false)
  const checked = useRef(false)

  /** Asks the shop how a payment went. Never shows "not paid" just because it couldn't ask. */
  const confirmPayment = async (reference: string) => {
    try {
      const result = await api<PayPage>(`/pay/${token}/confirm`, { method: 'POST', body: { reference } })
      setPage(result)
      setJustPaid(result.payment ?? null)
      return result.payment?.status === 'pending' || result.checkFailed ? 'pending' : 'done'
    } catch {
      setJustPaid({ status: 'pending', amount: 0, reference, paidAt: null })
      return 'pending'
    }
  }

  useEffect(() => {
    if (checked.current) return
    checked.current = true
    const load = async () => {
      if (returning) {
        // Back from Paystack: tidy the address (a refresh shouldn't send it again), then confirm the payment. If the
        // confirmation can't be reached, the effect below still loads the order.
        navigate(`/pay/${token}`, { replace: true })
        if ((await confirmPayment(returning)) === 'pending') setWaitingFor(returning)
        return
      }
      try {
        setPage(await api<PayPage>(`/pay/${token}`))
      } catch (error) {
        setProblem(errorText(error))
      }
    }
    void load()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once for the address the customer arrived on
  }, [])

  // Still being confirmed: keep checking for a while
  useEffect(() => {
    if (!waitingFor) return
    let tries = 0
    let stopped = false
    const timer = setInterval(async () => {
      tries++
      const state = await confirmPayment(waitingFor)
      if (stopped) return
      if (state === 'done') {
        clearInterval(timer)
        setWaitingFor(null)
      } else if (tries >= POLL_TIMES) {
        clearInterval(timer)
        setWaitingFor(null)
        setGaveUp(true)
      }
    }, POLL_MS)
    return () => {
      stopped = true
      clearInterval(timer)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- confirmPayment only depends on the token
  }, [waitingFor])

  // Couldn't confirm and couldn't load the page either: still show the order
  useEffect(() => {
    if (returning || page || problem || !justPaid) return
    api<PayPage>(`/pay/${token}`).then(setPage, (error) => setProblem(errorText(error)))
  }, [returning, page, problem, justPaid, token])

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
            <div className="order-1 lg:order-2">
              <PayPanel token={token} page={page} justPaid={justPaid} waiting={Boolean(waitingFor)} gaveUp={gaveUp} />
            </div>
          </div>
        )}
      </div>
    </>
  )
}

function Summary({ page }: { page: PayPage }) {
  const row = 'flex items-baseline justify-between gap-6 py-3'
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
          <dd className="tabular-nums">{page.deliveryFee === null ? 'Being confirmed' : page.deliveryFee === 0 ? 'Free' : naira(page.deliveryFee)}</dd>
        </div>
        {page.discount > 0 && (
          <div className={row}>
            <dt className="text-muted">Discount</dt>
            <dd className="tabular-nums">−{naira(page.discount)}</dd>
          </div>
        )}
        <div className={`${row} border-t border-ink text-lg font-medium`}>
          <dt>Total</dt>
          <dd className="tabular-nums">{page.deliveryFee === null ? '–' : naira(page.total)}</dd>
        </div>
        {page.amountPaid > 0 && (
          <>
            <div className={row}>
              <dt className="text-muted">Paid</dt>
              <dd className="tabular-nums">{naira(page.amountPaid)}</dd>
            </div>
            {page.amountRefunded > 0 && (
              <div className={row}>
                <dt className="text-muted">Refunded to you</dt>
                <dd className="tabular-nums">{naira(page.amountRefunded)}</dd>
              </div>
            )}
            <div className={`${row} font-medium`}>
              <dt>Left to pay</dt>
              <dd className="tabular-nums">{naira(page.balance)}</dd>
            </div>
          </>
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

function PayPanel({ token, page, justPaid, waiting, gaveUp }: { token: string; page: PayPage; justPaid: PayPage['payment'] | null; waiting: boolean; gaveUp: boolean }) {
  const [email, setEmail] = useState('')
  const [starting, setStarting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const pay = async (e: FormEvent) => {
    e.preventDefault()
    if (starting) return
    setStarting(true)
    setError(null)
    try {
      const { url } = await api<{ url: string }>(`/pay/${token}/start`, { method: 'POST', body: page.hasEmail ? {} : { email } })
      window.location.assign(url)
    } catch (err) {
      setError(errorText(err))
      setStarting(false)
    }
  }

  // Back from Paystack and it went through
  if (justPaid?.status === 'success') {
    return (
      <Box>
        <p className="text-sm font-medium text-ok">Payment received</p>
        <p className="mt-2 font-display text-4xl tracking-[-0.02em] tabular-nums">{naira(justPaid.amount)}</p>
        <p className="mt-4">
          Thank you, {page.firstName}. {page.balance > 0 ? `${naira(page.balance)} is left to pay.` : 'Your order is paid in full, and we’ll start weaving.'}
        </p>
        <dl className="mt-6 space-y-1 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-muted">Payment reference</dt>
            <dd className="font-medium">{justPaid.reference}</dd>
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

  // Back from Paystack, but not confirmed yet (a bank transfer clearing, or the check couldn't run): never "not paid"
  if (justPaid?.status === 'pending' && page.paymentStatus !== 'paid') {
    return (
      <Box>
        <p className="font-medium">{gaveUp ? 'Your payment is still being confirmed' : 'Confirming your payment…'}</p>
        <p className="mt-2 text-muted">
          {gaveUp
            ? 'This can take a little longer with some banks. Please don’t pay again: we’ll email your receipt as soon as it’s confirmed, and this page will show it.'
            : 'Your bank is confirming the payment. This page updates by itself; please don’t pay again.'}
        </p>
        {waiting && <p className="mt-4 text-sm text-muted" aria-live="polite">Checking…</p>}
        {gaveUp && (
          <p className="mt-4 text-sm">
            <WhatsAppLink message={`Hello, I’ve paid for order ${page.reference} (payment ${justPaid.reference}) and it’s still being confirmed.`} className="underline underline-offset-2">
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
        <p className="mt-2 font-display text-4xl tracking-[-0.02em] tabular-nums">{naira(page.amountPaid)}</p>
        <p className="mt-4">Thank you, {page.firstName}. There’s nothing left to pay on this order.</p>
        <button type="button" onClick={() => window.print()} className={`${secondaryButton} mt-6 print:hidden`}>
          Print receipt
        </button>
      </Box>
    )
  }

  if (page.status === 'cancelled') {
    return (
      <Box>
        <p className="font-medium">This order was cancelled</p>
        <p className="mt-2 text-muted">If that’s a mistake, chat with us on WhatsApp and we’ll help.</p>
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

  return (
    <Box>
      {justPaid?.status === 'failed' && (
        <p role="alert" className="mb-5 bg-shelf px-4 py-3 text-ui">
          Your payment didn’t go through, and you haven’t been charged. Please try again.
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
