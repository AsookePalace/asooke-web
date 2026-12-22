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
  products: Product[]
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
  const { products, site, categories } = store
  const productsIn = (category: CategorySlug) => products.filter((p) => inCategory(p, category, categories))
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
    productById: (id: string | undefined) => products.find((p) => p.id === id),
    /** A category's products; for a main category, its sub-categories' too */
    productsIn,
    /** The main categories chosen in the admin for a header (and footer) link, at most two, once they have pieces in them */
    headerCategories: categories.filter((c) => !c.parent && c.inHeader && productsIn(c.slug).length > 0),
    /** WhatsApp chat link with a pre-filled message, to the shop's number. */
    whatsappLink: (message: string, number = site.whatsappNumber) => linkTo(message, number),
  }
}
