// Vercel Function: /sitemap.xml (vercel.json), the list of the shop's public pages for search engines, made from the
// live products and categories so new ones are included by themselves. Submit https://asookepalace.com/sitemap.xml in
// Google Search Console. No imports on purpose (see api/page.ts).

type Store = { categories: { slug: string; parent?: string }[]; categoryCounts: Record<string, number>; hasNew: boolean; home: { asoEbi: unknown[] }; slugs: string[] }

const site = (process.env.SITE_URL ?? 'https://asookepalace.com').replace(/\/+$/, '')
const api = (process.env.VITE_API_URL ?? 'https://api.asookepalace.com').replace(/\/+$/, '')
const direct = api.replace(/^https:\/\/api\./, 'https://direct.')

async function loadStore(): Promise<Store | null> {
  for (const base of [api, direct]) {
    try {
      // The categories and their counts, and every live product's address (products load page by page elsewhere)
      const [front, all] = await Promise.all(
        ['/storefront', '/products/slugs'].map(async (path) => {
          const response = await fetch(`${base}/api/v1${path}`, { signal: AbortSignal.timeout(5000) })
          const body = (await response.json()) as { data?: unknown }
          if (!response.ok || body.data === undefined) throw new Error(`HTTP ${response.status}`)
          return body.data
        }),
      )
      const store = front as Omit<Store, 'slugs'>
      if (Array.isArray(store.categories) && Array.isArray(all)) return { ...store, categoryCounts: store.categoryCounts ?? {}, slugs: all as string[] }
    } catch {
      // Try the next address
    }
  }
  return null
}

const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

export async function GET(): Promise<Response> {
  const store = await loadStore()
  // Without the shop's data, don't send a short list (it would look like pages were removed): ask to come back later
  if (!store) return new Response('Try again shortly.', { status: 503, headers: { 'Retry-After': '300', 'Cache-Control': 'no-store' } })

  const { categories, categoryCounts, slugs } = store
  // Categories with something in them (a main category counts its sub-categories' pieces)
  const hasPieces = (slug: string) => (categoryCounts[slug] ?? 0) > 0 || categories.some((c) => c.parent === slug && (categoryCounts[c.slug] ?? 0) > 0)
  const paths = [
    '/',
    '/shop',
    ...(store.hasNew ? ['/shop/new'] : []),
    ...(store.home?.asoEbi?.length ? ['/shop/aso-ebi'] : []),
    ...categories.filter((c) => hasPieces(c.slug)).map((c) => `/shop/${c.slug}`),
    ...slugs.map((id) => `/product/${id}`),
    '/services',
    '/contact',
    '/help/faqs',
    '/help/shipping',
    '/help/returns',
    '/help/privacy',
    '/help/terms',
  ]
  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...paths.map((path) => `  <url><loc>${escape(`${site}${path}`)}</loc></url>`),
    '</urlset>',
  ].join('\n')
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=0, s-maxage=3600' } })
}
