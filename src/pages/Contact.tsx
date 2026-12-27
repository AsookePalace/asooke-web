import { useState } from 'react'
import { container, focus, pageBottom, sectionY, textLink } from '../components/layout'
import { PageBanner, PhotoStrip } from '../components/ui'
import { directionsLink, formatPhone, mapEmbedUrl } from '../data/site'
import { api, apiConfigured, errorText } from '../lib/api'
import { useStorefront } from '../state/storefront'

/** The contact field takes an email address (name@gmail.com) or a phone number; a plain name like "Biola" can't be replied to. Same rule as the API. */
const replyAddressOk = (v: string) =>
  /^[^\s@]+@[^\s@]+\.[^\s@.]{2,}$/.test(v) || (/^[+\d][\d\s()-]+$/.test(v) && v.replace(/\D/g, '').length >= 7)
const contactError = 'Enter a full email address (like name@gmail.com) or a WhatsApp number.'

// Soft filled fields, no borders
const field = 'block w-full bg-shelf px-4 py-3 text-field placeholder:text-muted focus:bg-seam/60 focus:outline-none focus-visible:outline-2 focus-visible:outline-ink'

/** Contact form: sends the message to the team (POST /messages), or opens WhatsApp when the API isn't connected. */
function ContactForm() {
  const { whatsappLink } = useStorefront()
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [contactInvalid, setContactInvalid] = useState(false)

  if (sentTo) {
    return (
      <div role="status" className="bg-shelf px-5 py-6 text-ui/relaxed">
        <p>Thank you, {sentTo}. Your message is with us and we’ll reply within one working day.</p>
        <button type="button" onClick={() => setSentTo(null)} className={`mt-4 cursor-pointer ${textLink}`}>
          Send another message
        </button>
      </div>
    )
  }

  return (
    <form
      className="space-y-3"
      onSubmit={async (e) => {
        e.preventDefault()
        const data = new FormData(e.currentTarget)
        const body = { name: String(data.get('name') ?? '').trim(), contact: String(data.get('contact') ?? '').trim(), message: String(data.get('message') ?? '').trim() }
        if (!replyAddressOk(body.contact)) {
          setContactInvalid(true)
          ;(e.currentTarget.elements.namedItem('contact') as HTMLInputElement | null)?.focus()
          return
        }
        if (!apiConfigured) {
          window.open(whatsappLink(`${body.message}\n\n${body.name} (${body.contact})`), '_blank', 'noopener')
          return
        }
        setSending(true)
        setError(null)
        try {
          await api('/messages', { method: 'POST', body })
          setSentTo(body.name.split(' ')[0])
        } catch (err) {
          setError(errorText(err))
        } finally {
          setSending(false)
        }
      }}
    >
      <label className="block">
        <span className="sr-only">Name</span>
        <input name="name" required autoComplete="name" placeholder="Name" className={field} />
      </label>
      <label className="block">
        <span className="sr-only">Email or WhatsApp number</span>
        <input
          name="contact"
          required
          autoComplete="email"
          placeholder="Email or WhatsApp number"
          aria-invalid={contactInvalid || undefined}
          aria-describedby={contactInvalid ? 'contact-error' : undefined}
          onChange={() => contactInvalid && setContactInvalid(false)}
          className={field}
        />
        {contactInvalid && (
          <span id="contact-error" className="mt-1.5 block text-sm font-medium">
            {contactError}
          </span>
        )}
      </label>
      <label className="block">
        <span className="sr-only">Message</span>
        <textarea name="message" required rows={5} placeholder="Type your message" className={`${field} resize-y`} />
      </label>
      {error && (
        <p role="alert" className="pt-2 text-sm font-medium">
          {error}
        </p>
      )}
      <div className="flex justify-end pt-5">
        <button type="submit" disabled={sending} className={`cursor-pointer bg-ink px-7 py-3.5 text-sm font-medium text-paper transition-colors hover:bg-ink/85 ${focus}`}>
          {sending ? 'Sending…' : 'Send message'}
        </button>
      </div>
    </form>
  )
}

const strip = [
  { key: 'contact-1', brief: 'Folded wine and mustard aṣọ-òkè on a marble shop counter' },
  { key: 'contact-2', brief: 'Green, red and cream chevron aṣọ-òkè with a fringed ipele' },
  { key: 'contact-3', brief: 'Navy, green and gold patterned aṣọ-òkè set' },
  { key: 'contact-4', brief: 'Close-up of a gold-tasselled fringe on blue aṣọ-òkè' },
]

/** /contact: a quiet block (intro, compact form, details) above a full-width strip of four photos. */
export function ContactPage() {
  const { site, whatsappLink } = useStorefront()
  const phone = site.whatsappNumber ? formatPhone(site.whatsappNumber) : '+234 000 000 0000'

  return (
    <>
      <PageBanner
        eyebrow="Contact"
        title="Get in touch"
        subline="Questions, orders and aso ebi plans. We reply within a day."
        photo="contact-banner"
        brief="Someone holding up a length of burnt-orange and gold hand-woven aṣọ-òkè by its corners"
        focal="object-top"
      />

      <section className={`${container} ${sectionY}`}>
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-10">
          <h2 className="text-sm font-medium lg:col-span-3">Write to us</h2>

          <div className="lg:col-span-5 lg:col-start-5">
            <p className="text-ui/relaxed text-ink">
              Ask us anything: a piece you’ve seen, a colour you have in mind, or aso ebi for your whole party. Tell us your event date
              and we’ll help you plan it.
            </p>
            <p className="mt-4 text-ui/relaxed text-ink">We’ll get back to you within a day.</p>
            <div className="mt-8">
              <ContactForm />
            </div>
          </div>

          <address className="space-y-1 text-sm/relaxed not-italic lg:col-span-3 lg:col-start-10">
            {site.email && (
              <a href={`mailto:${site.email}`} className={`block hover:underline ${focus}`}>
                {site.email}
              </a>
            )}
            <a href={whatsappLink('Hello, Asòòkè Palace.')} target="_blank" rel="noreferrer" className={`block hover:underline ${focus}`}>
              {phone} (WhatsApp)
            </a>
            <p className="pt-4">{site.showroomAddress || 'Showroom by appointment'}</p>
            <p className="text-muted">{site.hours}</p>
          </address>
        </div>
      </section>

      {/* Map: where to find the showroom */}
      <section aria-labelledby="visit-title" className={`${container} ${pageBottom}`}>
        <div className="grid gap-8 border-t border-seam pt-12 lg:grid-cols-12 lg:gap-10 lg:pt-16">
          <div className="lg:col-span-3">
            <h2 id="visit-title" className="text-sm font-medium">
              Visit us
            </h2>
            <p className="mt-4 text-ui/relaxed">{site.showroomAddress || 'Showroom visits by appointment. We’ll share the exact address when you book.'}</p>
            <p className="mt-2 text-sm text-muted">{site.hours}</p>
            <a
              href={site.showroomAddress ? directionsLink(site.mapQuery) : whatsappLink('Hello, I’d like to book a showroom visit.')}
              target="_blank"
              rel="noreferrer"
              className={`mt-5 inline-block text-sm ${textLink}`}
            >
              {site.showroomAddress ? 'Get directions' : 'Book a visit'}
            </a>
          </div>
          <div className="lg:col-span-8 lg:col-start-5">
            <iframe
              title="Map showing where to find Asòòkè Palace"
              src={site.showroomAddress ? mapEmbedUrl(site.mapQuery, 16) : mapEmbedUrl(site.mapQuery)}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="block h-80 w-full border-0 bg-shelf grayscale lg:h-[26rem]"
            />
          </div>
        </div>
      </section>

      <PhotoStrip photos={strip} />
    </>
  )
}
