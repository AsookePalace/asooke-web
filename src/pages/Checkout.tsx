import { lazy, Suspense, useEffect, useState, type ComponentProps, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import { ChoiceRows } from '../components/ChoiceRows'
import { container, fieldHint, fieldInput, fieldLabel, focus, pageBottom, primaryButton, textLink } from '../components/layout'
import { PageHeader } from '../components/ui'
import { formatPrice, stockNote } from '../data/catalog'
import { newRequestKey } from '../lib/requestKey'
import { api, ApiError, apiConfigured, errorText } from '../lib/api'
import { useShop } from '../state/shop'
import { useStorefront } from '../state/storefront'
import { useBagLines } from '../state/useBagLines'
import { BagUnreachable } from './Bag'

// The calendar is only needed for aso ebi orders, so it downloads only then.
const DatePicker = lazy(() => import('../components/DatePicker').then((m) => ({ default: m.DatePicker })))

type Placed = { reference: string; name: string; phone: string; email: string; deliveryKnown: boolean }

/** The "somewhere else" delivery choice: the team quotes the price, then sends a payment link. */
const QUOTE = ''

type PlacedOrder = { reference: string; total: number; payToken: string; payNow: boolean }

/**
 * /checkout: the customer's details and where to deliver, then the order goes to the team (POST /orders).
 * With one of the shop's set delivery prices chosen, the total is known, so the customer goes straight on to pay
 * through Paystack (the payment page, /pay/:token, takes over from there). Anywhere else, the team confirms the
 * delivery cost first and sends a payment link. Without the API, the order is sent on WhatsApp instead.
 */
export function CheckoutPage() {
  const { currency, clearBag } = useShop()
  const { site, whatsappLink, loading, deliveryOptions, onlinePayment, refresh } = useStorefront()
  const navigate = useNavigate()
  // null until the customer chooses; QUOTE for "somewhere else"
  const [choice, setChoice] = useState<string | null>(null)
  const { lines, subtotal, hasAsoEbi, unavailable, loading: bagLoading, error: bagError, retry: retryBag } = useBagLines()
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const clearError = (key: string) => setFieldErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) => k !== key)))
  const [placed, setPlaced] = useState<Placed | null>(null)
  // Set while the placed order is handed over to Paystack (the bag is already empty): shows that instead of an empty bag
  const [handingOver, setHandingOver] = useState<{ total: number; token: string } | null>(null)
  // Back from Paystack's page, the browser may show this page as it was left: go to the order's payment page instead
  useEffect(() => {
    if (!handingOver) return
    const back = (e: PageTransitionEvent) => e.persisted && navigate(`/pay/${handingOver.token}`, { replace: true })
    window.addEventListener('pageshow', back)
    return () => window.removeEventListener('pageshow', back)
  }, [handingOver, navigate])
  const [eventDate, setEventDate] = useState('')
  // One key per checkout: if "Place order" is pressed twice or the connection retries, the shop makes one order
  const [clientKey] = useState(newRequestKey)

  const option = deliveryOptions.find((o) => o.name === choice) ?? null
  const askDelivery = apiConfigured && deliveryOptions.length > 0
  const total = subtotal + (option?.fee ?? 0)
  // Straight on to Paystack once the order is placed
  const payNow = apiConfigured && onlinePayment && option !== null && total > 0

  if (placed) return <Confirmation placed={placed} />
  if (handingOver) return <HandingOver total={handingOver.total} />
  if (loading || bagLoading) return <div aria-busy="true" className="min-h-[70svh]" />
  if (bagError) return <BagUnreachable message={bagError} retry={retryBag} />

  if (lines.length === 0) {
    return (
      <>
        <PageHeader crumbs={[{ label: 'Bag', to: '/bag' }, { label: 'Checkout' }]} title="Checkout" />
        <div className={`${container} ${pageBottom}`}>
          <p className="text-lg">Your bag is empty.</p>
          <Link to="/shop" className={`${primaryButton} mt-8`}>
            Shop the Collection
          </Link>
        </div>
      </>
    )
  }

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (sending) return
    const f = new FormData(e.currentTarget)
    const value = (k: string) => String(f.get(k) ?? '').trim()
    const details = {
      customer: { name: value('name'), phone: value('phone'), email: value('email') },
      delivery: { address: value('address'), city: value('city'), country: value('country') || 'Nigeria' },
      eventDate: value('eventDate'),
      notes: value('notes'),
    }

    if (askDelivery && choice === null) {
      setFieldErrors({ deliveryOption: 'Choose where we’re delivering to.' })
      document.getElementById('delivery-choice')?.scrollIntoView({ block: 'center', behavior: 'smooth' })
      return
    }

    // Not connected to the API yet: send the order as a WhatsApp message instead
    if (!apiConfigured) {
      const text = [
        `Hello Asòòkè Palace, I’d like to order:`,
        ...lines.map((l) => `• ${l.product.name} (${l.colour}) × ${l.quantity}${stockNote(l.product, l.quantity) ? ` (${stockNote(l.product, l.quantity).toLowerCase()})` : ''}`),
        `Subtotal: ${formatPrice(subtotal, 'NGN')}`,
        '',
        `Name: ${details.customer.name}`,
        `Phone: ${details.customer.phone}`,
        `Deliver to: ${details.delivery.address}, ${details.delivery.city}, ${details.delivery.country}`,
        ...(details.eventDate ? [`Event date: ${details.eventDate}`] : []),
        ...(details.notes ? [`Notes: ${details.notes}`] : []),
      ].join('\n')
      window.open(whatsappLink(text, hasAsoEbi && site.asoEbiWhatsappNumber ? site.asoEbiWhatsappNumber : site.whatsappNumber), '_blank', 'noopener')
      return
    }

    setSending(true)
    setError(null)
    setFieldErrors({})
    let order: PlacedOrder
    try {
      order = await api<PlacedOrder>('/orders', {
        method: 'POST',
        body: {
          ...details,
          clientKey,
          deliveryOption: option?.name ?? QUOTE,
          // The total shown here: if a price changed meanwhile, the order isn't placed and the new total shows
          expectedTotal: total,
          items: lines.map((l) => ({ productId: l.product.id, colour: l.colour, quantity: l.quantity })),
        },
      })
    } catch (err) {
      const fields = err instanceof ApiError ? (err.fields ?? []) : []
      setFieldErrors(Object.fromEntries(fields.filter((x) => !x.field.startsWith('items')).map((x) => [x.field.split('.').at(-1) ?? x.field, x.message])))
      // A problem with the bag itself has no field on this form: point to the bag instead
      setError(fields.some((x) => x.field.startsWith('items')) ? 'Something in your bag needs changing. Go back to your bag and check the quantities.' : errorText(err))
      if (err instanceof ApiError && (err.code === 'TOTAL_CHANGED' || err.code === 'DELIVERY_CHANGED')) {
        // Show the new prices before they try again
        await refresh()
        if (err.code === 'DELIVERY_CHANGED') setChoice(null)
      }
      setSending(false)
      return
    }

    if (payNow && order.payNow) setHandingOver({ total: order.total, token: order.payToken })
    clearBag()
    if (payNow && order.payNow) {
      // Straight on to Paystack for the total they were shown. If that can't start, the payment page explains and
      // offers the Pay button (the order is placed either way).
      try {
        const { url } = await api<{ url: string }>(`/pay/${order.payToken}/start`, { method: 'POST', body: { email: details.customer.email, expected: order.total } })
        window.location.assign(url)
      } catch {
        navigate(`/pay/${order.payToken}`)
      }
      return
    }
    setPlaced({ reference: order.reference, name: details.customer.name, phone: details.customer.phone, email: details.customer.email, deliveryKnown: option !== null })
    setSending(false)
    window.scrollTo(0, 0)
  }

  return (
    <>
      <PageHeader crumbs={[{ label: 'Bag', to: '/bag' }, { label: 'Checkout' }]} title="Checkout" />
      <div className={`${container} grid gap-12 ${pageBottom} lg:grid-cols-[1fr_22rem] lg:gap-16`}>
        <form onSubmit={submit} className="grid max-w-2xl content-start gap-10">
          {unavailable > 0 && (
            <p role="status" className="bg-shelf px-4 py-3 text-ui">
              {unavailable === 1 ? 'One piece in your bag is' : `${unavailable} pieces in your bag are`} no longer available in the colour you chose and won’t be ordered.
            </p>
          )}
          <Fieldset legend="Your details">
            <Field name="name" label="Full name" autoComplete="name" required error={fieldErrors.name} />
            <Field name="phone" label="Phone or WhatsApp number" type="tel" autoComplete="tel" required hint="We’ll contact you here to confirm your order." error={fieldErrors.phone} />
            <Field
              name="email"
              label={payNow ? 'Email' : 'Email (optional)'}
              type="email"
              autoComplete="email"
              required={payNow}
              hint={payNow ? 'For your receipt.' : 'For a copy of your order.'}
              error={fieldErrors.email}
            />
          </Fieldset>

          <Fieldset legend="Delivery">
            <Field name="address" label="Address" autoComplete="street-address" required error={fieldErrors.address} />
            <div className="grid gap-6 sm:grid-cols-2">
              <Field name="city" label="Town or city" autoComplete="address-level2" required error={fieldErrors.city} />
              <Field name="country" label="Country" autoComplete="country-name" defaultValue="Nigeria" error={fieldErrors.country} />
            </div>
            {askDelivery && (
              <DeliveryChoice
                options={deliveryOptions}
                value={choice}
                onChange={(v) => {
                  setChoice(v)
                  clearError('deliveryOption')
                }}
                error={fieldErrors.deliveryOption}
              />
            )}
            {hasAsoEbi && (
              <div>
                <label htmlFor="eventDate" className={fieldLabel}>
                  Event date
                </label>
                <Suspense fallback={<div className={`${fieldInput} text-muted`}>Choose the date of your event</div>}>
                  <DatePicker
                    id="eventDate"
                    name="eventDate"
                    value={eventDate}
                    onChange={setEventDate}
                    placeholder="Choose the date of your event"
                    aria-describedby="eventDate-hint"
                    className={fieldInput}
                  />
                </Suspense>
                <span id="eventDate-hint" className={`${fieldHint} block`}>
                  {fieldErrors.eventDate ?? 'So we can plan the weaving for your party.'}
                </span>
              </div>
            )}
            <label className="block">
              <span className={fieldLabel}>Anything else we should know? (optional)</span>
              <textarea name="notes" rows={4} className={`${fieldInput} resize-y`} />
            </label>
          </Fieldset>

          <div>
            {error && (
              <p role="alert" className="mb-4 bg-shelf px-4 py-3 text-ui">
                {error}
              </p>
            )}
            <button type="submit" disabled={sending} className={`${primaryButton} w-full sm:w-auto`}>
              {!apiConfigured ? 'Send order on WhatsApp' : payNow ? (sending ? 'Taking you to payment…' : `Pay ${formatPrice(total, 'NGN')}`) : sending ? 'Placing your order…' : 'Place order'}
            </button>
            <p className="mt-4 max-w-md text-sm/relaxed text-muted">
              {payNow
                ? `You’ll pay securely through Paystack by card, bank transfer or USSD${currency !== 'NGN' ? ', in naira' : ''}. We start weaving as soon as it’s paid.`
                : option
                  ? 'We’ll contact you to confirm your order, then send you a secure link to pay.'
                  : askDelivery && choice === null
                    ? 'Choose where we’re delivering to above to see your total and how you’ll pay.'
                    : // Only orders without a set delivery price (outside Lagos or the areas listed) are placed without paying (the client asked for this to say so)
                      `${askDelivery ? 'For delivery outside Lagos (or outside the areas above), no' : 'No'} payment is taken now. We’ll message you the delivery cost on WhatsApp, then send you a secure link to pay online.`}
            </p>
            <p className="mt-2 max-w-md text-sm/relaxed text-muted">
              By placing your order you agree to our{' '}
              <Link to="/help/terms" className="underline underline-offset-2 hover:text-ink">
                terms of sale
              </Link>{' '}
              and{' '}
              <Link to="/help/privacy" className="underline underline-offset-2 hover:text-ink">
                privacy policy
              </Link>
              .
            </p>
          </div>
        </form>

        <aside aria-labelledby="summary-title" className="self-start bg-shelf p-6 lg:sticky lg:top-28 lg:p-8">
          <h2 id="summary-title" className="font-display text-2xl font-normal tracking-[-0.02em]">
            Your order
          </h2>
          <ul className="mt-6 divide-y divide-seam border-y border-seam text-ui">
            {lines.map((l) => (
              <li key={l.key} className="flex justify-between gap-4 py-3">
                <span>
                  {l.product.name}
                  <span className="block text-sm text-muted">
                    {l.colour} · {l.quantity} {l.product.priceNote === 'per guest' ? 'guests' : l.quantity === 1 ? 'piece' : 'pieces'}
                    {stockNote(l.product, l.quantity) && ` · ${stockNote(l.product, l.quantity)}`}
                  </span>
                </span>
                <span className="shrink-0 tabular-nums">{formatPrice(l.product.price * l.quantity, currency)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-4 space-y-2 text-ui">
            <div className="flex justify-between gap-4 font-medium">
              <dt>Subtotal</dt>
              <dd className="tabular-nums">{formatPrice(subtotal, currency)}</dd>
            </div>
            {option ? (
              <>
                <div className="flex justify-between gap-4">
                  <dt>Delivery</dt>
                  <dd className="tabular-nums">{option.fee === 0 ? 'Free' : formatPrice(option.fee, currency)}</dd>
                </div>
                <div className="flex justify-between gap-4 border-t border-seam pt-3 text-base font-medium">
                  <dt>Total</dt>
                  <dd className="tabular-nums">{formatPrice(total, currency)}</dd>
                </div>
              </>
            ) : (
              <div className="flex justify-between gap-4 text-muted">
                <dt>Delivery</dt>
                <dd>{askDelivery && choice === null ? 'Choose below' : 'To be confirmed'}</dd>
              </div>
            )}
          </dl>
          {choice === QUOTE && <p className="mt-4 border-t border-seam pt-4 text-sm/relaxed">Delivery isn’t included yet. We’ll message you the cost before you pay.</p>}
          <Link to="/bag" className={`mt-6 inline-block text-sm ${textLink}`}>
            Edit bag
          </Link>
        </aside>
      </div>
    </>
  )
}

/** The shop's set delivery prices, plus "somewhere else" for a quote. */
function DeliveryChoice({ options, value, onChange, error }: { options: { name: string; fee: number }[]; value: string | null; onChange: (v: string) => void; error?: string }) {
  const { whatsappLink } = useStorefront()
  return (
    <ChoiceRows
      id="delivery-choice"
      label="Where are we delivering to?"
      value={value}
      onChange={onChange}
      error={error}
      hint={
        value === QUOTE ? (
          <>
            You can still place your order: delivery isn’t included in your total yet. We’ll message you the delivery cost on WhatsApp, then send you a link
            to pay. Questions first?{' '}
            <a href={whatsappLink('Hello, I’d like to know the delivery cost to my address.')} target="_blank" rel="noreferrer" className={textLink}>
              Chat with us on WhatsApp
            </a>
            .
          </>
        ) : (
          'Pick the one that matches your address.'
        )
      }
      choices={[
        ...options.map((o) => ({ value: o.name, label: o.name, aside: <span className="tabular-nums">{o.fee === 0 ? 'Free' : formatPrice(o.fee, 'NGN')}</span> })),
        { value: QUOTE, label: 'Somewhere else (outside Lagos or these areas)', aside: <span className="text-muted">Cost to be confirmed</span> },
      ]}
    />
  )
}

function Fieldset({ legend, children }: { legend: string; children: ReactNode }) {
  return (
    <fieldset className="grid gap-6">
      <legend className="mb-6 font-display text-2xl font-normal tracking-[-0.02em]">{legend}</legend>
      {children}
    </fieldset>
  )
}

function Field({
  name,
  label,
  hint,
  error,
  ...input
}: { name: string; label: string; hint?: string; error?: string } & Omit<ComponentProps<'input'>, 'name'>) {
  const describedBy = error ? `${name}-error` : hint ? `${name}-hint` : undefined
  return (
    <label className="block">
      <span className={fieldLabel}>{label}</span>
      <input name={name} aria-invalid={error ? true : undefined} aria-describedby={describedBy} className={`${fieldInput} ${error ? 'border-ink' : ''}`} {...input} />
      {error ? (
        <span id={`${name}-error`} className="mt-1 block text-sm font-medium">
          {error}
        </span>
      ) : (
        hint && (
          <span id={`${name}-hint`} className={`${fieldHint} block`}>
            {hint}
          </span>
        )
      )}
    </label>
  )
}

function Confirmation({ placed }: { placed: Placed }) {
  const { whatsappLink } = useStorefront()
  return (
    <>
      <PageHeader crumbs={[{ label: 'Order placed' }]} title="Thank you, your order is in" />
      <div className={`${container} ${pageBottom}`}>
        <p className="text-sm text-muted">Order reference</p>
        <p className="mt-1 font-display text-3xl tracking-[-0.02em] tabular-nums">{placed.reference}</p>
        <div className="mt-8 max-w-xl space-y-4 text-base/relaxed">
          <p>
            We’ll contact you on <strong className="font-medium">{placed.phone}</strong> to confirm the details{placed.deliveryKnown ? '' : ' and the delivery cost'}.
            Then we’ll send you a secure link to pay online by card, bank transfer or USSD, and we start weaving once you’ve paid.
          </p>
          {placed.email && <p>We’re also emailing a copy to {placed.email}.</p>}
        </div>
        {!placed.deliveryKnown && (
          <p className="mt-8 max-w-xl border-l-2 border-brass bg-shelf px-4 py-3 text-ui/relaxed">
            <strong className="font-medium">Delivery cost: to be confirmed.</strong> It isn’t included in your order yet. We’ll message you the cost on WhatsApp before you pay anything.
          </p>
        )}
        <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">
          <Link to="/shop" className={primaryButton}>
            Continue shopping
          </Link>
          <a href={whatsappLink(`Hello, I just placed order ${placed.reference}.`)} target="_blank" rel="noreferrer" className={`text-sm ${textLink} ${focus}`}>
            Questions? Chat on WhatsApp
          </a>
        </div>
      </div>
    </>
  )
}

/** The moment between placing the order and Paystack's page opening (a second or two). */
function HandingOver({ total }: { total: number }) {
  return (
    <div className={`${container} ${pageBottom} flex min-h-[60svh] flex-col items-center justify-center text-center`} role="status" aria-live="polite">
      <span aria-hidden="true" className="size-8 animate-spin rounded-full border-2 border-seam border-t-wine-deep motion-reduce:animate-none" />
      <p className="mt-6 font-display text-2xl tracking-[-0.02em]">Your order is placed</p>
      <p className="mt-2 text-muted">Taking you to Paystack to pay {formatPrice(total, 'NGN')}…</p>
    </div>
  )
}
