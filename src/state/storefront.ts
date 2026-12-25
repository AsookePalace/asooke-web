import { createContext, useContext } from 'react'
import { type Category, type CategorySlug, type Product } from '../data/catalog'
import type { HelpContent } from '../data/help'
import { site as defaultSite, whatsappLink as linkTo } from '../data/site'

export type SiteDetails = typeof defaultSite & { instagram?: string; tiktok?: string; facebook?: string }

/** A fixed delivery price the customer can choose at checkout (set in the admin). */
export type DeliveryOption = { name: string; fee: number }
/** A service on the Sewing and consultations page (set in the admin). price is the team's own wording. */
export type Service = { name: string; description: string; price: string }

export type Storefront = {
  /** 'loading' while the API's answer is on its way; 'error' if it couldn't be reached (the site offers a retry). */
  status: 'loading' | 'ready' | 'error'
  /** The categories shown on the website, in order */
  categories: Category[]
  /** Live pieces per category slug (its own, not its sub-categories') and per colour; products load page by page */
  categoryCounts: Record<string, number>
  colourCounts: Record<string, number>
  /** Whether any live piece has the New tag */
  hasNew: boolean
  /** The homepage's rows: the 8 first pieces, and the first 8 priced per guest (aso ebi) */
  home: { latest: Product[]; asoEbi: Product[] }
  site: SiteDetails
  /** The FAQ and the Shipping and Returns pages, as edited in the admin */
  help: HelpContent
  /** Fixed delivery prices; empty means the team quotes delivery on every order */
  deliveryOptions: DeliveryOption[]
  services: Service[]
  /** Whether the shop takes payment online (Paystack is set up), so checkout can go straight to paying */
  onlinePayment: boolean
  /** Loads everything again (e.g. after checkout is told a price changed) */
  refresh: () => Promise<void>
}

/** Whether a product is in a category: filed under it, or under one of its sub-categories. */
export const inCategory = (p: Product, slug: CategorySlug, categories: Category[]) =>
  p.category === slug || categories.some((c) => c.slug === p.category && c.parent === slug)

export const StorefrontContext = createContext<Storefront | null>(null)

/** Live products and the shop's contact details, with the helpers pages need. */
export function useStorefront() {
  const store = useContext(StorefrontContext)
  if (!store) throw new Error('useStorefront must be used inside <StorefrontProvider>')
  const { site, categories, categoryCounts } = store
  /** How many live pieces a category has, counting its sub-categories' */
  const countIn = (category: CategorySlug) =>
    (categoryCounts[category] ?? 0) + categories.filter((c) => c.parent === category).reduce((n, c) => n + (categoryCounts[c.slug] ?? 0), 0)
  return {
    ...store,
    /** True until products have loaded: pages wait rather than show "not found" or an empty bag. */
    loading: store.status !== 'ready',
    categoryBySlug: (slug: string | undefined) => categories.find((c) => c.slug === slug),
    /** The main category a category sits under, if it's a sub-category */
    parentOf: (c: Category | undefined) => (c?.parent ? categories.find((m) => m.slug === c.parent) : undefined),
    /** Main categories, in order */
    mainCategories: categories.filter((c) => !c.parent),
    /** A main category's sub-categories, in order */
    subcategoriesOf: (slug: CategorySlug) => categories.filter((c) => c.parent === slug),
    countIn,
    /** How many live pieces there are in all */
    productCount: Object.values(categoryCounts).reduce((n, c) => n + c, 0),
    /** WhatsApp chat link with a pre-filled message, to the shop's number. */
    whatsappLink: (message: string, number = site.whatsappNumber) => linkTo(message, number),
  }
}
