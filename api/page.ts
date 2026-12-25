// Vercel Function: sends the website's page (index.html) with this page's own title, description, link-preview tags
// (WhatsApp, Facebook, Instagram, X) and, for products, the details Google shows in results. Link previews never run
// the website's JavaScript, so without this every shared link would show the homepage's text and no photo.
// vercel.json sends the shop's public pages here. Anything that goes wrong (the API slow or down, a bad answer)
// serves the page unchanged: this must never stop the site from loading.
// The rules for titles and descriptions match src/lib/seo.ts (the browser keeps them up to date as visitors move
// around). It imports only Node's own modules on purpose, so nothing outside it can break the build of the function.
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

type Product = {
  id: string
  name: string
  category: string
  price: number
  priceNote?: string
  description?: string
  image?: string | null
  stock?: number | null
}
type Category = { slug: string; name: string; intro?: string; image?: string | null; parent?: string }
type Settings = { whatsappNumber?: string; email?: string; showroomAddress?: string; instagram?: string; tiktok?: string; facebook?: string }
type Store = { products: Product[]; categories: Category[]; settings: Settings }

const site = (process.env.SITE_URL ?? 'https://asookepalace.com').replace(/\/+$/, '')
const api = (process.env.VITE_API_URL ?? 'https://api.asookepalace.com').replace(/\/+$/, '')
const direct = api.replace(/^https:\/\/api\./, 'https://direct.')
const siteName = 'Asòòkè Palace'
const defaultDescription = 'Handwoven Aṣọ-Òkè for weddings, naming ceremonies and every special occasion in between. Beautifully crafted and delivered worldwide.'
const photoHost = 'https://images.asookepalace.com/'

const collections: Record<string, { name: string; intro: string }> = {
  new: { name: 'New In', intro: 'The latest pieces from our looms.' },
  'aso-ebi': { name: 'Aso Ebi', intro: 'Matching fabrics for the whole party, priced per guest, for 10 guests or more.' },
}
const helpTitles: Record<string, string> = {
  faqs: 'FAQs',
  shipping: 'Shipping and Delivery',
  returns: 'Returns and Exchanges',
  privacy: 'Privacy Policy',
  terms: 'Terms of Sale',
}

const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const naira = (n: number) => `₦${Math.round(n).toLocaleString('en-NG')}`
const displayName = (name: string) => (name === name.toUpperCase() ? name.toLowerCase().replace(/(^|[\s/(-])(\p{L})/gu, (_, a: string, b: string) => a + b.toUpperCase()) : name)
const titled = (name: string) => `${name} | ${siteName}`
const clip = (text: string, max = 155) => {
  const t = text.replace(/\s+/g, ' ').trim()
  return t.length <= max ? t : `${t.slice(0, t.lastIndexOf(' ', max - 1)).replace(/[,.;:]$/, '')}…`
}
/** The share picture (a square JPEG made by the API), with the photo's name so a new photo gets a new address. */
const sharePicture = (kind: 'products' | 'categories', slug: string, image: string) => `${site}/share/${kind}/${encodeURIComponent(slug)}.jpg?v=${encodeURIComponent(image.split('/').pop() ?? '')}`
/** A stored photo through the site's own address (as the website shows it). */
const shownPhoto = (url: string) => (url.startsWith(photoHost) ? `${site}/media/${url.slice(photoHost.length)}` : url)

/** An API answer's data, or 'missing' for a 404 (no such product). Throws if the API doesn't answer properly. */
async function getData<T>(base: string, path: string, ms: number): Promise<T | 'missing'> {
  const response = await fetch(`${base}/api/v1${path}`, { signal: AbortSignal.timeout(ms) })
  if (response.status === 404) return 'missing'
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  const body = (await response.json()) as { data?: T }
  if (body.data === undefined) throw new Error('No data')
  return body.data
}

/**
 * What this page needs from the API (through Cloudflare, or the direct address if that fails): the categories and the
 * shop's details, plus the product on a product page, or a category's first piece (for its preview photo). Products
 * come a page at a time, so `products` holds only those. Null if the API can't be reached.
 */
async function loadStore(kind: string, slug: string): Promise<Store | null> {
  for (const base of [api, direct]) {
    try {
      const front = await getData<Omit<Store, 'products'>>(base, '/storefront', 4000)
      if (front === 'missing' || !Array.isArray(front.categories)) continue
      let products: Product[] = []
      if (kind === 'product' && slug) {
        const found = await getData<{ product: Product }>(base, `/products/${encodeURIComponent(slug)}`, 4000)
        products = found === 'missing' ? [] : [found.product]
      } else if (kind === 'shop' && slug && front.categories.some((c) => c.slug === slug)) {
        const page = await getData<{ items: Product[] }>(base, `/products?cat=${encodeURIComponent(slug)}&limit=1`, 4000)
        products = page === 'missing' ? [] : page.items
      }
      return { ...front, products }
    } catch {
      // Try the next address
    }
  }
  return null
}

let template: string | null = null
/** The built index.html: bundled with the function (vercel.json includeFiles), or else fetched from the site. */
async function loadTemplate(origin: string) {
  if (template) return template
  try {
    template = await readFile(join(process.cwd(), 'dist', 'index.html'), 'utf8')
  } catch {
    const response = await fetch(`${origin}/index.html`, { signal: AbortSignal.timeout(4000) })
    if (!response.ok) throw new Error(`index.html: HTTP ${response.status}`)
    template = await response.text()
  }
  return template
}

type Meta = { title: string; description: string; path: string; image?: string; type?: string; noindex?: boolean; status?: number; extra?: string[]; jsonLd?: object[] }

function business(store: Store | null) {
  const s = store?.settings ?? {}
  return {
    '@context': 'https://schema.org',
    '@type': 'ClothingStore',
    name: siteName,
    url: `${site}/`,
    logo: `${site}/icon-512.png`,
    image: `${site}/og-default.jpg`,
    description: defaultDescription,
    ...(s.whatsappNumber ? { telephone: `+${s.whatsappNumber}` } : {}),
    ...(s.email ? { email: s.email } : {}),
    address: { '@type': 'PostalAddress', ...(s.showroomAddress ? { streetAddress: s.showroomAddress } : {}), addressLocality: 'Lagos', addressCountry: 'NG' },
    ...([s.instagram, s.tiktok, s.facebook].some(Boolean) ? { sameAs: [s.instagram, s.tiktok, s.facebook].filter(Boolean) } : {}),
  }
}

function metaFor(kind: string, slug: string, store: Store | null): Meta {
  const home: Meta = { title: `${siteName} | Hand-Woven Aṣọ-Òkè`, description: defaultDescription, path: '/', jsonLd: [business(store)] }
  if (kind === 'home') return home
  if (kind === 'shop' && !slug) return { title: titled('Shop All'), description: 'Every piece is handwoven to order. Explore the collection. Find your perfect weave.', path: '/shop' }
  if (kind === 'shop') {
    const path = `/shop/${slug}`
    if (collections[slug]) return { title: titled(collections[slug].name), description: collections[slug].intro, path }
    if (!store) return { ...home, path }
    const category = store.categories.find((c) => c.slug === slug)
    if (!category) return { ...home, title: titled('Page Not Found'), path, noindex: true, status: 404, jsonLd: [] }
    const parent = store.categories.find((c) => c.slug === category.parent)
    const name = displayName(category.name)
    // Its own photo, or its first piece's, for the preview
    const inIt = store.products.filter((p) => p.category === slug || store.categories.some((c) => c.slug === p.category && c.parent === slug))
    const firstPhoto = inIt.find((p) => p.image)
    const image = category.image ? sharePicture('categories', slug, category.image) : firstPhoto?.image ? sharePicture('products', firstPhoto.id, firstPhoto.image) : undefined
    return {
      title: titled(parent ? `${name}, ${displayName(parent.name)}` : name),
      description: clip(category.intro || `Shop ${name} at ${siteName}: hand-woven aṣọ-òkè, delivered worldwide.`),
      path,
      image,
      jsonLd: [
        {
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Shop', item: `${site}/shop` },
            ...(parent ? [{ '@type': 'ListItem', position: 2, name: displayName(parent.name), item: `${site}/shop/${parent.slug}` }] : []),
            { '@type': 'ListItem', position: parent ? 3 : 2, name, item: `${site}${path}` },
          ],
        },
      ],
    }
  }
  if (kind === 'product') {
    const path = `/product/${slug}`
    if (!store) return { ...home, path }
    const p = store.products.find((x) => x.id === slug)
    if (!p) return { ...home, title: titled('Page Not Found'), path, noindex: true, status: 404, jsonLd: [] }
    const price = `${naira(p.price)}${p.priceNote ? ` ${p.priceNote}` : ''}`
    const category = store.categories.find((c) => c.slug === p.category)
    const image = p.image ? sharePicture('products', p.id, p.image) : undefined
    // In stock, or made to order (out of stock, or a quantity not counted: woven when ordered)
    const availability = p.stock && p.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/MadeToOrder'
    return {
      title: titled(p.name),
      description: clip(`${price}. ${p.description || `Hand-woven aṣọ-òkè from ${siteName}.`}`),
      path,
      image,
      type: 'product',
      extra: [`<meta property="product:price:amount" content="${p.price}" />`, '<meta property="product:price:currency" content="NGN" />'],
      jsonLd: [
        {
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: p.name,
          sku: p.id,
          ...(p.description ? { description: p.description } : {}),
          ...(p.image ? { image: [image, shownPhoto(p.image)] } : {}),
          brand: { '@type': 'Brand', name: siteName },
          ...(category ? { category: displayName(category.name) } : {}),
          offers: {
            '@type': 'Offer',
            url: `${site}${path}`,
            priceCurrency: 'NGN',
            price: p.price,
            availability,
            itemCondition: 'https://schema.org/NewCondition',
            seller: { '@type': 'Organization', name: siteName },
          },
        },
      ],
    }
  }
  if (kind === 'services') return { title: titled('Sewing and Consultations'), description: 'Book sewing or a colour and style consultation with the Asòòkè Palace team, at the showroom, on a call or by video.', path: '/services' }
  if (kind === 'contact') return { title: titled('Contact Us'), description: 'Chat with Asòòkè Palace on WhatsApp, send us a message or visit the showroom.', path: '/contact' }
  if (kind === 'help') {
    const topic = slug || 'faqs'
    if (helpTitles[topic]) return { title: titled(helpTitles[topic]), description: defaultDescription, path: `/help/${topic}` }
    return { ...home, title: titled('Page Not Found'), path: `/help/${topic}`, noindex: true, status: 404, jsonLd: [] }
  }
  return home
}

function tagsFor(meta: Meta) {
  const url = `${site}${meta.path === '/' ? '/' : meta.path}`
  const image = meta.image ?? `${site}/og-default.jpg`
  const lines = [
    `<title>${escape(meta.title)}</title>`,
    `<meta name="description" content="${escape(meta.description)}" />`,
    `<link rel="canonical" href="${escape(url)}" />`,
    ...(meta.noindex ? ['<meta name="robots" content="noindex" />'] : []),
    `<meta property="og:site_name" content="${siteName}" />`,
    `<meta property="og:type" content="${meta.type ?? 'website'}" />`,
    `<meta property="og:title" content="${escape(meta.title)}" />`,
    `<meta property="og:description" content="${escape(meta.description)}" />`,
    `<meta property="og:url" content="${escape(url)}" />`,
    `<meta property="og:image" content="${escape(image)}" />`,
    ...(meta.image ? ['<meta property="og:image:width" content="1200" />', '<meta property="og:image:height" content="1200" />'] : ['<meta property="og:image:width" content="1200" />', '<meta property="og:image:height" content="630" />']),
    `<meta name="twitter:card" content="${meta.image ? 'summary' : 'summary_large_image'}" />`,
    ...(meta.extra ?? []),
    // "<" written as \u003c so nothing in a product's text can end the script early
    ...(meta.jsonLd ?? []).map((data) => `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`),
  ]
  return lines.join('\n    ')
}

/** Swaps the template's default tags (between the seo markers) for this page's. */
function render(html: string, meta: Meta) {
  const start = html.indexOf('<!-- seo')
  const end = html.indexOf('<!-- /seo -->')
  if (start < 0 || end < 0) return html
  return `${html.slice(0, start)}${tagsFor(meta)}\n    ${html.slice(end + '<!-- /seo -->'.length).trimStart()}`
}

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url)
  const kind = url.searchParams.get('kind') ?? 'home'
  const slug = url.searchParams.get('slug') ?? ''
  let html: string
  try {
    html = await loadTemplate(url.origin)
  } catch {
    // Without the page itself there's nothing to add to (very unlikely): ask the visitor to try again, uncached
    return new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${siteName}</title><p style="font:16px system-ui;padding:2rem">Something went wrong loading this page. Please refresh.</p>`, {
      status: 503,
      headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Retry-After': '5' },
    })
  }
  let body = html
  let status = 200
  try {
    const store = kind === 'home' || kind === 'shop' || kind === 'product' ? await loadStore(kind, slug) : null
    const meta = metaFor(kind, slug, store)
    body = render(html, meta)
    status = meta.status ?? 200
  } catch {
    // Keep the plain page
  }
  return new Response(body, {
    status,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      // Vercel's cache keeps each page for 5 minutes (changes in the admin show within that), then refreshes it in the background
      'Cache-Control': 'public, max-age=0, s-maxage=300, stale-while-revalidate=86400',
    },
  })
}
