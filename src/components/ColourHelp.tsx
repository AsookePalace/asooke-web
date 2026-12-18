import { useStorefront } from '../state/storefront'
import { ChatIcon } from './icons'
import { focus, textLink } from './layout'

/**
 * "Need help choosing your colours?": opens WhatsApp to the team (the aso ebi line for aso ebi) with the piece and
 * colour filled in, so choosing colours for an event can be talked through with a person (the client asked for
 * the website not to feel robotic). `compact` is the one-line version for the bag.
 */
export function ColourHelp({ productName, colour, asoEbi = false, compact = false }: { productName?: string; colour?: string; asoEbi?: boolean; compact?: boolean }) {
  const { site, whatsappLink } = useStorefront()
  const number = asoEbi && site.asoEbiWhatsappNumber ? site.asoEbiWhatsappNumber : site.whatsappNumber
  const message = productName
    ? `Hello, I need help choosing colours for the ${productName}${asoEbi ? ' for my event' : ''}. I’m looking at ${colour?.toLowerCase()}.`
    : `Hello, I need help choosing colours for my order${asoEbi ? ' and my event' : ''}.`
  const link = (
    <a href={whatsappLink(message, number)} target="_blank" rel="noreferrer" className={`font-medium text-ink ${textLink} ${focus}`}>
      Chat with our team
    </a>
  )

  if (compact) {
    return (
      <p className="text-sm/relaxed text-muted">
        Need help choosing your colours? {link}.
      </p>
    )
  }
  return (
    <div className="mt-5 flex gap-3.5 border-l-2 border-brass bg-shelf px-4 py-4">
      <ChatIcon className="mt-0.5 size-5 shrink-0 text-cloth-wine" />
      <div className="text-sm/relaxed">
        <p className="font-medium">Need help choosing your colours?</p>
        <p className="mt-1 text-muted">
          {asoEbi ? 'Tell us about your event and your guests' : 'Tell us about your event'}, and our team will help you match colours on WhatsApp. We also weave
          other colours on request.
        </p>
        <p className="mt-2">{link}</p>
      </div>
    </div>
  )
}
