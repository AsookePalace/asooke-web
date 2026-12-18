import { createContext, useContext } from 'react'
import { type AudienceSlug, type Category, type CategorySlug, type Product, isFor } from '../data/catalog'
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

export const StorefrontContext = createContext<Storefront | null>(null)

/** Live products and the shop's contact details, with the helpers pages need. */
export function useStorefront() {
  const store = useContext(StorefrontContext)
  if (!store) throw new Error('useStorefront must be used inside <StorefrontProvider>')
  const { products, site, categories } = store
  return {
    ...store,
    /** True until products have loaded: pages wait rather than show "not found" or an empty bag. */
    loading: store.status !== 'ready',
    categoryBySlug: (slug: string | undefined) => categories.find((c) => c.slug === slug),
    productById: (id: string | undefined) => products.find((p) => p.id === id),
    productsIn: (category: CategorySlug) => products.filter((p) => p.category === category),
    productsFor: (audience: AudienceSlug) => products.filter((p) => isFor(p, audience)),
    /** WhatsApp chat link with a pre-filled message, to the shop's number. */
    whatsappLink: (message: string, number = site.whatsappNumber) => linkTo(message, number),
  }
}
