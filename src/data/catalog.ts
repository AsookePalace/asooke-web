// The catalogue's fixed lists (types, colours) and the starting categories. Products and categories come from the
// API (VITE_API_URL) and are managed in the admin; there are no built-in products. Types and colours here must match
// the API's (asooke-api/src/config/catalog.ts). The starting categories are only used when there's no API.

export type Currency = 'NGN' | 'GBP' | 'USD'

// Placeholder exchange rates (naira per unit). Replace with live rates or Shopify Markets.
const nairaPer: Record<Currency, number> = { NGN: 1, GBP: 2050, USD: 1550 }

export const formatPrice = (naira: number, currency: Currency) =>
  new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency,
    maximumFractionDigits: currency === 'NGN' ? 0 : 2,
  }).format(naira / nairaPer[currency])

/** A category's web address part, e.g. "gele" in /shop/gele. Categories are added in the admin. */
export type CategorySlug = string

/** The one category built into the shop: per-guest pricing and the homepage's aso ebi links rely on it. */
export const asoEbiCategory = 'aso-ebi'

export type Category = {
  slug: CategorySlug
  name: string
  intro: string
  /** The homepage tile photo, uploaded in the admin */
  image?: string | null
  /** What the tile photo should show; the placeholder's caption and the photo's alt text */
  brief: string
}

/** The categories the shop started with, used when the website isn't connected to the API. */
export const starterCategories: Category[] = [
  { slug: 'gele', name: 'Gele', intro: 'Head ties woven stiff enough to hold a tall, sculpted shape all day.', brief: 'Model in a tied alaari gele, head and shoulders' },
  { slug: 'ipele', name: 'Ipele', intro: 'Shoulder pieces to drape over a buba, or pair with a matching gele.', brief: 'Ipele draped over one shoulder, full length' },
  { slug: 'iro', name: 'Iro', intro: 'Wrappers in full lengths, woven strip by strip and sewn edge to edge.', brief: 'Iro wrapper with buba, full length' },
  { slug: 'agbada', name: 'Agbada cloth', intro: 'Enough cloth for a full agbada, with buba and sokoto to match.', brief: 'Man in a full etu agbada, full length' },
  { slug: 'fila', name: 'Fila', intro: 'Caps made to your head size, in cloth to match the rest of your outfit.', brief: 'Fila cap worn with agbada, head and shoulders' },
  { slug: 'aso-ebi', name: 'Aso ebi bundles', intro: 'Matching cloth for your whole party, priced per guest from 10 guests.', brief: 'Group of four in matching cloth' },
]

export const colours = ['Gold', 'Wine', 'Emerald', 'Coral', 'Navy', 'Sky blue', 'Purple', 'Green', 'Ivory', 'Silver', 'Black', 'Orange'] as const
export type Colour = (typeof colours)[number]

/** Swatch fill for each colourway (tokens in index.css) */
export const swatchClass: Record<Colour, string> = {
  Gold: 'bg-cloth-gold',
  Wine: 'bg-cloth-wine',
  Emerald: 'bg-cloth-emerald',
  Coral: 'bg-cloth-coral',
  Navy: 'bg-cloth-navy',
  'Sky blue': 'bg-cloth-sky',
  Purple: 'bg-cloth-purple',
  Green: 'bg-cloth-green',
  Ivory: 'bg-cloth-ivory',
  Silver: 'bg-cloth-silver',
  Black: 'bg-cloth-black',
  Orange: 'bg-cloth-orange',
}

/** Kind of piece, used by the filter on listing pages */
export type Kind = 'gele' | 'ipele' | 'set' | 'agbada-fila'

export const kindLabels: Record<Kind, string> = {
  gele: 'Gele',
  ipele: 'Ipele',
  set: 'Sets',
  'agbada-fila': 'Agbada and fila',
}

/** Who a piece is listed for: "For women", "For men", or both. */
export type ProductAudience = 'women' | 'men' | 'both'

export type Product = {
  /** The web address part, e.g. "alaari-gele" in /product/alaari-gele */
  id: string
  name: string
  category: CategorySlug
  kind: Kind
  price: number
  /** Shown after the price, e.g. "per guest" */
  priceNote?: string
  /** Colours it can be made in; shown as small dots so shoppers know they can request another colour */
  colours: Colour[]
  isNew?: boolean
  /** What's included, e.g. "2.5 yards" */
  size: string
  description: string
  audience: ProductAudience
  /** The product photo, uploaded in the admin. Without one, a photo from src/assets/brand/<id>.jpg or a placeholder. */
  image?: string | null
  /** What the photo should show; the placeholder's caption and the photo's alt text */
  brief: string
}


export type AudienceSlug = 'women' | 'men'

/** "For women" / "For men" collections, used in the header, footer and shop page */
export const audiences: Record<AudienceSlug, { name: string; intro: string }> = {
  women: { name: 'For women', intro: 'Gele, ipele and iro, plus aso ebi sets for women guests.' },
  men: { name: 'For men', intro: 'Agbada cloth and fila, plus matching aso ebi for men guests.' },
}

/** Whether a piece is listed under "For women" or "For men". Pieces for both show in each. */
export const isFor = (p: Product, audience: AudienceSlug) => p.audience === audience || p.audience === 'both'
export const isAudience = (slug: string | undefined): slug is AudienceSlug => slug === 'women' || slug === 'men'

/** Turn ["gold", "wine", "emerald"] into "gold, wine and emerald" */
export const listNames = (names: string[]) =>
  names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`

/** Minimum guests for an aso ebi order */
export const asoEbiMinimum = 10

/** Most of one piece in a single bag line (the API refuses more) */
export const maxQuantity = 500
