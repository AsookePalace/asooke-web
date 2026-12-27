// Client contact details. Fill these in before launch; links and the showroom card fall back gracefully while they're empty.
export const site = {
  /** Main line for calls and WhatsApp, international format without + or spaces, e.g. 2348012345678 */
  whatsappNumber: '',
  /** Separate WhatsApp line for aso ebi orders, same format. Leave empty to use the main number. */
  asoEbiWhatsappNumber: '',
  email: '',
  /** Showroom street address. While empty, the site says visits are by appointment. */
  showroomAddress: '',
  /** What the contact page map shows. PLACEHOLDER: set to the showroom address (or business name) before launch. */
  mapQuery: 'Lagos, Nigeria',
  showroom: 'Showroom visits by appointment',
  hours: 'Monday – Saturday | 9:00 AM – 6:00 PM (WAT)',
}

/** WhatsApp chat link with a pre-filled message. Without a number set, WhatsApp asks who to send it to. */
export const whatsappLink = (message: string, number = site.whatsappNumber) =>
  `https://wa.me/${number}?text=${encodeURIComponent(message)}`

/** "+234 801 234 5678" style display for a stored number */
export const formatPhone = (n: string) => (n.startsWith('234') ? `+234 ${n.slice(3, 6)} ${n.slice(6, 9)} ${n.slice(9)}` : `+${n}`)

/** Google Maps embed URL for an address or place name */
export const mapEmbedUrl = (query: string, zoom = 13) => `https://www.google.com/maps?q=${encodeURIComponent(query)}&z=${zoom}&output=embed`

export const directionsLink = (address: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`
