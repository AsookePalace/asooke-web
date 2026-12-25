import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { starterCategories, type Category } from '../data/catalog'
import { defaultHelp, type HelpContent } from '../data/help'
import { site as defaultSite } from '../data/site'
import { api, apiConfigured } from '../lib/api'
import { StorefrontContext, type DeliveryOption, type Service, type SiteDetails, type Storefront } from './storefront'
import { shownImage } from '../lib/media'
import { fromApi, type ApiProduct } from '../lib/catalogue'

type ApiCategory = Omit<Category, 'brief'>
type ApiSettings = Partial<Record<'whatsappNumber' | 'asoEbiWhatsappNumber' | 'email' | 'showroomAddress' | 'mapQuery' | 'hours' | 'instagram' | 'tiktok' | 'facebook', string>> & {
  deliveryOptions?: DeliveryOption[]
  services?: Service[]
}
type ApiStorefront = {
  categories?: ApiCategory[]
  settings: ApiSettings
  help?: HelpContent
  payments?: { online: boolean }
  /** Live pieces per category slug and per colour, whether any carry the New tag, and the homepage's two rows */
  categoryCounts?: Record<string, number>
  colourCounts?: Record<string, number>
  hasNew?: boolean
  home?: { latest: ApiProduct[]; asoEbi: ApiProduct[] }
}

/** Without the API (or before it answers): the two services the client offers, to confirm with them. */
const defaultServices: Service[] = [
  { name: 'Sewing', description: 'We sew your aṣọ-òkè into the outfit you want: agbada, buba and sokoto, iro and buba, or a style you bring us.', price: '' },
  { name: 'Colour and style consultation', description: 'Not sure which colours to pick for your event? Talk it through with our team and we’ll help you match colours, cloth and styles.', price: '' },
]

type Loaded = Omit<Storefront, 'refresh'>


/** The shop's details from the admin, falling back to the built-in ones for anything left empty. */
const mergeSite = (s: ApiSettings): SiteDetails => ({
  ...defaultSite,
  ...Object.fromEntries(Object.entries(s).filter(([, v]) => typeof v === 'string' && v !== '')),
  mapQuery: s.mapQuery || s.showroomAddress || defaultSite.mapQuery,
})

const fromStorefront = ({ categories, settings, help, payments, categoryCounts, colourCounts, hasNew, home }: ApiStorefront): Loaded => {
  const { deliveryOptions, services, ...details } = settings
  return {
    status: 'ready',
    categories: categories ? categories.map((c) => ({ ...c, image: shownImage(c.image), brief: c.name })) : starterCategories,
    categoryCounts: categoryCounts ?? {},
    colourCounts: colourCounts ?? {},
    hasNew: hasNew ?? false,
    home: { latest: (home?.latest ?? []).map(fromApi), asoEbi: (home?.asoEbi ?? []).map(fromApi) },
    site: mergeSite(details),
    help: { ...defaultHelp, ...help },
    deliveryOptions: deliveryOptions ?? [],
    services: services ?? [],
    onlinePayment: payments?.online ?? false,
  }
}

/**
 * Loads the live products and contact details from the API when the site opens, retrying quietly a couple of times.
 * If it still can't be reached, a bar offers to try again: the site never shows built-in products in place of the
 * real ones (their prices could be wrong). Without an API at all it runs on the built-in range.
 */
export function StorefrontProvider({ children }: { children: ReactNode }) {
  const [store, setStore] = useState<Loaded>(() =>
    apiConfigured
      ? { status: 'loading', categories: [], categoryCounts: {}, colourCounts: {}, hasNew: false, home: { latest: [], asoEbi: [] }, site: defaultSite, help: defaultHelp, deliveryOptions: [], services: [], onlinePayment: false }
      : { status: 'ready', categories: starterCategories, categoryCounts: {}, colourCounts: {}, hasNew: false, home: { latest: [], asoEbi: [] }, site: defaultSite, help: defaultHelp, deliveryOptions: [], services: defaultServices, onlinePayment: false },
  )
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!apiConfigured) return
    let live = true
    const load = async () => {
      for (let tries = 0; tries < 3; tries++) {
        try {
          const data = await api<ApiStorefront>('/storefront')
          if (live) setStore(fromStorefront(data))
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

  // A quiet reload: the page keeps showing what it has until the new answer arrives
  const refresh = useCallback(async () => {
    if (!apiConfigured) return
    try {
      setStore(fromStorefront(await api<ApiStorefront>('/storefront')))
    } catch {
      // Keep what's shown; the next action will say if the connection is down
    }
  }, [])

  return (
    <StorefrontContext.Provider value={{ ...store, refresh }}>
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
