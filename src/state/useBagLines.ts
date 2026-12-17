import { useShop } from './shop'
import { useStorefront } from './storefront'

/** The bag's lines with their products, skipping any piece that's no longer sold. */
export function useBagLines() {
  const { bag } = useShop()
  const { productById } = useStorefront()
  const lines = bag.flatMap((line) => {
    const product = productById(line.productId)
    return product ? [{ ...line, product }] : []
  })
  return {
    lines,
    subtotal: lines.reduce((sum, l) => sum + l.product.price * l.quantity, 0),
    hasAsoEbi: lines.some((l) => l.product.category === 'aso-ebi'),
  }
}
