import { asoEbiMinimum, maxQuantity, type Product } from '../data/catalog'
import { lookupProducts } from '../lib/catalogue'
import { useRemote } from '../lib/useRemote'
import { useShop } from './shop'

/**
 * The bag's lines with their products, as they can be ordered now (fetched for just the pieces in the bag). Pieces no
 * longer sold, or no longer made in the chosen colour, are left out (and counted in `unavailable`); quantities are
 * kept within the shop's limits (e.g. at least 10 guests for aso ebi priced per guest). `loading` until the
 * pieces' details have arrived.
 */
export function useBagLines() {
  const { bag } = useShop()
  const ids = [...new Set(bag.map((l) => l.productId))].sort()
  const { data, loading, error, retry } = useRemote<Product[]>(ids.length ? ids.join(',') : null, () => lookupProducts(ids))
  const byId = new Map((data ?? []).map((p) => [p.id, p]))
  const orderable = (line: (typeof bag)[number]) => {
    const product = byId.get(line.productId)
    return product && product.colours.includes(line.colour) ? product : undefined
  }
  const unavailable = data ? bag.filter((line) => !orderable(line)).length : 0
  const lines = bag.flatMap((line) => {
    const product = orderable(line)
    if (!product) return []
    const min = product.priceNote === 'per guest' ? asoEbiMinimum : 1
    return [{ ...line, product, quantity: Math.min(maxQuantity, Math.max(min, line.quantity)) }]
  })
  return {
    lines,
    unavailable,
    loading,
    error,
    retry,
    count: lines.reduce((n, l) => n + l.quantity, 0),
    subtotal: lines.reduce((sum, l) => sum + l.product.price * l.quantity, 0),
    hasAsoEbi: lines.some((l) => l.product.priceNote === 'per guest'),
  }
}
