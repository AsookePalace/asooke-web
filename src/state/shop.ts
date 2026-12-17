import { createContext, useContext } from 'react'
import type { Colour, Currency } from '../data/catalog'

export type BagLine = {
  /** productId + colour, so the same piece in two colours is two lines */
  key: string
  productId: string
  colour: Colour
  quantity: number
}

export type Shop = {
  currency: Currency
  setCurrency: (c: Currency) => void
  bag: BagLine[]
  bagCount: number
  addToBag: (productId: string, colour: Colour, quantity: number) => void
  setQuantity: (key: string, quantity: number) => void
  removeFromBag: (key: string) => void
  /** Empties the bag, e.g. once an order is placed */
  clearBag: () => void
}

export const ShopContext = createContext<Shop | null>(null)

export function useShop() {
  const shop = useContext(ShopContext)
  if (!shop) throw new Error('useShop must be used inside <ShopProvider>')
  return shop
}
