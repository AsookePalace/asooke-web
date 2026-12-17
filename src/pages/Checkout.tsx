import { lazy, Suspense, useState, type ComponentProps, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router'
import { container, fieldHint, fieldInput, fieldLabel, focus, pageBottom, primaryButton, textLink } from '../components/layout'
import { PageHeader } from '../components/ui'
import { formatPrice } from '../data/catalog'
import { newRequestKey } from '../lib/requestKey'
import { api, ApiError, apiConfigured, errorText } from '../lib/api'
import { useShop } from '../state/shop'
import { useStorefront } from '../state/storefront'
import { useBagLines } from '../state/useBagLines'

// The calendar is only needed for aso ebi orders, so it downloads only then.
const DatePicker = lazy(() => import('../components/DatePicker').then((m) => ({ default: m.DatePicker })))

type Placed = { reference: string; name: string; phone: string; email: string }

/**
 * /checkout: the customer's details, then the order goes to the team (POST /orders). There's no online payment yet:
 * the team confirms each order, the delivery cost and payment with the customer. Without the API, the order is sent
 * on WhatsApp instead.
 */
export function CheckoutPage() {
  const { currency, clearBag } = useShop()
  const { site, whatsappLink, loading } = useStorefront()
  const { lines, subtotal, hasAsoEbi, unavailable } = useBagLines()
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [placed, setPlaced] = useState<Placed | null>(null)
  const [eventDate, setEventDate] = useState('')
  // One key per checkout: if "Place order" is pressed twice or the connection retries, the shop makes one order
  const [clientKey] = useState(newRequestKey)

  if (placed) return <Confirmation placed={placed} />
  if (loading) return <div aria-busy="true" className="min-h-[70svh]" />

  if (lines.length === 0) {
    return (
      <>
        <PageHeader crumbs={[{ label: 'Bag', to: '/bag' }, { label: 'Checkout' }]} title="Checkout" />
        <div className={`${container} ${pageBottom}`}>
          <p className="text-lg">Your bag is empty.</p>
          <Link to="/shop" className={`${primaryButton} mt-8`}>
            Shop the collection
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

    // Not connected to the API yet: send the order as a WhatsApp message instead
    if (!apiConfigured) {
      const text = [
        `Hello Asòòkè Palace, I’d like to order:`,
        ...lines.map((l) => `• ${l.product.name} (${l.colour}) × ${l.quantity}`),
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
    try {
      const result = await api<{ reference: string }>('/orders', {
        method: 'POST',
        body: { ...details, clientKey, items: lines.map((l) => ({ productId: l.product.id, colour: l.colour, quantity: l.quantity })) },
      })
      setPlaced({ reference: result.reference, name: details.customer.name, phone: details.customer.phone, email: details.customer.email })
      clearBag()
      window.scrollTo(0, 0)
    } catch (err) {
      const fields = err instanceof ApiError ? (err.fields ?? []) : []
      setFieldErrors(Object.fromEntries(fields.filter((x) => !x.field.startsWith('items')).map((x) => [x.field.split('.').at(-1) ?? x.field, x.message])))
      // A problem with the bag itself has no field on this form: point to the bag instead
      setError(fields.some((x) => x.field.startsWith('items')) ? 'Something in your bag needs changing. Go back to your bag and check the quantities.' : errorText(err))
    } finally {
      setSending(false)
    }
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
            <Field name="email" label="Email (optional)" type="email" autoComplete="email" hint="For a copy of your order." error={fieldErrors.email} />
          </Fieldset>

          <Fieldset legend="Delivery">
            <Field name="address" label="Address" autoComplete="street-address" required error={fieldErrors.address} />
            <div className="grid gap-6 sm:grid-cols-2">
              <Field name="city" label="Town or city" autoComplete="address-level2" required error={fieldErrors.city} />
              <Field name="country" label="Country" autoComplete="country-name" defaultValue="Nigeria" error={fieldErrors.country} />
            </div>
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
              {apiConfigured ? (sending ? 'Placing your order…' : 'Place order') : 'Send order on WhatsApp'}
            </button>
            <p className="mt-4 max-w-md text-sm/relaxed text-muted">
              No payment is taken now. We’ll contact you to confirm your order and the delivery cost, then send you a secure link to pay online.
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
            <div className="flex justify-between gap-4 text-muted">
              <dt>Delivery</dt>
              <dd>Confirmed with you</dd>
            </div>
          </dl>
          <Link to="/bag" className={`mt-6 inline-block text-sm ${textLink}`}>
            Edit bag
          </Link>
        </aside>
      </div>
    </>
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
            Every piece is woven to order, so we’ll contact you on <strong className="font-medium">{placed.phone}</strong> to confirm the details and the delivery cost.
            Then we’ll send you a secure link to pay online by card, bank transfer or USSD, and we start weaving once you’ve paid.
          </p>
          {placed.email && <p>We’re also emailing a copy to {placed.email}.</p>}
        </div>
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
