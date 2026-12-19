import { useEffect, useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { container, focus, pageBottom, primaryButton, textLink } from '../components/layout'
import { Checkbox } from '../components/Checkbox'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/Select'
import { Toggle } from '../components/Toggle'
import { PageBanner, ProductList } from '../components/ui'
import {
  audiences,
  formatPrice,
  isAudience,
  isFor,
  swatchClass,
  type AudienceSlug,
  type CategorySlug,
  type Colour,
  type Product,
} from '../data/catalog'
import { useShop } from '../state/shop'
import { useStorefront } from '../state/storefront'
import { NotFoundPage } from './NotFound'

// ---- Filter model: everything lives in the URL (?for=women&cat=gele,ipele&colour=Gold&price=under-50&sort=price-asc)

const priceBands = [
  { key: 'under-50', min: 0, max: 50000 },
  { key: '50-150', min: 50000, max: 150000 },
  { key: 'over-150', min: 150000, max: Infinity },
] as const
type PriceKey = (typeof priceBands)[number]['key']

const colourList = Object.keys(swatchClass) as Colour[]

const sorts = {
  featured: { label: 'Featured', sort: (list: Product[]) => list },
  newest: { label: 'New in', sort: (list: Product[]) => [...list].sort((a, b) => Number(!!b.isNew) - Number(!!a.isNew)) },
  'price-asc': { label: 'Price, low to high', sort: (list: Product[]) => [...list].sort((a, b) => a.price - b.price) },
  'price-desc': { label: 'Price, high to low', sort: (list: Product[]) => [...list].sort((a, b) => b.price - a.price) },
}
type SortKey = keyof typeof sorts

type Filters = { for: AudienceSlug[]; cat: CategorySlug[]; colour: Colour[]; price: PriceKey[] }
type Group = keyof Filters
const emptyFilters: Filters = { for: [], cat: [], colour: [], price: [] }

const readList = <T extends string>(params: URLSearchParams, key: string, allowed: readonly T[]) =>
  (params.get(key) ?? '').split(',').filter((v): v is T => (allowed as readonly string[]).includes(v))

const matches = (p: Product, f: Filters) =>
  (f.for.length === 0 || f.for.some((a) => isFor(p, a))) &&
  (f.cat.length === 0 || f.cat.includes(p.category)) &&
  (f.colour.length === 0 || f.colour.some((c) => p.colours.includes(c))) &&
  (f.price.length === 0 || f.price.some((k) => {
    const band = priceBands.find((b) => b.key === k)!
    return p.price >= band.min && p.price < band.max
  }))

// ---- Filter panel (sidebar on desktop, sheet on mobile)

function FilterGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="border-b border-seam py-5 first:pt-0">
      <legend className="float-left mb-3 w-full text-sm font-bold">{title}</legend>
      <div className="clear-left">{children}</div>
    </fieldset>
  )
}

function CheckRow({ label, count, checked, onChange }: { label: ReactNode; count: number; checked: boolean; onChange: () => void }) {
  const disabled = count === 0 && !checked
  return (
    <label className={`flex cursor-pointer items-center gap-3 py-1.5 text-ui ${disabled ? 'cursor-default text-muted/60' : ''}`}>
      <Checkbox checked={checked} disabled={disabled} onCheckedChange={onChange} />
      <span className="flex-1">{label}</span>
      <span className="text-sm text-muted tabular-nums">{count}</span>
    </label>
  )
}

function FilterPanel({ filters, toggle }: { filters: Filters; toggle: (g: Group, v: string) => void }) {
  const { currency } = useShop()
  const { products: allProducts, categories } = useStorefront()
  // How many pieces this option would show, given the other groups' choices
  // Categories with nothing in them yet stay out of the list (unless ticked, e.g. from a link)
  const shownCategories = categories.filter((c) => allProducts.some((p) => p.category === c.slug) || filters.cat.includes(c.slug))
  const count = (g: Group, v: string) => allProducts.filter((p) => matches(p, { ...filters, [g]: [v] } as Filters)).length

  const priceLabel = (b: (typeof priceBands)[number]) =>
    b.min === 0
      ? `Under ${formatPrice(b.max, currency)}`
      : b.max === Infinity
        ? `Over ${formatPrice(b.min, currency)}`
        : `${formatPrice(b.min, currency)} to ${formatPrice(b.max, currency)}`

  return (
    <div>
      <FilterGroup title="For">
        {(Object.keys(audiences) as AudienceSlug[]).map((a) => (
          <CheckRow key={a} label={a === 'women' ? 'Women' : 'Men'} count={count('for', a)} checked={filters.for.includes(a)} onChange={() => toggle('for', a)} />
        ))}
      </FilterGroup>
      {shownCategories.length > 0 && (
        <FilterGroup title="Category">
          {shownCategories.map((c) => (
            <CheckRow key={c.slug} label={c.name} count={count('cat', c.slug)} checked={filters.cat.includes(c.slug)} onChange={() => toggle('cat', c.slug)} />
          ))}
        </FilterGroup>
      )}
      <FilterGroup title="Colour">
        <div className="flex flex-wrap gap-2">
          {colourList.map((c) => {
            const checked = filters.colour.includes(c)
            const n = count('colour', c)
            return (
              <Toggle
                key={c}
                title={c}
                pressed={checked}
                disabled={n === 0 && !checked}
                onPressedChange={() => toggle('colour', c)}
                className={`flex items-center gap-2 rounded-full border border-seam py-1.5 pr-3 pl-1.5 text-sm transition-colors hover:border-ink disabled:opacity-40 disabled:hover:border-seam data-[state=on]:border-ink data-[state=on]:ring-1 data-[state=on]:ring-ink ${focus}`}
              >
                <span aria-hidden="true" className={`size-4 rounded-full ring-1 ring-ink/15 ${swatchClass[c]}`} />
                {c}
              </Toggle>
            )
          })}
        </div>
      </FilterGroup>
      <FilterGroup title="Price">
        {priceBands.map((b) => (
          <CheckRow key={b.key} label={priceLabel(b)} count={count('price', b.key)} checked={filters.price.includes(b.key)} onChange={() => toggle('price', b.key)} />
        ))}
      </FilterGroup>
    </div>
  )
}

// ---- Page

/** /shop, /shop/:category and /shop/women|men. The path pre-ticks a filter; any change moves to /shop?… with the full filter set. */
export function CollectionPage() {
  const { category: slug } = useParams()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { currency } = useShop()
  const { products: allProducts, loading: storeLoading, categories, categoryBySlug } = useStorefront()
  const [sheetOpen, setSheetOpen] = useState(false)

  const pathCategory = categoryBySlug(slug)
  const pathAudience = isAudience(slug) ? slug : undefined

  // Close the mobile sheet with Escape
  useEffect(() => {
    if (!sheetOpen) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setSheetOpen(false)
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [sheetOpen])

  if (slug && !pathCategory && !pathAudience) return storeLoading ? <div aria-busy="true" className="min-h-[70svh]" /> : <NotFoundPage />

  const filters: Filters = {
    for: [...new Set([...(pathAudience ? [pathAudience] : []), ...readList(params, 'for', ['women', 'men'] as const)])],
    cat: [...new Set([...(pathCategory ? [pathCategory.slug] : []), ...readList(params, 'cat', categories.map((c) => c.slug))])],
    colour: readList(params, 'colour', colourList),
    price: readList(params, 'price', priceBands.map((b) => b.key)),
  }
  const sortKey = (params.get('sort') as SortKey | null) ?? 'featured'
  const shown = (sorts[sortKey] ?? sorts.featured).sort(allProducts.filter((p) => matches(p, filters)))

  const go = (next: Filters, sort: string = sortKey) => {
    const q = new URLSearchParams()
    ;(Object.keys(next) as Group[]).forEach((g) => next[g].length && q.set(g, next[g].join(',')))
    if (sort !== 'featured') q.set('sort', sort)
    const qs = q.toString()
    navigate(`/shop${qs ? `?${qs}` : ''}`, { replace: true })
  }
  const toggle = (g: Group, v: string) => {
    const list = filters[g] as string[]
    go({ ...filters, [g]: list.includes(v) ? list.filter((x) => x !== v) : [...list, v] } as Filters)
  }

  // Title: a single category or audience reads as its own page
  const activeCount = Object.values(filters).reduce((n, l) => n + l.length, 0)
  const only = activeCount === 1
  const heading =
    only && filters.cat.length === 1
      ? categoryBySlug(filters.cat[0])
      : only && filters.for.length === 1
        ? audiences[filters.for[0]]
        : undefined

  const chips: { label: string; group: Group; value: string }[] = [
    ...filters.for.map((v) => ({ label: audiences[v].name, group: 'for' as const, value: v })),
    ...filters.cat.map((v) => ({ label: categoryBySlug(v)?.name ?? v, group: 'cat' as const, value: v })),
    ...filters.colour.map((v) => ({ label: v, group: 'colour' as const, value: v })),
    ...filters.price.map((v) => {
      const b = priceBands.find((x) => x.key === v)!
      return {
        label: b.min === 0 ? `Under ${formatPrice(b.max, currency)}` : b.max === Infinity ? `Over ${formatPrice(b.min, currency)}` : `${formatPrice(b.min, currency)}–${formatPrice(b.max, currency)}`,
        group: 'price' as const,
        value: v,
      }
    }),
  ]

  const sortControl = (
    <div className="flex items-center gap-2 text-sm">
      <span id="sort-label" className="text-muted">Sort by</span>
      <Select value={sortKey} onValueChange={(v) => go(filters, v)}>
        <SelectTrigger aria-labelledby="sort-label">
          <SelectValue />
        </SelectTrigger>
        <SelectContent align="end">
          {Object.entries(sorts).map(([key, s]) => (
            <SelectItem key={key} value={key}>
              {s.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )

  return (
    <>
      <PageBanner
        eyebrow="Shop"
        title={heading ? heading.name : 'Shop All'}
        subline={heading ? heading.intro : 'Every piece is handwoven to order. Explore the collection. Find your perfect weave.'}
        photo="shop-banner"
        brief="Close-up of black, purple and orange patterned aṣọ-òkè with a fringed edge"
        focal="object-center"
      />

      {/* Breadcrumb on the left; piece count and sort on the right */}
      <div className={`${container} flex flex-wrap items-center justify-between gap-x-8 gap-y-3 pt-6 pb-2 lg:pt-8`}>
        <nav aria-label="Breadcrumb">
          <ol className="flex flex-wrap items-center gap-x-2 text-sm text-muted">
            <li>
              <Link to="/" className={`hover:text-ink hover:underline ${focus}`}>
                Home
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            {heading ? (
              <>
                <li>
                  <Link to="/shop" className={`hover:text-ink hover:underline ${focus}`}>
                    Shop
                  </Link>
                </li>
                <li aria-hidden="true">/</li>
                <li aria-current="page" className="text-ink">
                  {heading.name}
                </li>
              </>
            ) : (
              <li aria-current="page" className="text-ink">
                Shop
              </li>
            )}
          </ol>
        </nav>
        <div className="flex items-center gap-6">
          <p className="text-sm text-muted" aria-live="polite">
            {shown.length} {shown.length === 1 ? 'piece' : 'pieces'}
          </p>
          <div className="hidden lg:block">{sortControl}</div>
        </div>
      </div>

      <div className={`${container} ${pageBottom}`}>
        {/* Mobile: filter button and sort */}
        <div className="flex items-center justify-between border-y border-seam py-3 lg:hidden">
          <button type="button" onClick={() => setSheetOpen(true)} className={`cursor-pointer text-sm font-medium underline underline-offset-4 ${focus}`}>
            Filter{activeCount > 0 && ` (${activeCount})`}
          </button>
          {sortControl}
        </div>

        <div className="grid gap-10 lg:grid-cols-[15rem_1fr] lg:gap-12 lg:border-t lg:border-seam lg:pt-8">
          <aside aria-label="Filters" className="hidden lg:block lg:sticky lg:top-28 lg:max-h-[calc(100svh-8rem)] lg:self-start lg:overflow-y-auto lg:pr-2">
            <FilterPanel filters={filters} toggle={toggle} />
          </aside>

          <div className="pt-6 lg:pt-0">
            {chips.length > 0 && (
              <div className="mb-6 flex flex-wrap items-center gap-2">
                {chips.map((c) => (
                  <button
                    key={`${c.group}-${c.value}`}
                    type="button"
                    onClick={() => toggle(c.group, c.value)}
                    aria-label={`Remove filter: ${c.label}`}
                    className={`flex cursor-pointer items-center gap-2 rounded-full bg-shelf px-3.5 py-1.5 text-sm transition-colors hover:bg-seam ${focus}`}
                  >
                    {c.label}
                    <span aria-hidden="true" className="text-base leading-none text-muted">
                      ×
                    </span>
                  </button>
                ))}
                <button type="button" onClick={() => go(emptyFilters)} className={`ml-1 cursor-pointer text-sm underline underline-offset-4 ${focus}`}>
                  Clear all
                </button>
              </div>
            )}

            {shown.length > 0 ? (
              <ProductList products={shown} columns={3} />
            ) : storeLoading ? (
              <div aria-busy="true" className="min-h-[50svh]" />
            ) : allProducts.length === 0 ? (
              <div className="py-12">
                <p className="text-lg">New pieces are on the way.</p>
                <p className="mt-2 text-muted">
                  Everything is woven to order.{' '}
                  <Link to="/contact" className={textLink}>
                    Get in touch
                  </Link>{' '}
                  to discuss what we can create for you.
                </p>
              </div>
            ) : (
              <div className="py-12">
                <p className="text-lg">No pieces match those filters.</p>
                <p className="mt-2 text-muted">
                  <button type="button" onClick={() => go(emptyFilters)} className={`cursor-pointer ${textLink}`}>
                    Clear all filters
                  </button>{' '}
                  or{' '}
                  <Link to="/contact" className={textLink}>
                    ask us to weave something
                  </Link>
                  .
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile filter sheet */}
      {sheetOpen && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Filters">
          <button type="button" aria-label="Close filters" onClick={() => setSheetOpen(false)} className="absolute inset-0 bg-night/40" />
          <div className="absolute inset-x-0 bottom-0 flex max-h-[85svh] flex-col bg-cream">
            <div className="flex items-center justify-between border-b border-seam px-6 py-4">
              <p className="text-lg font-bold">Filter</p>
              <button type="button" onClick={() => setSheetOpen(false)} className={`cursor-pointer text-sm font-medium ${focus}`}>
                Close
              </button>
            </div>
            <div className="overflow-y-auto px-6 pt-5">
              <FilterPanel filters={filters} toggle={toggle} />
            </div>
            <div className="flex gap-3 border-t border-seam px-6 py-4">
              <button type="button" onClick={() => go(emptyFilters)} className={`cursor-pointer px-2 text-sm underline underline-offset-4 ${focus}`}>
                Clear all
              </button>
              <button type="button" onClick={() => setSheetOpen(false)} className={`${primaryButton} flex-1`}>
                Show {shown.length} {shown.length === 1 ? 'piece' : 'pieces'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
