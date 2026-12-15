import { useState } from 'react'
import { Link } from 'react-router'
import { container, focus, primaryButton, textLink } from '../components/layout'
import { PhotoSlot } from '../components/PhotoSlot'
import { PageHeader, QuantityStepper } from '../components/ui'
import { asoEbiMinimum, formatPrice, productById, swatchClass } from '../data/catalog'
import { photoFor } from '../data/photos'
import { useShop } from '../state/shop'

/** /bag: lines with quantity and remove, and an order summary. */
export function BagPage() {
  const { bag, currency, setQuantity, removeFromBag } = useShop()
  const [checkoutNote, setCheckoutNote] = useState(false)

  const lines = bag.flatMap((line) => {
    const product = productById(line.productId)
    return product ? [{ ...line, product }] : []
  })
  const subtotal = lines.reduce((sum, l) => sum + l.product.price * l.quantity, 0)
  const hasAsoEbi = lines.some((l) => l.product.category === 'aso-ebi')

  if (lines.length === 0) {
    return (
      <>
        <PageHeader crumbs={[{ label: 'Bag' }]} title="Your bag" />
        <div className={`${container} pb-20 lg:pb-28`}>
          <p className="text-lg">Your bag is empty.</p>
          <p className="mt-2 text-muted">Browse the collection to find your next piece.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/shop" className={primaryButton}>
              Shop the collection
            </Link>
          </div>
        </div>
      </>
    )
  }

  return (
    <>
      <PageHeader crumbs={[{ label: 'Bag' }]} title="Your bag" />
      <div className={`${container} grid gap-10 pb-20 lg:grid-cols-[1fr_22rem] lg:gap-16 lg:pb-28`}>
        <ul className="border-t border-seam">
          {lines.map((l) => {
            const min = l.product.priceNote === 'per guest' ? asoEbiMinimum : 1
            return (
              <li key={l.key} className="grid grid-cols-[6rem_1fr] gap-4 border-b border-seam py-6 sm:grid-cols-[8rem_1fr] sm:gap-6">
                <Link to={`/product/${l.product.id}`} className={focus} tabIndex={-1} aria-hidden="true">
                  <PhotoSlot brief={l.product.brief} src={photoFor(l.product.id)} backdrop className="aspect-[4/5] [&>p]:hidden" />
                </Link>
                <div className="flex flex-col gap-3">
                  <div className="flex flex-col gap-1 sm:flex-row sm:justify-between sm:gap-6">
                    <div>
                      <h2 className="text-[15px] font-medium">
                        <Link to={`/product/${l.product.id}`} className={`hover:underline ${focus}`}>
                          {l.product.name}
                        </Link>
                      </h2>
                      <p className="mt-1 flex items-center gap-2 text-sm text-muted">
                        <span aria-hidden="true" className={`size-3 rounded-full ${swatchClass[l.colour]}`} />
                        {l.colour}, {l.product.size}
                      </p>
                      <p className="mt-1 text-sm text-muted tabular-nums">
                        {formatPrice(l.product.price, currency)} {l.product.priceNote ?? 'each'}
                      </p>
                    </div>
                    <p className="text-[15px] tabular-nums sm:text-right">{formatPrice(l.product.price * l.quantity, currency)}</p>
                  </div>
                  <div className="mt-auto flex flex-wrap items-center gap-x-6 gap-y-3">
                    <QuantityStepper
                      value={l.quantity}
                      min={min}
                      label={`${min > 1 ? 'Guests' : 'Quantity'} for ${l.product.name}`}
                      onChange={(n) => setQuantity(l.key, Math.max(min, n))}
                    />
                    <button type="button" onClick={() => removeFromBag(l.key)} className={`cursor-pointer text-sm text-muted underline underline-offset-4 hover:text-ink ${focus}`}>
                      Remove
                    </button>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>

        <aside aria-labelledby="summary-title" className="self-start bg-shelf p-6 lg:sticky lg:top-28 lg:p-8">
          <h2 id="summary-title" className="font-display font-normal tracking-[-0.02em] text-2xl">
            Order summary
          </h2>
          <dl className="mt-6 space-y-3 text-[15px]">
            <div className="flex justify-between gap-4">
              <dt>Subtotal</dt>
              <dd className="tabular-nums">{formatPrice(subtotal, currency)}</dd>
            </div>
            <div className="flex justify-between gap-4 text-muted">
              <dt>Delivery</dt>
              <dd>At checkout</dd>
            </div>
          </dl>
          <p className="mt-6 border-t border-seam pt-6 text-sm/relaxed text-muted">
            Every piece is woven to order. Allow 3 to 4 weeks{hasAsoEbi ? ', or about 6 weeks for aso ebi,' : ''} before dispatch.
          </p>
          {/* TODO(backend): start checkout via the Express API (create order, then redirect to payment) */}
          <button type="button" onClick={() => setCheckoutNote(true)} className={`${primaryButton} mt-6 w-full`}>
            Check out
          </button>
          <p role="status" className="mt-3 text-sm text-muted">
            {checkoutNote && 'Checkout opens once payments are connected.'}
          </p>
          <Link to="/shop" className={`mt-2 inline-block text-sm ${textLink}`}>
            Continue shopping
          </Link>
        </aside>
      </div>
    </>
  )
}
