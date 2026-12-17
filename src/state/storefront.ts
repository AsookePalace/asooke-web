import { createContext, useContext } from 'react'
import { type AudienceSlug, type CategorySlug, type Product, isFor } from '../data/catalog'
import type { HelpContent } from '../data/help'
import { site as defaultSite, whatsappLink as linkTo } from '../data/site'

export type SiteDetails = typeof defaultSite & { instagram?: string; tiktok?: string; facebook?: string }

export type Storefront = {
  /** 'loading' while the API's answer is on its way; 'error' if it couldn't be reached (the site offers a retry). */
  status: 'loading' | 'ready' | 'error'
  products: Product[]
  site: SiteDetails
  /** The FAQ and the Shipping and Returns pages, as edited in the admin */
  help: HelpContent
}

export const StorefrontContext = createContext<Storefront | null>(null)

/** Live products and the shop's contact details, with the helpers pages need. */
export function useStorefront() {
  const store = useContext(StorefrontContext)
  if (!store) throw new Error('useStorefront must be used inside <StorefrontProvider>')
  const { products, site } = store
  return {
    ...store,
    /** True until products have loaded: pages wait rather than show "not found" or an empty bag. */
    loading: store.status !== 'ready',
    productById: (id: string | undefined) => products.find((p) => p.id === id),
    productsIn: (category: CategorySlug) => products.filter((p) => p.category === category),
    productsFor: (audience: AudienceSlug) => products.filter((p) => isFor(p, audience)),
    /** WhatsApp chat link with a pre-filled message, to the shop's number. */
    whatsappLink: (message: string, number = site.whatsappNumber) => linkTo(message, number),
  }
}
