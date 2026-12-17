// The catalogue's fixed lists (types, colours) and the built-in starting range and categories. When the website is
// connected to the API (VITE_API_URL), categories and products come from there and are managed in the admin; types
// and colours here must match the API's (asooke-api/src/config/catalog.ts). The starting range is only used when
// there's no API.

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

/** The range the website launched with, used when it isn't connected to the API. */
export const starterProducts: Product[] = (
  [
  // Gele
  { id: 'alaari-gele', name: 'Alaari gele', category: 'gele', kind: 'gele', price: 65000, colours: ['Wine', 'Gold', 'Coral'], isNew: true, size: '2.5 yards', description: 'Alaari is woven with a rich red-family silk that catches the light. Stiff enough to tie high and hold its shape through a long party.', brief: 'Alaari gele on a plain backdrop' },
  { id: 'gold-gele', name: 'Gold-thread gele', category: 'gele', kind: 'gele', price: 48000, colours: ['Gold', 'Navy'], size: '2.5 yards', description: 'A metallic thread runs through the whole piece, so the gele shines from every angle.', brief: 'Gold gele, close-up of the thread' },
  { id: 'etu-gele', name: 'Etu gele', category: 'gele', kind: 'gele', price: 55000, colours: ['Navy', 'Wine'], size: '2.5 yards', description: 'Etu is the deep indigo cloth with fine light stripes. Quiet, rich and right for formal occasions.', brief: 'Etu gele tied, side profile' },
  // Ipele
  { id: 'sanyan-ipele', name: 'Sanyan ipele', category: 'ipele', kind: 'ipele', price: 72000, colours: ['Gold', 'Wine'], size: '2 yards', description: 'Sanyan is the natural beige cloth woven from wild silk, the most prized of the three classic weaves.', brief: 'Sanyan ipele, flat lay' },
  { id: 'alaari-ipele', name: 'Alaari ipele', category: 'ipele', kind: 'ipele', price: 58000, colours: ['Wine', 'Coral'], isNew: true, size: '2 yards', description: 'A shoulder piece in alaari to pair with a matching gele or a plain buba.', brief: 'Alaari ipele over one shoulder' },
  // Iro
  { id: 'sanyan-set', name: 'Sanyan iro and ipele', category: 'iro', kind: 'set', price: 185000, colours: ['Gold', 'Wine'], isNew: true, size: 'Iro 3 yards, ipele 2 yards', description: 'A full wrapper and shoulder piece in sanyan, woven to match. Add a gele for the complete look.', brief: 'Sanyan set, full length' },
  { id: 'etu-iro', name: 'Etu iro', category: 'iro', kind: 'set', price: 110000, colours: ['Navy'], size: '3 yards', description: 'A deep indigo wrapper with fine light stripes. Wear it with a pale buba for contrast.', brief: 'Etu iro worn, full length' },
  // Agbada
  { id: 'etu-agbada', name: 'Etu agbada cloth', category: 'agbada', kind: 'agbada-fila', price: 240000, colours: ['Navy', 'Wine'], size: '6 yards', description: 'Enough etu for a full agbada. Your tailor can cut the buba and sokoto from the same length.', brief: 'Etu agbada worn, full length' },
  { id: 'sanyan-agbada', name: 'Sanyan agbada cloth', category: 'agbada', kind: 'agbada-fila', price: 295000, colours: ['Gold'], size: '6 yards', description: 'Wild-silk sanyan in agbada length, for the groom or the father of the bride.', brief: 'Sanyan agbada worn, full length' },
  // Fila
  { id: 'alaari-fila', name: 'Alaari fila', category: 'fila', kind: 'agbada-fila', price: 35000, colours: ['Wine', 'Navy'], size: 'Made to your head size', description: 'A soft cap in alaari, sewn to your head measurement so it sits right.', brief: 'Alaari fila, front view' },
  { id: 'etu-fila', name: 'Etu fila', category: 'fila', kind: 'agbada-fila', price: 32000, colours: ['Navy'], size: 'Made to your head size', description: 'A cap in indigo etu to finish an agbada or a simple buba and sokoto.', brief: 'Etu fila, side view' },
  // Aso ebi (priced per guest)
  { id: 'ebi-gele-ipele', name: 'Gele and ipele set', category: 'aso-ebi', kind: 'set', price: 95000, priceNote: 'per guest', colours: ['Gold', 'Wine', 'Emerald'], isNew: true, size: 'Gele 2.5 yards, ipele 2 yards', description: 'The classic aso ebi pairing for women guests, woven in one batch so every set matches.', brief: 'Gele and ipele set, flat lay' },
  { id: 'ebi-gele', name: 'Aso ebi gele', category: 'aso-ebi', kind: 'gele', price: 45000, priceNote: 'per guest', colours: ['Gold', 'Wine', 'Emerald', 'Coral'], size: '2.5 yards', description: 'Just the gele, for guests who will wear their own buba and iro.', brief: 'Gele tied, front view' },
  { id: 'ebi-fila', name: 'Aso ebi fila', category: 'aso-ebi', kind: 'agbada-fila', price: 30000, priceNote: 'per guest', colours: ['Gold', 'Wine', 'Navy'], size: 'Made to each head size', description: 'Matching caps for men guests. Send us head sizes and we sew each one to fit.', brief: 'Fila, front view' },
  { id: 'ebi-iro-ipele', name: 'Iro and ipele set', category: 'aso-ebi', kind: 'set', price: 150000, priceNote: 'per guest', colours: ['Gold', 'Emerald'], isNew: true, size: 'Iro 3 yards, ipele 2 yards', description: 'A full wrapper and shoulder piece for each guest, woven to match.', brief: 'Iro and ipele worn, full length' },
  { id: 'ebi-agbada', name: 'Agbada cloth', category: 'aso-ebi', kind: 'agbada-fila', price: 210000, priceNote: 'per guest', colours: ['Navy', 'Wine'], size: '6 yards', description: 'Agbada lengths for men guests, woven in the same batch as the women’s cloth.', brief: 'Agbada worn, full length' },
  { id: 'ebi-ipele', name: 'Aso ebi ipele', category: 'aso-ebi', kind: 'ipele', price: 40000, priceNote: 'per guest', colours: ['Gold', 'Wine', 'Coral'], size: '2 yards', description: 'A shoulder piece only, for a lighter aso ebi or a large guest list.', brief: 'Ipele over one shoulder, front view' },
  { id: 'ebi-iro-buba', name: 'Iro and buba cloth', category: 'aso-ebi', kind: 'set', price: 120000, priceNote: 'per guest', colours: ['Emerald', 'Navy'], isNew: true, size: '5 yards', description: 'Enough cloth for a matching iro and buba for each guest.', brief: 'Iro and buba worn, full length' },
  { id: 'ebi-couple', name: "Couple's gele and fila", category: 'aso-ebi', kind: 'set', price: 72000, priceNote: 'per pair', colours: ['Gold', 'Wine'], size: 'Gele 2.5 yards and one fila', description: 'A matching gele and fila for couples attending together.', brief: 'Couple in matching gele and fila' },
  ] satisfies Omit<Product, 'audience'>[]
).map((p) => ({ ...p, audience: p.id === 'ebi-couple' ? 'both' : p.kind === 'agbada-fila' ? 'men' : 'women' }))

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
