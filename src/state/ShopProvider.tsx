import { useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Colour, Currency } from '../data/catalog'
import { ShopContext, type BagLine, type Shop } from './shop'

const storageKey = 'asooke-bag'

const readBag = (): BagLine[] => {
  try {
    return JSON.parse(localStorage.getItem(storageKey) ?? '[]') as BagLine[]
  } catch {
    return []
  }
}

/** Holds the bag (kept in localStorage so it survives a refresh) and the chosen currency. */
export function ShopProvider({ children }: { children: ReactNode }) {
  const [currency, setCurrency] = useState<Currency>('NGN')
  const [bag, setBag] = useState<BagLine[]>(readBag)

  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify(bag))
  }, [bag])

  const shop = useMemo<Shop>(
    () => ({
      currency,
      setCurrency,
      bag,
      bagCount: bag.reduce((n, l) => n + l.quantity, 0),
      addToBag: (productId: string, colour: Colour, quantity: number) =>
        setBag((lines) => {
          const key = `${productId}:${colour}`
          const existing = lines.find((l) => l.key === key)
          return existing
            ? lines.map((l) => (l.key === key ? { ...l, quantity: l.quantity + quantity } : l))
            : [...lines, { key, productId, colour, quantity }]
        }),
      setQuantity: (key: string, quantity: number) =>
        setBag((lines) => lines.map((l) => (l.key === key ? { ...l, quantity: Math.max(1, quantity) } : l))),
      removeFromBag: (key: string) => setBag((lines) => lines.filter((l) => l.key !== key)),
      clearBag: () => setBag([]),
    }),
    [currency, bag],
  )

  return <ShopContext.Provider value={shop}>{children}</ShopContext.Provider>
}
