import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { formatPrice, listNames, maxQuantity, swatchClass, type Colour, type Product, isMadeToOrder } from '../data/catalog'
import { photoFor } from '../data/photos'
import { useShop } from '../state/shop'
import { afterTitle, container, focus, gutter, lightButton, secondaryButton, sectionTitle, sectionTitleSmall, sectionY } from './layout'
import { BlankTile, PhotoSlot } from './PhotoSlot'
import { RadioGroup, RadioGroupItem } from './RadioGroup'

/** Internal routes use the router; "#anchors" and external links use a plain <a>. */
export function SmartLink({ to, className, children }: { to: string; className?: string; children: ReactNode }) {
  if (to.startsWith('/')) {
    return (
      <Link to={to} className={className}>
        {children}
      </Link>
    )
  }
  return (
    <a href={to} className={className}>
      {children}
    </a>
  )
}

/** Section title, left-aligned with optional links on the right, or centred. */
export function SectionHeader({
  id,
  title,
  links = [],
  centred = false,
  small = false,
  onDark = false,
}: {
  id: string
  title: string
  links?: { label: string; to: string }[]
  centred?: boolean
  /** smaller title for secondary sections */
  small?: boolean
  /** on a coloured band: a light title */
  onDark?: boolean
}) {
  const titleClass = `${small ? sectionTitleSmall : sectionTitle} ${onDark ? 'text-cream!' : ''}`
  if (centred) {
    return (
      <h2 id={id} className={`text-center ${titleClass}`}>
        {title}
      </h2>
    )
  }
  return (
    // links sit on the right; on phones only the last one (e.g. "View all" or "More gele") shows
    <div className="flex items-end justify-between gap-4 sm:gap-8">
      <h2 id={id} className={titleClass}>
        {title}
      </h2>
      {links.length > 0 && (
        <nav aria-label={`${title} shortcuts`} className="shrink-0 whitespace-nowrap">
          <ul className="flex flex-wrap gap-x-5 gap-y-1 pb-1 text-sm lg:gap-x-7 lg:text-ui">
            {links.map((l, i) => {
              const last = i === links.length - 1
              return (
                <li key={l.label} className={last ? '' : 'hidden sm:list-item'}>
                  <SmartLink to={l.to} className={`underline-offset-4 hover:underline ${last ? 'font-medium underline' : ''} ${focus}`}>
                    {l.label}
                  </SmartLink>
                </li>
              )
            })}
          </ul>
        </nav>
      )}
    </div>
  )
}

type Crumb = { label: string; to?: string }

/** Top of every inner page: breadcrumbs, title and an optional short intro. */
export function PageHeader({ crumbs, title, intro, children }: { crumbs: Crumb[]; title?: string; intro?: string; children?: ReactNode }) {
  return (
    <header className={`${container} pt-8 lg:pt-12 ${title ? 'pb-8 lg:pb-10' : 'pb-6 lg:pb-8'}`}>
      <nav aria-label="Breadcrumb">
        <ol className="flex flex-wrap items-center gap-x-2 text-sm text-muted">
          {[{ label: 'Home', to: '/' }, ...crumbs].map((c, i, all) => (
            <li key={c.label} className="flex items-center gap-2">
              {c.to && i < all.length - 1 ? (
                <Link to={c.to} className={`hover:text-ink hover:underline ${focus}`}>
                  {c.label}
                </Link>
              ) : (
                <span aria-current="page" className="text-ink">
                  {c.label}
                </span>
              )}
              {i < all.length - 1 && <span aria-hidden="true">/</span>}
            </li>
          ))}
        </ol>
      </nav>
      {title && <h1 className="mt-5 font-display font-normal tracking-[-0.02em] text-4xl/tight lg:text-5xl/tight">{title}</h1>}
      {intro && <p className="mt-3 max-w-xl text-ui/relaxed lg:text-base/relaxed">{intro}</p>}
      {children}
    </header>
  )
}

type BannerProps = {
  id?: string
  heading: 'h1' | 'h2'
  eyebrow: string
  title: string
  subline?: string
  cta?: { to: string; label: string }
  brief: string
  className: string
  /** Key of the photo in data/photos.ts */
  photo?: string
  /** Where the text sits: centred (default) or top left, for photos with empty space up there */
  textAt?: 'centre' | 'top-left' | 'bottom-left'
  /** Tailwind object-position class for the photo crop */
  focal?: string
}

/** Full-width photo with centred eyebrow, large title, optional subline and a white button. */
export function Banner({ id, heading: Heading, eyebrow, title, subline, cta, brief, className, photo, textAt = 'centre', focal }: BannerProps) {
  const topLeft = textAt === 'top-left'
  const bottomLeft = textAt === 'bottom-left'
  return (
    <section id={id} className="relative scroll-mt-24">
      <PhotoSlot brief={brief} src={photo ? photoFor(photo) : undefined} focal={focal} className={`w-full bg-photo-deep ${className}`} />
      {bottomLeft ? (
        // dark fade rising from the bottom edge behind the text, top of the photo stays bright
        <>
          {/* warm, slightly muted grade over the whole photo so white type sits better */}
          <div className="pointer-events-none absolute inset-0 bg-night/15 mix-blend-multiply" />
          {/* deeper fade from the bottom, plus a soft dark pool behind the text in the bottom-left */}
          <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-night/85 via-night/40 via-40% to-transparent to-75%" />
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_65%_70%_at_12%_95%,rgb(0_0_0/0.55),rgb(0_0_0/0.2)_55%,transparent_80%)]" />
        </>
      ) : (
        <>
          {/* Light overall wash, plus a darker soft pool behind the text so the rest of the photo stays bright */}
          <div className={`pointer-events-none absolute inset-0 bg-night/20 ${topLeft ? 'hidden sm:block' : ''}`} />
          <div
            className={`pointer-events-none absolute inset-0 ${
              topLeft
                ? 'bg-[radial-gradient(ellipse_60%_55%_at_18%_22%,rgb(0_0_0/0.5),rgb(0_0_0/0.2)_60%,transparent_100%)] max-sm:bg-none'
                : 'bg-[radial-gradient(ellipse_55%_50%_at_50%_52%,rgb(0_0_0/0.55),rgb(0_0_0/0.25)_60%,transparent_100%)]'
            }`}
          />
        </>
      )}
      {/* top-left banners: on phones the text sits over the bottom of the photo, on a dark fade from below */}
      {topLeft && <div className="pointer-events-none absolute inset-x-0 bottom-0 h-3/4 bg-linear-to-t from-night/85 via-night/45 to-transparent sm:hidden" />}
      <div
        className={`absolute inset-0 flex flex-col text-paper ${gutter} ${
          topLeft
            ? 'items-start justify-end pb-10 text-left sm:mx-auto sm:max-w-[90rem] sm:justify-start sm:pt-16 sm:pb-0 lg:pt-20'
            : bottomLeft
              ? 'mx-auto max-w-[90rem] items-start justify-end pb-10 text-left sm:pb-14 lg:pb-20'
              : 'items-center justify-center text-center'
        }`}
      >
        <p className="text-tag font-semibold tracking-[0.12em] uppercase text-shadow-sm/30">{eyebrow}</p>
        <Heading className={`mt-3 font-display ${topLeft ? 'max-w-lg' : bottomLeft ? 'max-w-3xl' : 'max-w-4xl'} font-normal tracking-[-0.02em] text-4xl/[1.05] text-shadow-lg/30 sm:text-5xl/[1.05] lg:text-7xl/[1]`}>{title}</Heading>
        {subline && <p className="mt-3 max-w-md text-sm text-shadow-sm/40 sm:text-ui">{subline}</p>}
        {cta && (
          <SmartLink to={cta.to} className={`mt-8 ${lightButton}`}>
            {cta.label}
          </SmartLink>
        )}
      </div>
    </section>
  )
}

/** Separate swatches for the colours a piece can be made in, with the colour name (one colour) or count. Not a picker. */
export function ColourDots({ colours }: { colours: Colour[] }) {
  return (
    <span className="flex items-center gap-2.5">
      <span aria-hidden="true" className="flex items-center gap-1.5">
        {colours.map((c) => (
          <span key={c} title={c} className={`size-3.5 rounded-full ring-1 ring-ink/15 ring-offset-1 ring-offset-paper ${swatchClass[c]}`} />
        ))}
      </span>
      <span aria-hidden="true">{colours.length === 1 ? colours[0] : `${colours.length} colours`}</span>
      <span className="sr-only">Can be made in {listNames(colours.map((c) => c.toLowerCase()))}</span>
    </span>
  )
}

/**
 * One photo, name and price, then colour swatches. The photo and name link to the product page;
 * the swatches sit outside the link, so picking a colour stays on the listing. The chosen colour
 * is carried to the product page (?colour=) and pre-selected there.
 */
export function ProductCard({ product: p }: { product: Product }) {
  const { currency } = useShop()
  const [colour, setColour] = useState<Colour>(p.colours[0])
  const href = `/product/${p.id}${colour === p.colours[0] ? '' : `?colour=${encodeURIComponent(colour)}`}`
  return (
    <li data-reveal>
      <Link to={href} className={`group block ${focus}`}>
        <div className="relative">
          <PhotoSlot brief={p.brief} src={p.image ?? photoFor(p.id)} backdrop briefAtBottom className="aspect-[8/9] transition-[filter] group-hover:brightness-95" />
          {p.isNew && <span className="absolute top-3 right-3 bg-brass px-2 py-0.5 text-xs font-medium text-wine-deep">New</span>}
          {isMadeToOrder(p) && <span className="absolute top-3 left-3 bg-cream px-2 py-0.5 text-xs font-medium text-ink">Made to Order</span>}
        </div>

        <div className="mt-3 flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-3">
          <h3 className="text-ui/snug font-medium group-hover:underline group-hover:underline-offset-4">{p.name}</h3>
          <p className="shrink-0 text-ui/snug tabular-nums">
            {formatPrice(p.price, currency)}
          </p>
        </div>
      </Link>

      <div className="mt-2 hidden items-center text-note text-muted sm:flex">
        <div className="flex min-w-0 items-center gap-2.5">
          <RadioGroup value={colour} onValueChange={(c) => setColour(c as Colour)} aria-label={`Colour for ${p.name}`} className="flex items-center gap-1">
            {p.colours.map((c) => (
              <RadioGroupItem key={c} value={c} title={c} aria-label={c} className={`group grid size-6 place-items-center ${focus}`}>
                <span
                  aria-hidden="true"
                  className={`size-3.5 rounded-full ring-1 ring-ink/15 ring-offset-1 ring-offset-paper transition-shadow group-data-[state=checked]:ring-ink group-data-[state=checked]:ring-offset-2 ${swatchClass[c]}`}
                />
              </RadioGroupItem>
            ))}
          </RadioGroup>
          <span className="truncate" aria-live="polite">{colour}</span>
        </div>
      </div>
    </li>
  )
}

/** Under a long list: how many are showing, and a button for the next lot. Nothing once everything shows. */
export function ShowMore({ showing, total, onMore, busy = false, error }: { showing: number; total: number; onMore: () => void; busy?: boolean; error?: string }) {
  if (showing >= total) return null
  return (
    <div className="mt-12 flex flex-col items-center gap-4 text-center">
      <p className="text-sm text-muted" aria-live="polite">
        Showing {showing} of {total} pieces
      </p>
      <button type="button" onClick={onMore} disabled={busy} aria-busy={busy} className={`${secondaryButton} disabled:cursor-wait disabled:opacity-60`}>
        {busy ? 'Loading…' : 'Show More'}
      </button>
      {error && <p className="text-sm">{error}</p>}
    </div>
  )
}

/** Grid of product cards: 2 per row on mobile, 3 or 4 on desktop. */
export function ProductList({ products, columns = 4, className = '' }: { products: Product[]; columns?: 3 | 4; className?: string }) {
  return (
    <ul className={`grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-4 lg:gap-y-10 ${columns === 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'} ${className}`}>
      {products.map((p) => (
        <ProductCard key={p.id} product={p} />
      ))}
    </ul>
  )
}

/** Section title (left) with shortcut links (right) over a grid of product cards. */
export function ProductSection({
  id,
  title,
  products,
  links = [],
  small = false,
  keepSpace = false,
}: {
  id: string
  title: string
  products: Product[]
  links?: { label: string; to: string }[]
  small?: boolean
  /** With no products (none yet, or still loading), show blank cards in their place instead of leaving the section out */
  keepSpace?: boolean
}) {
  // Nothing to show (e.g. before the client has added products in that category): leave the section out, unless
  // the page keeps its space
  if (products.length === 0 && !keepSpace) return null
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={`${container} scroll-mt-24 ${sectionY}`}>
      <SectionHeader id={`${id}-title`} title={title} links={links} small={small} />
      {products.length > 0 ? <ProductList products={products} className={afterTitle} /> : <BlankProducts className={afterTitle} />}
    </section>
  )
}

/** Plus/minus number control used in the bag and on product pages. */
export function QuantityStepper({
  value,
  min = 1,
  max = maxQuantity,
  onChange,
  label,
}: {
  value: number
  min?: number
  max?: number
  onChange: (n: number) => void
  label: string
}) {
  const step = `grid size-11 cursor-pointer place-items-center text-lg transition-colors hover:bg-shelf disabled:cursor-not-allowed disabled:text-seam disabled:hover:bg-transparent ${focus} focus-visible:-outline-offset-2`
  return (
    <div className="inline-flex items-center border border-seam">
      <button type="button" className={step} onClick={() => onChange(value - 1)} disabled={value <= min} aria-label={`Fewer: ${label}`}>
        −
      </button>
      <input
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        value={value}
        aria-label={label}
        onChange={(e) => onChange(Math.min(max, Math.max(min, Number(e.target.value.replace(/\D/g, '')) || min)))}
        className="w-14 appearance-none bg-transparent text-center text-ui tabular-nums focus:outline-none [&::-webkit-inner-spin-button]:appearance-none"
      />
      <button type="button" className={step} onClick={() => onChange(value + 1)} disabled={value >= max} aria-label={`More: ${label}`}>
        +
      </button>
    </div>
  )
}

/** Full-width strip of four photos, two narrower and two wider, edge to edge (contact and FAQ pages). */
export function PhotoStrip({ photos }: { photos: { key: string; brief: string }[] }) {
  const size = 'aspect-square sm:aspect-[4/3] lg:aspect-auto lg:h-[22rem]'
  const widths = ['lg:col-span-2', 'lg:col-span-2', 'lg:col-span-3', 'lg:col-span-3']
  return (
    <div aria-hidden="true" className="grid grid-cols-2 gap-1 lg:grid-cols-10">
      {photos.slice(0, 4).map((ph, i) => (
        <PhotoSlot key={ph.key} brief={ph.brief} src={photoFor(ph.key)} focal="object-top" className={`${size} ${widths[i]}`} />
      ))}
    </div>
  )
}

/** Page header: full-width photo with a dark fade and the page title bottom left (FAQ, contact). */
export function PageBanner({
  eyebrow,
  title,
  subline,
  photo,
  brief,
  short = false,
  focal = 'object-[70%_center]',
}: {
  eyebrow: string
  title: string
  subline?: string
  photo: string
  brief: string
  short?: boolean
  /** Tailwind object-position for the photo crop */
  focal?: string
}) {
  return (
    <header className="relative">
      <PhotoSlot
        brief={brief}
        src={photoFor(photo)}
        focal={focal}
        className={`w-full ${short ? 'h-[clamp(16rem,26vw,24rem)]' : 'h-[clamp(20rem,34vw,32rem)]'}`}
      />
      <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-night/70 via-night/25 to-night/10" />
      <div className="absolute inset-x-0 bottom-0">
        <div className={`${container} pb-10 text-paper lg:pb-14`}>
          <p className="text-tag font-semibold tracking-[0.12em] uppercase text-shadow-sm/30">{eyebrow}</p>
          <h1 className="mt-3 font-display text-4xl/[1.05] tracking-[-0.02em] text-shadow-lg/30 sm:text-5xl/[1.05] lg:text-6xl/[1]">{title}</h1>
          {subline && <p className="mt-3 max-w-xl text-ui/relaxed text-shadow-sm/40">{subline}</p>}
        </div>
      </div>
    </header>
  )
}

/** Four blank product cards (a row on desktop, two rows on phones): the space products will fill. */
function BlankProducts({ className = '' }: { className?: string }) {
  return (
    <ul aria-hidden="true" className={`grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-4 lg:grid-cols-4 lg:gap-y-10 ${className}`}>
      {[0, 1, 2, 3].map((n) => (
        <li key={n} data-reveal>
          <BlankTile className="aspect-[8/9]" />
          <div className="mt-3 flex items-center justify-between gap-3">
            <span className="h-3 w-2/3 bg-shelf" />
            <span className="h-3 w-1/5 bg-shelf" />
          </div>
        </li>
      ))}
    </ul>
  )
}

