import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { container, focus, primaryButton, sectionTop, textLink } from '../components/layout'
import { ColourHelp } from '../components/ColourHelp'
import { PhotoSlot } from '../components/PhotoSlot'
import { RadioGroup, RadioGroupItem } from '../components/RadioGroup'
import { PageHeader, ProductSection, QuantityStepper } from '../components/ui'
import { asoEbiMinimum, formatPrice, swatchClass, type Colour, type Product, isMadeToOrder } from '../data/catalog'
import { fetchProduct } from '../lib/catalogue'
import { applyMeta, metaFor } from '../lib/seo'
import { useRemote } from '../lib/useRemote'
import { Unreachable } from '../components/Unreachable'
import { photoFor } from '../data/photos'
import { useShop } from '../state/shop'
import { useStorefront } from '../state/storefront'
import { NotFoundPage } from './NotFound'

/** /product/:id: one photo beside a short buy column, then the piece's details and related pieces. */
export function ProductPage() {
  const { id = '' } = useParams()
  const { data, error, notFound, loading, retry } = useRemote(id || null, () => fetchProduct(id))
  const { categories } = useStorefront()
  // A piece that isn't sold: the "not found" title (found pieces set theirs in ProductView)
  useEffect(() => {
    if (notFound) applyMeta(metaFor(`/product/${id}`, { categories }))
  }, [notFound, id, categories])
  // Wait for it rather than flash "not found"; a piece that isn't sold (any more) is a 404
  if (loading) return <div aria-busy="true" className="min-h-[70svh]" />
  if (error && !notFound) return <Unreachable message={error} retry={retry} />
  if (!data) return <NotFoundPage />
  // key resets colour and guests when moving between products
  return <ProductView key={data.product.id} p={data.product} related={data.related} />
}

function ProductView({ p, related }: { p: Product; related: Product[] }) {
  const { whatsappLink, categoryBySlug, parentOf, categories } = useStorefront()
  // This page's title and description, now the product is here
  useEffect(() => applyMeta(metaFor(`/product/${p.id}`, { categories, product: p })), [p, categories])
  const { currency, addToBag } = useShop()
  const category = categoryBySlug(p.category) ?? { slug: p.category, name: 'Shop' }
  const mainCategory = parentOf(categoryBySlug(p.category))
  // Aso ebi is whatever is priced per guest: it needs a number of guests; everything else is added one at a time
  const perGuest = p.priceNote === 'per guest'
  const isAsoEbi = perGuest

  // a colour picked on the listing arrives as ?colour=
  const [params] = useSearchParams()
  const wanted = params.get('colour')
  const [colour, setColour] = useState<Colour>(p.colours.find((c) => c === wanted) ?? p.colours[0])
  const [guests, setGuests] = useState(asoEbiMinimum)
  const [added, setAdded] = useState(false)

  const madeToOrder = isMadeToOrder(p)
  const inStock = !!p.stock && p.stock > 0
  const leadTime = isAsoEbi
    ? 'Woven in one batch for your party. Allow about 6 weeks.'
    : inStock
      ? 'In stock and ready to send.'
      : 'Woven to order. Ready to send in 3 to 4 weeks.'
  const about = [
    { title: 'What’s included', body: p.size },
    {
      title: 'Made to order',
      body: isAsoEbi
        ? 'Every guest’s cloth is woven together so the colours match exactly. Tell us your event date and we’ll confirm it’s possible.'
        : 'Each piece is woven by hand when you order it, in the colour you choose.',
    },
    { title: 'Delivery', body: 'Delivered worldwide. You’ll see the delivery cost at checkout.' },
  ]

  return (
    <>
      <PageHeader
        crumbs={[
          { label: 'Shop', to: '/shop' },
          ...(mainCategory ? [{ label: mainCategory.name, to: `/shop/${mainCategory.slug}` }] : []),
          { label: category.name, to: `/shop/${category.slug}` },
          { label: p.name },
        ]}
      />

      {/* Photo and buy column */}
      <div className={`${container} grid gap-8 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-16`}>
        <div className="relative">
          <PhotoSlot brief={p.brief} src={p.image ?? photoFor(p.id)} backdrop className="aspect-[4/5] w-full" />
          {p.isNew && <span className="absolute top-4 right-4 bg-brass px-2.5 py-1 text-sm font-medium text-wine-deep">New</span>}
        </div>

        <div className="lg:sticky lg:top-32 lg:self-start lg:max-w-md">
          <Link to={`/shop/${category.slug}`} className={`text-sm text-muted hover:text-ink hover:underline ${focus}`}>
            {category.name}
          </Link>
          <h1 className="mt-2 font-display text-3xl/tight font-normal tracking-[-0.02em] lg:text-4xl/tight">{p.name}</h1>
          <p className="mt-3 text-xl tabular-nums">
            {formatPrice(p.price, currency)}
            {p.priceNote && <span className="text-base text-muted"> {p.priceNote}</span>}
          </p>
          {inStock && <p className="mt-2 text-sm">{p.stock} available</p>}
          {madeToOrder && (
            <p className="mt-3 border-l-2 border-brass pl-3 text-sm">
              <span className="font-medium">Out of stock, made to order.</span> You can still order it and we’ll weave it for you.
            </p>
          )}

          <form
            className="mt-8"
            onSubmit={(e) => {
              e.preventDefault()
              addToBag(p.id, colour, perGuest ? guests : 1)
              setAdded(true)
            }}
          >
            <fieldset>
              <legend className="text-sm">
                <span className="font-medium">Colour</span> <span className="text-muted">{colour}</span>
              </legend>
              <RadioGroup
                value={colour}
                onValueChange={(c) => {
                  setColour(c as Colour)
                  setAdded(false)
                }}
                aria-label="Colour"
                className="mt-3 flex flex-wrap gap-3"
              >
                {p.colours.map((c) => (
                  <RadioGroupItem
                    key={c}
                    value={c}
                    title={c}
                    aria-label={c}
                    className={`block size-9 rounded-full ring-1 ring-ink/15 outline-1 outline-offset-3 outline-transparent transition-[outline-color] hover:outline-seam focus-visible:outline-2 focus-visible:outline-ink data-[state=checked]:outline-ink ${swatchClass[c]}`}
                  />
                ))}
              </RadioGroup>
              <ColourHelp productName={p.name} colour={colour} asoEbi={isAsoEbi} />
            </fieldset>

            {perGuest && (
              <div className="mt-7">
                <p className="text-sm font-medium">Number of guests</p>
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                  <QuantityStepper
                    value={guests}
                    min={asoEbiMinimum}
                    label="Number of guests"
                    onChange={(n) => {
                      setGuests(n)
                      setAdded(false)
                    }}
                  />
                  <p className="text-sm text-muted tabular-nums">
                    {formatPrice(p.price * guests, currency)} for {guests} guests
                  </p>
                </div>
              </div>
            )}

            <button type="submit" className={`${primaryButton} mt-8 w-full`}>
              {added ? 'Added to bag' : 'Add to bag'}
            </button>
            <p role="status" className="mt-2 min-h-5 text-sm">
              {added && (
                <Link to="/bag" className={textLink}>
                  View bag
                </Link>
              )}
            </p>
          </form>

          <div className="mt-3 space-y-2 border-t border-seam pt-5 text-sm text-muted">
            <p>{leadTime}</p>
            <p>
              Questions?{' '}
              <a href={whatsappLink(`Hello, I’d like to ask about the ${p.name}.`)} target="_blank" rel="noreferrer" className={`text-ink ${textLink}`}>
                Chat on WhatsApp
              </a>
            </p>
          </div>
        </div>
      </div>

      {/* About this piece */}
      <section aria-labelledby="about-title" className={`${container} ${sectionTop}`}>
        <div className="grid gap-8 border-t border-seam pt-10 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-16">
          <div>
            <h2 id="about-title" className="font-display text-2xl font-normal tracking-[-0.02em] lg:text-3xl">
              About this piece
            </h2>
            <p className="mt-4 max-w-xl text-base/relaxed text-ink lg:text-lg/relaxed">{p.description}</p>
          </div>
          <dl className="grid gap-6 sm:grid-cols-3 lg:grid-cols-1">
            {about.map((d) => (
              <div key={d.title}>
                <dt className="text-sm font-bold">{d.title}</dt>
                <dd className="mt-1.5 text-ui/relaxed text-ink">{d.body}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <ProductSection id="related" title="You may also like" small products={related} links={[{ label: `More ${category.name.toLowerCase()}`, to: `/shop/${category.slug}` }]} />
    </>
  )
}
