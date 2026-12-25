import { useEffect, useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { container, focus, pageBottom, primaryButton, textLink } from '../components/layout'
import { Checkbox } from '../components/Checkbox'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/Select'
import { Toggle } from '../components/Toggle'
import { PageBanner, ProductList, ShowMore } from '../components/ui'
import { Unreachable } from '../components/Unreachable'
import { collections, formatPrice, isCollection, swatchClass, type Category, type CategorySlug, type CollectionSlug, type Colour } from '../data/catalog'
import { pageSize, type FilterCounts } from '../lib/catalogue'
import { usePagedProducts } from '../lib/usePagedProducts'
import { useShop } from '../state/shop'
import { useStorefront } from '../state/storefront'
import { NotFoundPage } from './NotFound'

// ---- Filter model: everything lives in the URL (?cat=cotton-asooke,kente-asooke&colour=Gold&price=under-50&sort=price-asc).
// The API does the filtering, sorting, counting and paging (asooke-api catalogue.service.ts).

const priceBands = [
  { key: 'under-50', min: 0, max: 50000 },
  { key: '50-150', min: 50000, max: 150000 },
  { key: 'over-150', min: 150000, max: Infinity },
] as const
type PriceKey = (typeof priceBands)[number]['key']

const colourList = Object.keys(swatchClass) as Colour[]
/** How many colours the filter shows before "Show all colours". */
const coloursAtFirst = 12

const sorts = {
  featured: { label: 'Featured' },
  newest: { label: 'New in' },
  'price-asc': { label: 'Price, low to high' },
  'price-desc': { label: 'Price, high to low' },
}
type SortKey = keyof typeof sorts

// show: New In / Aso Ebi (/shop/new, /shop/aso-ebi); they have no sidebar group, only a removable chip
type Filters = { show: CollectionSlug[]; cat: CategorySlug[]; colour: Colour[]; price: PriceKey[] }
type Group = keyof Filters
const emptyFilters: Filters = { show: [], cat: [], colour: [], price: [] }
const collectionSlugs = Object.keys(collections) as CollectionSlug[]

const readList = <T extends string>(params: URLSearchParams, key: string, allowed: readonly T[]) =>
  (params.get(key) ?? '').split(',').filter((v): v is T => (allowed as readonly string[]).includes(v))


// ---- Filter panel (sidebar on desktop, sheet on mobile)

function FilterGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="border-b border-seam py-5 first:pt-0">
      <legend className="float-left mb-3 w-full text-sm font-bold">{title}</legend>
      <div className="clear-left">{children}</div>
    </fieldset>
  )
}

function CheckRow({ label, count, shown, checked, onChange }: { label: ReactNode; count: number; shown: number | string; checked: boolean; onChange: () => void }) {
  const disabled = count === 0 && !checked
  return (
    <label className={`flex cursor-pointer items-center gap-3 py-1.5 text-ui ${disabled ? 'cursor-default text-muted/60' : ''}`}>
      <Checkbox checked={checked} disabled={disabled} onCheckedChange={onChange} />
      <span className="flex-1">{label}</span>
      <span className="text-sm text-muted tabular-nums">{shown}</span>
    </label>
  )
}

function FilterPanel({ filters, toggle, counts }: { filters: Filters; toggle: (g: Group, v: string) => void; counts?: FilterCounts }) {
  const { currency } = useShop()
  const { categories, mainCategories, subcategoriesOf, countIn, colourCounts } = useStorefront()
  // How many pieces this option would show, given the other groups' choices (from the API; a main category counts its
  // sub-categories' too). Until the counts arrive, nothing is disabled.
  const count = (g: Group, v: string) => {
    if (!counts) return 1
    if (g === 'cat') return [v, ...categories.filter((c) => c.parent === v).map((c) => c.slug)].reduce((n, slug) => n + (counts.category[slug] ?? 0), 0)
    if (g === 'colour') return counts.colour[v] ?? 0
    return counts.price[v] ?? 0
  }
  const shownCount = (g: Group, v: string) => (counts ? count(g, v) : '')
  // Categories with nothing in them yet stay out of the list (unless ticked, e.g. from a link); sub-categories sit under their main one
  const listed = (c: Category) => countIn(c.slug) > 0 || filters.cat.includes(c.slug)
  const shownCategories = mainCategories.filter(listed)
  // Colours pieces come in, most used first (plus any ticked from a link)
  const [allColours, setAllColours] = useState(false)
  const uses = (c: Colour) => colourCounts[c] ?? 0
  const usedColours = colourList.filter((c) => filters.colour.includes(c) || uses(c) > 0).sort((a, b) => uses(b) - uses(a))
  const shownColours = allColours ? usedColours : usedColours.filter((c, i) => i < coloursAtFirst || filters.colour.includes(c))

  const priceLabel = (b: (typeof priceBands)[number]) =>
    b.min === 0
      ? `Under ${formatPrice(b.max, currency)}`
      : b.max === Infinity
        ? `Over ${formatPrice(b.min, currency)}`
        : `${formatPrice(b.min, currency)} to ${formatPrice(b.max, currency)}`

  return (
    <div>
      {shownCategories.length > 0 && (
        <FilterGroup title="Category">
          {shownCategories.map((c) => {
            const subs = subcategoriesOf(c.slug).filter(listed)
            return (
              <div key={c.slug}>
                <CheckRow label={c.name} count={count('cat', c.slug)} shown={shownCount('cat', c.slug)} checked={filters.cat.includes(c.slug)} onChange={() => toggle('cat', c.slug)} />
                {subs.length > 0 && (
                  <div className="ml-3 border-l border-seam pl-4">
                    {subs.map((s) => (
                      <CheckRow key={s.slug} label={s.name} count={count('cat', s.slug)} shown={shownCount('cat', s.slug)} checked={filters.cat.includes(s.slug)} onChange={() => toggle('cat', s.slug)} />
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </FilterGroup>
      )}
      <FilterGroup title="Colour">
        <div className="flex flex-wrap gap-2">
          {/* Only colours some piece comes in, most used first; the first few, then "Show all colours". Ticked ones always show. */}
          {shownColours.map((c) => {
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
        {usedColours.length > coloursAtFirst && (
          <button type="button" onClick={() => setAllColours((v) => !v)} aria-expanded={allColours} className={`mt-3 cursor-pointer text-sm underline underline-offset-4 ${focus}`}>
            {allColours ? 'Show fewer colours' : `Show all ${usedColours.length} colours`}
          </button>
        )}
      </FilterGroup>
      <FilterGroup title="Price">
        {priceBands.map((b) => (
          <CheckRow key={b.key} label={priceLabel(b)} count={count('price', b.key)} shown={shownCount('price', b.key)} checked={filters.price.includes(b.key)} onChange={() => toggle('price', b.key)} />
        ))}
      </FilterGroup>
    </div>
  )
}

// ---- Page

/** /shop and /shop/:category (a main category or a sub-category). The path pre-ticks a filter; any change moves to /shop?… with the full filter set. */
export function CollectionPage() {
  const { category: slug } = useParams()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { currency } = useShop()
  const { loading: storeLoading, categories, categoryBySlug, parentOf, subcategoriesOf, countIn, productCount } = useStorefront()
  const [sheetOpen, setSheetOpen] = useState(false)

  const pathCategory = categoryBySlug(slug)
  const validPath = !slug || Boolean(pathCategory) || isCollection(slug)

  const filters: Filters = {
    show: [...new Set([...(isCollection(slug) ? [slug] : []), ...readList(params, 'show', collectionSlugs)])],
    // The path's category, even before the categories have loaded (so its products can be asked for straight away)
    cat: [...new Set([...(pathCategory || (storeLoading && slug && !isCollection(slug)) ? [slug!] : []), ...readList(params, 'cat', categories.map((c) => c.slug))])],
    colour: readList(params, 'colour', colourList),
    price: readList(params, 'price', priceBands.map((b) => b.key)),
  }
  const sortKey: SortKey = (params.get('sort') as SortKey | null) ?? 'featured'
  // The products, from the API a page at a time. ?n= says how many were showing, so coming back from a product shows
  // as many again (up to 8 pages); changing a filter (go() below) leaves it out, so the list starts from the top.
  const initial = Math.min(8 * pageSize, Math.max(pageSize, Math.floor(Number(params.get('n')) / pageSize) * pageSize || pageSize))
  const query = { cat: filters.cat.join(','), colour: filters.colour.join(','), price: filters.price.join(','), show: filters.show.join(','), sort: sortKey === 'featured' ? undefined : sortKey }
  // Asks straight away, alongside the categories, unless the address ticks other categories (?cat=), which need
  // the category list to check; addresses that turn out not to be shop pages show "not found" once it's loaded
  const ready = storeLoading ? !params.has('cat') : validPath
  const list = usePagedProducts(ready ? query : null, initial)
  const shown = list.items
  const total = list.total
  const showMore = async () => {
    const showing = await list.loadMore()
    if (!showing) return
    const q = new URLSearchParams(params)
    q.set('n', String(showing))
    navigate({ search: q.toString() }, { replace: true, preventScrollReset: true })
  }

  // Close the mobile sheet with Escape
  useEffect(() => {
    if (!sheetOpen) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setSheetOpen(false)
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [sheetOpen])

  if (!validPath) return storeLoading ? <div aria-busy="true" className="min-h-[70svh]" /> : <NotFoundPage />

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

  // Title: a single category reads as its own page
  const activeCount = Object.values(filters).reduce((n, l) => n + l.length, 0)
  const heading = activeCount === 1 && filters.cat.length === 1 ? categoryBySlug(filters.cat[0]) : undefined
  const headingParent = parentOf(heading)
  // The page's title: a single category, or New In / Aso Ebi on their own
  const titled = heading ?? (activeCount === 1 && filters.show.length === 1 ? collections[filters.show[0]] : undefined)
  // On a category page: its main category's sub-categories as quick links ("All" is the main category)
  const family = heading ? (headingParent ?? heading) : undefined
  const familyLinks = family ? subcategoriesOf(family.slug).filter((c) => countIn(c.slug) > 0) : []

  const chips: { label: string; group: Group; value: string }[] = [
    ...filters.show.map((v) => ({ label: collections[v].name, group: 'show' as const, value: v })),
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
        title={titled ? titled.name : 'Shop All'}
        subline={titled ? titled.intro || headingParent?.intro || '' : 'Every piece is handwoven to order. Explore the collection. Find your perfect weave.'}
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
            {titled ? (
              <>
                <li>
                  <Link to="/shop" className={`hover:text-ink hover:underline ${focus}`}>
                    Shop
                  </Link>
                </li>
                <li aria-hidden="true">/</li>
                {headingParent && (
                  <>
                    <li>
                      <Link to={`/shop/${headingParent.slug}`} className={`hover:text-ink hover:underline ${focus}`}>
                        {headingParent.name}
                      </Link>
                    </li>
                    <li aria-hidden="true">/</li>
                  </>
                )}
                <li aria-current="page" className="text-ink">
                  {titled.name}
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
            {list.loading ? '…' : `${total} ${total === 1 ? 'piece' : 'pieces'}`}
          </p>
          <div className="hidden lg:block">{sortControl}</div>
        </div>
      </div>

      {family && familyLinks.length > 0 && (
        <nav aria-label={`${family.name} categories`} className={`${container} pt-2 pb-4`}>
          <ul className="-mx-1 flex gap-x-6 overflow-x-auto px-1 pb-1 text-ui [scrollbar-width:none]">
            {[{ slug: family.slug, name: `All ${family.name}` }, ...familyLinks].map((c) => {
              const current = c.slug === heading?.slug
              return (
                <li key={c.slug} className="shrink-0">
                  <Link
                    to={`/shop/${c.slug}`}
                    aria-current={current ? 'page' : undefined}
                    className={`block py-1 underline-offset-[6px] ${current ? 'text-ink underline decoration-gold decoration-2' : 'text-muted hover:text-ink'} ${focus}`}
                  >
                    {c.name}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>
      )}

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
            <FilterPanel filters={filters} toggle={toggle} counts={list.counts} />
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
              <>
                <ProductList products={shown} columns={3} />
                <ShowMore showing={shown.length} total={total} onMore={() => void showMore()} busy={list.loadingMore} error={list.moreError} />
              </>
            ) : list.loading || storeLoading ? (
              // The last list stays on screen, faded, while the new one loads
              list.previous?.length ? (
                <div aria-busy="true" className="pointer-events-none opacity-50 transition-opacity">
                  <ProductList products={list.previous} columns={3} />
                </div>
              ) : (
                <div aria-busy="true" className="min-h-[50svh]" />
              )
            ) : list.error ? (
              <Unreachable message={list.error} retry={list.retry} />
            ) : productCount === 0 ? (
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
              <FilterPanel filters={filters} toggle={toggle} counts={list.counts} />
            </div>
            <div className="flex gap-3 border-t border-seam px-6 py-4">
              <button type="button" onClick={() => go(emptyFilters)} className={`cursor-pointer px-2 text-sm underline underline-offset-4 ${focus}`}>
                Clear all
              </button>
              <button type="button" onClick={() => setSheetOpen(false)} className={`${primaryButton} flex-1`}>
                {list.loading ? 'Show pieces' : `Show ${total} ${total === 1 ? 'piece' : 'pieces'}`}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
