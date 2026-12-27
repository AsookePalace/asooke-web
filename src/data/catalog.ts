// The catalogue's fixed lists (colours). Products and categories come from the
// API (VITE_API_URL) and are managed in the admin; there are no built-in products. Colours here must match
// the API's (asooke-api/src/config/catalog.ts). `starterCategories` is only used when there's no API.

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

export type Category = {
  slug: CategorySlug
  name: string
  intro: string
  /** The homepage tile photo, uploaded in the admin */
  image?: string | null
  /** The main category this one sits under (its slug), e.g. Loom Asooke under Cotton Asooke; '' or missing for a main category */
  parent?: CategorySlug
  /** What the tile photo should show; the placeholder's caption and the photo's alt text */
  brief: string
}

/** Categories when the website isn't connected to the API: none (the client creates them in the admin). */
export const starterCategories: Category[] = []

export const colours = ['Gold', 'Wine', 'Emerald Green', 'Coral', 'Navy', 'Sky blue', 'Purple', 'Green', 'Ivory', 'Silver', 'Black', 'Orange', 'Brown', 'Red', 'Pink', 'Beige', 'Royal Blue', 'Turquoise Blue', 'Omo Blue', 'Burnt Orange', 'Teal Green', 'Magenta', 'White', 'Fuchsia Pink', 'Mustard Gold', 'Champagne Gold', 'Multicolor', 'Mint Green', 'Lemon', 'Sage', 'Onion', 'Blush Pink', 'Burgundy', 'Olive Green', 'Army Green', 'Yellow', 'Lilac', 'Peach'] as const
export type Colour = (typeof colours)[number]

/** Swatch fill for each colourway (tokens in index.css) */
export const swatchClass: Record<Colour, string> = {
  Gold: 'bg-cloth-gold',
  Wine: 'bg-cloth-wine',
  'Emerald Green': 'bg-cloth-emerald',
  Coral: 'bg-cloth-coral',
  Navy: 'bg-cloth-navy',
  'Sky blue': 'bg-cloth-sky',
  Purple: 'bg-cloth-purple',
  Green: 'bg-cloth-green',
  Ivory: 'bg-cloth-ivory',
  Silver: 'bg-cloth-silver',
  Black: 'bg-cloth-black',
  Orange: 'bg-cloth-orange',
  Brown: 'bg-cloth-brown',
  Red: 'bg-cloth-red',
  Pink: 'bg-cloth-pink',
  Beige: 'bg-cloth-beige',
  'Royal Blue': 'bg-cloth-royal',
  'Turquoise Blue': 'bg-cloth-turquoise',
  'Omo Blue': 'bg-cloth-omo',
  'Burnt Orange': 'bg-cloth-burnt-orange',
  'Teal Green': 'bg-cloth-teal',
  'Magenta': 'bg-cloth-magenta',
  'White': 'bg-cloth-white',
  'Fuchsia Pink': 'bg-cloth-fuchsia',
  'Mustard Gold': 'bg-cloth-mustard',
  'Champagne Gold': 'bg-cloth-champagne',
  'Multicolor': 'bg-conic from-cloth-red via-cloth-gold via-cloth-emerald via-cloth-royal to-cloth-red',
  'Mint Green': 'bg-cloth-mint',
  'Lemon': 'bg-cloth-lemon',
  'Sage': 'bg-cloth-sage',
  'Onion': 'bg-cloth-onion',
  'Blush Pink': 'bg-cloth-blush',
  'Burgundy': 'bg-cloth-burgundy',
  'Olive Green': 'bg-cloth-olive',
  'Army Green': 'bg-cloth-army',
  'Yellow': 'bg-cloth-yellow',
  'Lilac': 'bg-cloth-lilac',
  'Peach': 'bg-cloth-peach',
}

export type Product = {
  /** The web address part, e.g. "alaari-gele" in /product/alaari-gele */
  id: string
  name: string
  category: CategorySlug
  price: number
  /** Shown after the price, e.g. "per guest" */
  priceNote?: string
  /** Colours it can be made in; shown as small dots so shoppers know they can request another colour */
  colours: Colour[]
  isNew?: boolean
  /** What's included, e.g. "2.5 yards" */
  size: string
  description: string
  /** How many are ready to send (set in the admin). 0: made to order. null or missing: not counted. */
  stock?: number | null
  /** The product photo, uploaded in the admin. Without one, a photo from src/assets/brand/<id>.jpg or a placeholder. */
  image?: string | null
  /** What the photo should show; the placeholder's caption and the photo's alt text */
  brief: string
}


/** Shop pages that aren't categories: /shop/new and /shop/aso-ebi (header, footer and mobile menu links). */
export const collections = {
  new: { name: 'New In', intro: 'The latest pieces from our looms.', has: (p: Product) => !!p.isNew },
  'aso-ebi': { name: 'Aso Ebi', intro: 'Matching fabrics for the whole party, priced per guest, for 10 guests or more.', has: (p: Product) => p.priceNote === 'per guest' },
} as const
export type CollectionSlug = keyof typeof collections
export const isCollection = (slug: string | undefined): slug is CollectionSlug => !!slug && slug in collections

/** Whether a piece is out of stock and has to be woven before it's sent (customers can still order it). */
export const isMadeToOrder = (p: Product) => p.stock === 0

/** For a bag line: how many come from stock and how many have to be made (everything's ready when stock isn't counted). */
export const stockSplit = (p: Product, quantity: number) => {
  if (p.stock === null || p.stock === undefined) return { ready: quantity, toMake: 0 }
  const ready = Math.min(p.stock, quantity)
  return { ready, toMake: quantity - ready }
}

/** "Made to order", or "2 ready now, 1 made to order"; '' when everything is ready. */
export const stockNote = (p: Product, quantity: number) => {
  const { ready, toMake } = stockSplit(p, quantity)
  return toMake === 0 ? '' : ready === 0 ? 'Made to order' : `${ready} ready now, ${toMake} made to order`
}

/** Turn ["gold", "wine", "emerald"] into "gold, wine and emerald" */
export const listNames = (names: string[]) =>
  names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`

/** Minimum guests for an aso ebi order */
export const asoEbiMinimum = 10

/** Most of one piece in a single bag line (the API refuses more) */
export const maxQuantity = 500
