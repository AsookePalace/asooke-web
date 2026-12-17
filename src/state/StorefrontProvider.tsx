import { useEffect, useState, type ReactNode } from 'react'
import { starterCategories, starterProducts, type Category, type Colour, type Product } from '../data/catalog'
import { defaultHelp, type HelpContent } from '../data/help'
import { site as defaultSite } from '../data/site'
import { api, apiConfigured } from '../lib/api'
import { StorefrontContext, type SiteDetails, type Storefront } from './storefront'

/** A product as the API sends it. */
type ApiProduct = Omit<Product, 'isNew' | 'brief' | 'priceNote' | 'colours'> & { newIn: boolean; priceNote: string; colours: Colour[] }
type ApiCategory = Omit<Category, 'brief'>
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
 * Loads the live products and contact details from the API when the site opens, retrying quietly a couple of times.
 * If it still can't be reached, a bar offers to try again: the site never shows built-in products in place of the
 * real ones (their prices could be wrong). Without an API at all it runs on the built-in range.
 */
export function StorefrontProvider({ children }: { children: ReactNode }) {
  const [store, setStore] = useState<Storefront>(() =>
    apiConfigured
      ? { status: 'loading', categories: [], products: [], site: defaultSite, help: defaultHelp }
      : { status: 'ready', categories: starterCategories, products: starterProducts, site: defaultSite, help: defaultHelp },
  )
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!apiConfigured) return
    let live = true
    const load = async () => {
      for (let tries = 0; tries < 3; tries++) {
        try {
          const { categories, products, settings, help } = await api<{ categories?: ApiCategory[]; products: ApiProduct[]; settings: ApiSettings; help?: HelpContent }>('/storefront')
          const shown = categories ? categories.map((c) => ({ ...c, brief: c.name })) : starterCategories
          if (live) setStore({ status: 'ready', categories: shown, products: products.map(fromApi), site: mergeSite(settings), help: help ?? defaultHelp })
          return
        } catch {
          await new Promise((r) => setTimeout(r, 1000 * (tries + 1)))
        }
      }
      if (live) setStore((s) => ({ ...s, status: 'error' }))
    }
    void load()
    return () => {
      live = false
    }
  }, [attempt])

  return (
    <StorefrontContext.Provider value={store}>
      {children}
      {store.status === 'error' && (
        <div role="alert" className="fixed inset-x-4 bottom-4 z-50 mx-auto flex max-w-xl flex-wrap items-center justify-between gap-3 bg-ink px-5 py-4 text-ui text-paper shadow-lg">
          <span>We couldn’t load the shop just now. Check your connection.</span>
          <button
            type="button"
            onClick={() => {
              setStore((s) => ({ ...s, status: 'loading' }))
              setAttempt((n) => n + 1)
            }}
            className="cursor-pointer bg-paper px-4 py-2 text-sm font-medium text-ink hover:bg-shelf focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper"
          >
            Try again
          </button>
        </div>
      )}
    </StorefrontContext.Provider>
  )
}
