// The shop's products from the API, a page at a time (the API filters, sorts and counts; see asooke-api
// catalogue.service.ts). Pages ask for what they show; nothing loads the whole range.
import type { Colour, Product } from '../data/catalog'
import { api } from './api'
import { shownImage } from './media'

/** A product as the API sends it. */
export type ApiProduct = Omit<Product, 'isNew' | 'brief' | 'priceNote' | 'colours'> & { newIn: boolean; priceNote: string; colours: Colour[] }

export const fromApi = (p: ApiProduct): Product => ({
  ...p,
  image: shownImage(p.image),
  isNew: p.newIn,
  priceNote: p.priceNote || undefined,
  brief: p.name,
})

/** How many pieces each filter option would show, given the other groups' choices. */
export type FilterCounts = { category: Record<string, number>; colour: Record<string, number>; price: Record<string, number> }
export type ProductPage = { items: Product[]; total: number; counts: FilterCounts }

/** Products on each "page" of a list (the shop's "Show More" adds this many). */
export const pageSize = 24

/** A page of products. `query` holds the shop's filters as the API takes them (cat, colour, price, show, q, sort). */
export async function fetchProducts(query: Record<string, string | undefined>, page: number, limit = pageSize): Promise<ProductPage> {
  const qs = new URLSearchParams(Object.entries(query).filter((e): e is [string, string] => Boolean(e[1])))
  qs.set('page', String(page))
  qs.set('limit', String(limit))
  const data = await api<{ items: ApiProduct[]; total: number; counts: FilterCounts }>(`/products?${qs}`)
  return { ...data, items: data.items.map(fromApi) }
}

/** One product and up to four to suggest with it. */
export async function fetchProduct(slug: string) {
  const data = await api<{ product: ApiProduct; related: ApiProduct[] }>(`/products/${encodeURIComponent(slug)}`)
  return { product: fromApi(data.product), related: data.related.map(fromApi) }
}

/** The live pieces among these (a bag's); anything no longer sold is missing from the answer. */
export async function lookupProducts(ids: string[]): Promise<Product[]> {
  if (ids.length === 0) return []
  return (await api<ApiProduct[]>(`/products/lookup?ids=${ids.map(encodeURIComponent).join(',')}`)).map(fromApi)
}
