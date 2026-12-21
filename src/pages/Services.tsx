import { lazy, Suspense, useState, type ComponentProps, type FormEvent } from 'react'
import { Link } from 'react-router'
import { ChoiceRows } from '../components/ChoiceRows'
import { container, fieldHint, fieldInput, fieldLabel, pageBottom, primaryButton, sectionTitle, sectionY, textLink } from '../components/layout'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/Select'
import { PageBanner } from '../components/ui'
import { api, ApiError, apiConfigured, errorText } from '../lib/api'
import { newRequestKey } from '../lib/requestKey'
import { useStorefront, type Service } from '../state/storefront'

// The calendar downloads only when this page opens
const DatePicker = lazy(() => import('../components/DatePicker').then((m) => ({ default: m.DatePicker })))

const times = [
  { value: 'morning', label: 'Morning' },
  { value: 'afternoon', label: 'Afternoon' },
  { value: 'evening', label: 'Evening' },
] as const
const places = [
  { value: 'showroom', label: 'At the showroom' },
  { value: 'call', label: 'Phone or WhatsApp call' },
  { value: 'video', label: 'Video call' },
] as const

/**
 * /services: the shop's services (sewing, colour consultations; edited in the admin) and a form to book one
 * (POST /bookings). The team confirms a time with the customer on WhatsApp. Without the API, the form opens WhatsApp.
 */
export function ServicesPage() {
  const { services, whatsappLink, loading } = useStorefront()
  const [service, setService] = useState<string | null>(null)

  const choose = (name: string) => {
    setService(name)
    document.getElementById('book')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <>
      <PageBanner
        eyebrow="Consultations"
        title="Sewing and Consultations"
        subline="Have your aṣọ-òkè sewn into the outfit you want, or talk your colours through with our team."
        photo="services-banner"
        brief="Folded mustard aṣọ-òkè with wine and cream stripes beside a length of plain wine cloth"
        focal="object-center"
      />

      <section aria-labelledby="offer-title" className={`${container} ${sectionY}`}>
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-5">
            <h2 id="offer-title" className={sectionTitle}>
              What We Offer
            </h2>
            <p className="mt-4 max-w-md text-ui/relaxed">
              Every booking is with a person on our team. Tell us what you need and when suits you, and we’ll confirm a time on WhatsApp.
            </p>
            {loading ? (
              <div aria-busy="true" className="mt-8 h-48" />
            ) : services.length === 0 ? (
              <p className="mt-8 text-ui/relaxed">
                <a href={whatsappLink('Hello, I’d like to ask about sewing or a consultation.')} target="_blank" rel="noreferrer" className={textLink}>
                  Chat with us on WhatsApp
                </a>{' '}
                about sewing or a consultation.
              </p>
            ) : (
              <ul className="mt-8 divide-y divide-seam border-y border-seam">
                {services.map((s) => (
                  <li key={s.name} className="py-6" data-reveal>
                    <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                      <h3 className="font-display text-2xl font-normal tracking-[-0.02em]">{s.name}</h3>
                      {s.price && <p className="text-ui tabular-nums">{s.price}</p>}
                    </div>
                    {s.description && <p className="mt-2 max-w-md text-ui/relaxed text-muted">{s.description}</p>}
                    <button type="button" onClick={() => choose(s.name)} className={`mt-4 cursor-pointer text-sm ${textLink}`}>
                      Book {s.name.toLowerCase()}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {services.length > 0 && (
            <div id="book" className="scroll-mt-28 lg:col-span-6 lg:col-start-7">
              <h2 className={sectionTitle}>Book an Appointment</h2>
              <div className="mt-8">
                <BookingForm services={services} service={service} onService={setService} />
              </div>
            </div>
          )}
        </div>
      </section>

      <section className={`${container} ${pageBottom}`}>
        <div className="border-t border-seam pt-10 text-ui/relaxed">
          <p>
            Rather talk now?{' '}
            <a href={whatsappLink('Hello, I’d like to ask about sewing or a consultation.')} target="_blank" rel="noreferrer" className={textLink}>
              Chat with us on WhatsApp
            </a>
            . Already know what you want? <Link to="/shop" className={textLink}>Shop the collection</Link>.
          </p>
        </div>
      </section>
    </>
  )
}

function BookingForm({ services, service, onService }: { services: Service[]; service: string | null; onService: (name: string) => void }) {
  const { whatsappLink } = useStorefront()
  const [date, setDate] = useState('')
  const [eventDate, setEventDate] = useState('')
  const [time, setTime] = useState('')
  const [place, setPlace] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const clearError = (key: string) => setFieldErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) => k !== key)))
  const [sent, setSent] = useState<{ name: string; phone: string } | null>(null)
  // One key per booking: pressing Send twice (or a retry) books once
  const [clientKey, setClientKey] = useState(newRequestKey)

  if (sent) {
    return (
      <div role="status" className="bg-shelf px-6 py-7 text-ui/relaxed">
        <p className="font-medium">Thank you, {sent.name}. Your request is with us.</p>
        <p className="mt-2">We’ll contact you on {sent.phone} to confirm a time.</p>
        <button
          type="button"
          onClick={() => {
            setSent(null)
            setClientKey(newRequestKey())
          }}
          className={`mt-5 cursor-pointer text-sm ${textLink}`}
        >
          Book something else
        </button>
      </div>
    )
  }

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (sending) return
    const f = new FormData(e.currentTarget)
    const value = (k: string) => String(f.get(k) ?? '').trim()
    // The choices aren't native fields, so they're checked here
    const missing: Record<string, string> = {}
    if (!service) missing.service = 'Choose a service.'
    if (!date) missing.date = 'Choose a day.'
    if (!time) missing.time = 'Choose a time of day.'
    if (!place) missing.place = 'Choose how you’d like to meet.'
    if (Object.keys(missing).length) {
      setFieldErrors(missing)
      return
    }
    const body = { service, name: value('name'), phone: value('phone'), email: value('email'), date, time, place, eventDate, notes: value('notes'), clientKey }

    if (!apiConfigured) {
      const text = [
        `Hello Asòòkè Palace, I’d like to book: ${service}`,
        `Day: ${date}, ${time}`,
        `Where: ${places.find((p) => p.value === place)?.label}`,
        ...(eventDate ? [`Event date: ${eventDate}`] : []),
        ...(body.notes ? [`Notes: ${body.notes}`] : []),
        '',
        `${body.name} (${body.phone})`,
      ].join('\n')
      window.open(whatsappLink(text), '_blank', 'noopener')
      return
    }

    setSending(true)
    setError(null)
    setFieldErrors({})
    try {
      await api('/bookings', { method: 'POST', body })
      setSent({ name: body.name.split(' ')[0], phone: body.phone })
    } catch (err) {
      const fields = err instanceof ApiError ? (err.fields ?? []) : []
      setFieldErrors(Object.fromEntries(fields.map((x) => [x.field, x.message])))
      setError(errorText(err))
    } finally {
      setSending(false)
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-6">
      <ChoiceRows
        id="service"
        label="What would you like to book?"
        value={service}
        onChange={(v) => {
          onService(v)
          clearError('service')
        }}
        error={fieldErrors.service}
        choices={services.map((s) => ({ value: s.name, label: s.name, aside: s.price ? <span className="text-sm text-muted">{s.price}</span> : undefined }))}
      />

      <div className="grid gap-6 sm:grid-cols-2">
        <Field name="name" label="Full name" autoComplete="name" required error={fieldErrors.name} />
        <Field name="phone" label="Phone or WhatsApp number" type="tel" autoComplete="tel" required error={fieldErrors.phone} />
      </div>
      <Field name="email" label="Email (optional)" type="email" autoComplete="email" hint="For a copy of your booking." error={fieldErrors.email} />

      <div className="grid gap-6 sm:grid-cols-[3fr_2fr]">
        <div>
          <label htmlFor="booking-date" className={fieldLabel}>
            Preferred day
          </label>
          <Suspense fallback={<div className={`${fieldInput} text-muted`}>Choose a day</div>}>
            <DatePicker id="booking-date" value={date} onChange={(d) => (setDate(d), clearError('date'))} placeholder="Choose a day" className={fieldInput} />
          </Suspense>
          {fieldErrors.date && <span className="mt-1 block text-sm font-medium">{fieldErrors.date}</span>}
        </div>
        <div>
          <span id="booking-time-label" className={fieldLabel}>
            Time of day
          </span>
          <Select value={time} onValueChange={(t) => (setTime(t), clearError('time'))}>
            <SelectTrigger aria-labelledby="booking-time-label" className={`${fieldInput} justify-between font-normal ${time ? '' : 'text-muted'}`}>
              <SelectValue placeholder="Choose a time" />
            </SelectTrigger>
            <SelectContent>
              {times.map((t) => (
                <SelectItem key={t.value} value={t.value}>
                  {t.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {fieldErrors.time && <span className="mt-1 block text-sm font-medium">{fieldErrors.time}</span>}
        </div>
      </div>

      <ChoiceRows
        id="place"
        label="How would you like to meet?"
        value={place}
        onChange={(v) => (setPlace(v), clearError('place'))}
        error={fieldErrors.place}
        choices={places.map((p) => ({ value: p.value, label: p.label }))}
      />

      <div>
        <label htmlFor="booking-event" className={fieldLabel}>
          Event date (optional)
        </label>
        <Suspense fallback={<div className={`${fieldInput} text-muted`}>If you’re dressing for an event</div>}>
          <DatePicker id="booking-event" value={eventDate} onChange={setEventDate} placeholder="If you’re dressing for an event" aria-describedby="booking-event-hint" className={fieldInput} />
        </Suspense>
        <span id="booking-event-hint" className={`${fieldHint} block`}>
          So we can plan the weaving and sewing in time.
        </span>
      </div>

      <label className="block">
        <span className={fieldLabel}>Anything we should know? (optional)</span>
        <textarea name="notes" rows={4} placeholder="The style you want, colours you have in mind, how many people…" className={`${fieldInput} resize-y`} />
      </label>

      <div>
        {error && (
          <p role="alert" className="mb-4 bg-shelf px-4 py-3 text-ui">
            {error}
          </p>
        )}
        <button type="submit" disabled={sending} className={`${primaryButton} w-full sm:w-auto`}>
          {!apiConfigured ? 'Send on WhatsApp' : sending ? 'Sending…' : 'Request booking'}
        </button>
        <p className="mt-4 max-w-md text-sm/relaxed text-muted">Nothing to pay now. We’ll confirm the time and any cost with you first.</p>
      </div>
    </form>
  )
}

function Field({ name, label, hint, error, ...input }: { name: string; label: string; hint?: string; error?: string } & Omit<ComponentProps<'input'>, 'name'>) {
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
