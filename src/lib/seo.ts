// Each page's title, description and main address, for search engines and the browser tab. The same rules run on
// Vercel before the page is sent (api/page.ts), so link previews and the first load match what's set here as
// visitors move around the site. Keep the two in step.
import { collections, formatPrice, isCollection, type Category, type Product } from '../data/catalog'

export const siteName = 'Asòòkè Palace'
export const siteUrl = 'https://asookepalace.com'
/** The client's own sentence (the footer). */
export const defaultDescription = 'Handwoven Aṣọ-Òkè for weddings, naming ceremonies and every special occasion in between. Beautifully crafted and delivered worldwide.'

export type PageMeta = { title: string; description: string; path: string; noindex?: boolean }

/** "COTTON ASOOKE" → "Cotton Asooke"; names already in mixed case stay as they are. */
export const displayName = (name: string) => (name === name.toUpperCase() ? name.toLowerCase().replace(/(^|[\s/(-])(\p{L})/gu, (_, a: string, b: string) => a + b.toUpperCase()) : name)

const titled = (name: string) => `${name} | ${siteName}`
/** Cut to about 155 characters at a word, for search results. */
export const clip = (text: string, max = 155) => {
  const t = text.replace(/\s+/g, ' ').trim()
  return t.length <= max ? t : `${t.slice(0, t.lastIndexOf(' ', max - 1)).replace(/[,.;:]$/, '')}…`
}

const helpTitles: Record<string, string> = {
  faqs: 'FAQs',
  shipping: 'Shipping and Delivery',
  returns: 'Returns and Exchanges',
  privacy: 'Privacy Policy',
  terms: 'Terms of Sale',
}

/** Pages search engines should leave out: personal, empty or endless (search results, filters). */
const privatePages = /^\/(bag|checkout|pay|search|credits)(\/|$)/

/** `product`: on a product page, the product (product pages call this once it has loaded). */
export function metaFor(pathname: string, data: { categories: Category[]; product?: Product }): PageMeta {
  const path = pathname.replace(/\/+$/, '') || '/'
  const [, first, second] = path.split('/')
  const home = { title: `${siteName} | Hand-Woven Aṣọ-Òkè`, description: defaultDescription, path: '/' }
  if (path === '/') return home
  if (privatePages.test(path)) return { ...home, title: titled(first === 'bag' ? 'Your Bag' : first === 'checkout' ? 'Checkout' : first === 'pay' ? 'Payment' : first === 'search' ? 'Search' : 'Photo Credits'), path, noindex: true }

  if (first === 'shop' && !second) return { title: titled('Shop All'), description: 'Every piece is handwoven to order. Explore the collection. Find your perfect weave.', path: '/shop' }
  if (first === 'shop' && second) {
    if (isCollection(second)) return { title: titled(collections[second].name), description: collections[second].intro, path }
    const category = data.categories.find((c) => c.slug === second)
    if (category) {
      const parent = data.categories.find((c) => c.slug === category.parent)
      const name = displayName(category.name)
      return { title: titled(parent ? `${name}, ${displayName(parent.name)}` : name), description: clip(category.intro || `Shop ${name} at ${siteName}: hand-woven aṣọ-òkè, delivered worldwide.`), path }
    }
  }
  if (first === 'product' && second) {
    const p = data.product?.id === second ? data.product : undefined
    if (p) {
      const price = `${formatPrice(p.price, 'NGN')}${p.priceNote ? ` ${p.priceNote}` : ''}`
      return { title: titled(p.name), description: clip(`${price}. ${p.description || `Hand-woven aṣọ-òkè from ${siteName}.`}`), path }
    }
  }
  if (first === 'services') return { title: titled('Sewing and Consultations'), description: 'Book sewing or a colour and style consultation with the Asòòkè Palace team, at the showroom, on a call or by video.', path }
  if (first === 'contact') return { title: titled('Contact Us'), description: 'Chat with Asòòkè Palace on WhatsApp, send us a message or visit the showroom.', path }
  if (first === 'help') {
    const topic = second ?? 'faqs'
    if (helpTitles[topic]) return { title: titled(helpTitles[topic]), description: defaultDescription, path: `/help/${topic}` }
  }
  return { title: titled('Page Not Found'), description: defaultDescription, path, noindex: true }
}

/** Puts a page's details into the document head (title, description, main address, robots). */
export function applyMeta(meta: PageMeta) {
  document.title = meta.title
  const head = document.head
  const tag = <T extends HTMLElement>(selector: string, make: () => T) => (head.querySelector(selector) as T | null) ?? head.appendChild(make())
  tag('meta[name="description"]', () => Object.assign(document.createElement('meta'), { name: 'description' })).setAttribute('content', meta.description)
  tag('link[rel="canonical"]', () => Object.assign(document.createElement('link'), { rel: 'canonical' })).setAttribute('href', `${siteUrl}${meta.path === '/' ? '/' : meta.path}`)
  const robots = head.querySelector('meta[name="robots"]')
  if (meta.noindex) tag('meta[name="robots"]', () => Object.assign(document.createElement('meta'), { name: 'robots' })).setAttribute('content', 'noindex')
  else robots?.remove()
}
