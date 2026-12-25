import { Link } from 'react-router'
import { container, focus, pageBottom, primaryButton, textLink } from '../components/layout'
import { PhotoSlot } from '../components/PhotoSlot'
import { PageHeader, QuantityStepper } from '../components/ui'
import { asoEbiMinimum, formatPrice, swatchClass, stockNote, stockSplit } from '../data/catalog'
import { photoFor } from '../data/photos'
import { useShop } from '../state/shop'
import { useBagLines } from '../state/useBagLines'
import { useStorefront } from '../state/storefront'
import { ColourHelp } from '../components/ColourHelp'

/** /bag: lines with quantity and remove, and an order summary. */
export function BagPage() {
  const { currency, setQuantity, removeFromBag } = useShop()
  const { lines, subtotal, hasAsoEbi, unavailable, loading, error, retry } = useBagLines()
  // Lines whose pieces are all in stock (products with a quantity set, and enough of it)
  const readyCount = lines.filter((l) => l.product.stock != null && stockSplit(l.product, l.quantity).toMake === 0).length
  const { deliveryOptions } = useStorefront()

  // The pieces' current details are on their way: wait rather than say the bag is empty
  if (loading) return <div aria-busy="true" className="min-h-[70svh]" />
  if (error) return <BagUnreachable message={error} retry={retry} />

  if (lines.length === 0) {
    return (
      <>
        <PageHeader crumbs={[{ label: 'Bag' }]} title="Your bag" />
        <div className={`${container} ${pageBottom}`}>
          <p className="text-lg">Your bag is empty.</p>
          <p className="mt-2 text-muted">Browse the collection to find your next piece.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/shop" className={primaryButton}>
              Shop the Collection
            </Link>
          </div>
        </div>
      </>
    )
  }

  return (
    <>
      <PageHeader crumbs={[{ label: 'Bag' }]} title="Your bag" />
      <div className={`${container} grid gap-10 ${pageBottom} lg:grid-cols-[1fr_22rem] lg:gap-16`}>
        {unavailable > 0 && (
          <p role="status" className="bg-shelf px-4 py-3 text-ui lg:col-span-2">
            {unavailable === 1 ? 'One piece in your bag is' : `${unavailable} pieces in your bag are`} no longer available in the colour you chose, so we’ve left{' '}
            {unavailable === 1 ? 'it' : 'them'} out. You can choose another colour on the product page.
          </p>
        )}
        <ul className="border-t border-seam">
          {lines.map((l) => {
            const min = l.product.priceNote === 'per guest' ? asoEbiMinimum : 1
            return (
              <li key={l.key} className="grid grid-cols-[6rem_1fr] gap-4 border-b border-seam py-6 sm:grid-cols-[8rem_1fr] sm:gap-6">
                <Link to={`/product/${l.product.id}`} className={focus} tabIndex={-1} aria-hidden="true">
                  <PhotoSlot brief={l.product.brief} src={l.product.image ?? photoFor(l.product.id)} backdrop className="aspect-[4/5] [&>p]:hidden" />
                </Link>
                <div className="flex flex-col gap-3">
                  <div className="flex flex-col gap-1 sm:flex-row sm:justify-between sm:gap-6">
                    <div>
                      <h2 className="text-ui font-medium">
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
                      {stockNote(l.product, l.quantity) && (
                        <p className="mt-1 text-sm">
                          {stockNote(l.product, l.quantity)} <span className="text-muted">(3 to 4 weeks)</span>
                        </p>
                      )}
                    </div>
                    <p className="text-ui tabular-nums sm:text-right">{formatPrice(l.product.price * l.quantity, currency)}</p>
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
          <dl className="mt-6 space-y-3 text-ui">
            <div className="flex justify-between gap-4">
              <dt>Subtotal</dt>
              <dd className="tabular-nums">{formatPrice(subtotal, currency)}</dd>
            </div>
            <div className="flex justify-between gap-4 text-muted">
              <dt>Delivery</dt>
              <dd>{deliveryOptions.length ? 'Chosen at checkout' : 'Confirmed with you'}</dd>
            </div>
          </dl>
          <p className="mt-6 border-t border-seam pt-6 text-sm/relaxed text-muted">
            {readyCount === lines.length && !hasAsoEbi
              ? 'Everything in your bag is in stock and ready to send.'
              : `${readyCount > 0 ? 'Pieces in stock are ready to send. Anything woven to order takes' : 'Every piece is woven to order. Allow'} 3 to 4 weeks${hasAsoEbi ? ', or about 6 weeks for aso ebi,' : ''} before dispatch.`}
          </p>
          <Link to="/checkout" className={`${primaryButton} mt-6 w-full`}>
            Check out
          </Link>
          <Link to="/shop" className={`mt-4 inline-block text-sm ${textLink}`}>
            Continue shopping
          </Link>
          <div className="mt-6 border-t border-seam pt-5">
            <ColourHelp asoEbi={hasAsoEbi} compact />
          </div>
        </aside>
      </div>
    </>
  )
}

/** The bag's pieces couldn't be checked (no connection): say so, with a retry. The bag itself is kept. */
export function BagUnreachable({ message, retry }: { message: string; retry: () => void }) {
  return (
    <>
      <PageHeader crumbs={[{ label: 'Bag' }]} title="Your bag" />
      <div className={`${container} ${pageBottom}`}>
        <p className="text-lg">{message}</p>
        <p className="mt-2 text-muted">Your bag is saved on this device.</p>
        <button type="button" onClick={retry} className={`${primaryButton} mt-8`}>
          Try Again
        </button>
      </div>
    </>
  )
}
