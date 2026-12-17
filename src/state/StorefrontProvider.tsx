import { useEffect, useState, type ReactNode } from 'react'
import { starterProducts, type Colour, type Product } from '../data/catalog'
import { site as defaultSite } from '../data/site'
import { api, apiConfigured } from '../lib/api'
import { StorefrontContext, type SiteDetails, type Storefront } from './storefront'

/** A product as the API sends it. */
type ApiProduct = Omit<Product, 'isNew' | 'brief' | 'priceNote' | 'colours'> & { newIn: boolean; priceNote: string; colours: Colour[] }
type ApiSettings = Partial<Record<'whatsappNumber' | 'asoEbiWhatsappNumber' | 'email' | 'showroomAddress' | 'mapQuery' | 'hours' | 'instagram' | 'tiktok' | 'facebook', string>>

const fromApi = (p: ApiProduct): Product => ({
  ...p,
  isNew: p.newIn,
  priceNote: p.priceNote || undefined,
  brief: p.name,
})

/** The shop's details from the admin, falling back to the built-in ones for anything left empty. */
const mergeSite = (s: ApiSettings): SiteDetails => ({
  ...defaultSite,
  ...Object.fromEntries(Object.entries(s).filter(([, v]) => typeof v === 'string' && v !== '')),
  mapQuery: s.mapQuery || s.showroomAddress || defaultSite.mapQuery,
})

/**
 * Loads the live products and contact details from the API once, when the site opens. Without an API (or if it
 * can't be reached) the site carries on with its built-in range, so it never shows an empty shop.
 */
export function StorefrontProvider({ children }: { children: ReactNode }) {
  const [store, setStore] = useState<Storefront>(() =>
    apiConfigured ? { status: 'loading', products: [], site: defaultSite } : { status: 'ready', products: starterProducts, site: defaultSite },
  )

  useEffect(() => {
    if (!apiConfigured) return
    let live = true
    api<{ products: ApiProduct[]; settings: ApiSettings }>('/storefront')
      .then(({ products, settings }) => live && setStore({ status: 'ready', products: products.map(fromApi), site: mergeSite(settings) }))
      .catch(() => live && setStore({ status: 'ready', products: starterProducts, site: defaultSite }))
    return () => {
      live = false
    }
  }, [])

  return <StorefrontContext.Provider value={store}>{children}</StorefrontContext.Provider>
}
