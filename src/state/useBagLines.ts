import { asoEbiCategory, asoEbiMinimum, maxQuantity } from '../data/catalog'
import { useShop } from './shop'
import { useStorefront } from './storefront'

/**
 * The bag's lines with their products, as they can be ordered now. Pieces no longer sold, or no longer made in the
 * chosen colour, are left out (and counted in `unavailable`); quantities are kept within the shop's limits
 * (e.g. at least 10 guests for aso ebi priced per guest).
 */
export function useBagLines() {
  const { bag } = useShop()
  const { productById, loading } = useStorefront()
  const orderable = (line: (typeof bag)[number]) => {
    const product = productById(line.productId)
    return product && product.colours.includes(line.colour) ? product : undefined
  }
  const unavailable = loading ? 0 : bag.filter((line) => !orderable(line)).length
  const lines = bag.flatMap((line) => {
    const product = orderable(line)
    if (!product) return []
    const min = product.priceNote === 'per guest' ? asoEbiMinimum : 1
    return [{ ...line, product, quantity: Math.min(maxQuantity, Math.max(min, line.quantity)) }]
  })
  return {
    lines,
    unavailable,
    count: lines.reduce((n, l) => n + l.quantity, 0),
    subtotal: lines.reduce((sum, l) => sum + l.product.price * l.quantity, 0),
    hasAsoEbi: lines.some((l) => l.product.category === asoEbiCategory),
  }
}
