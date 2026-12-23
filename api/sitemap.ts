// Vercel Function: /sitemap.xml (vercel.json), the list of the shop's public pages for search engines, made from the
// live products and categories so new ones are included by themselves. Submit https://asookepalace.com/sitemap.xml in
// Google Search Console. No imports on purpose (see api/page.ts).

type Store = { products: { id: string; category: string; priceNote?: string; newIn?: boolean }[]; categories: { slug: string; parent?: string }[] }

const site = (process.env.SITE_URL ?? 'https://asookepalace.com').replace(/\/+$/, '')
const api = (process.env.VITE_API_URL ?? 'https://api.asookepalace.com').replace(/\/+$/, '')
const direct = api.replace(/^https:\/\/api\./, 'https://direct.')

async function loadStore(): Promise<Store | null> {
  for (const base of [api, direct]) {
    try {
      const response = await fetch(`${base}/api/v1/storefront`, { signal: AbortSignal.timeout(5000) })
      const body = (await response.json()) as { data?: Store }
      if (response.ok && body.data && Array.isArray(body.data.products)) return body.data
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

  const { products, categories } = store
  // Categories with something in them (a main category counts its sub-categories' pieces)
  const hasPieces = (slug: string) => products.some((p) => p.category === slug || categories.some((c) => c.slug === p.category && c.parent === slug))
  const paths = [
    '/',
    '/shop',
    ...(products.some((p) => p.newIn) ? ['/shop/new'] : []),
    ...(products.some((p) => p.priceNote === 'per guest') ? ['/shop/aso-ebi'] : []),
    ...categories.filter((c) => hasPieces(c.slug)).map((c) => `/shop/${c.slug}`),
    ...products.map((p) => `/product/${p.id}`),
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
