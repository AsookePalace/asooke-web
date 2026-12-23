import { useState } from 'react'
import { Link } from 'react-router'
import { EyeOff, ImageOff, Plus, Search } from 'lucide-react'
import { swatchClass } from '../../data/catalog'
import { adminApi } from '../client'
import { useResource } from '../hooks'
import { useMe } from '../session'
import type { AdminCategory, AdminProduct } from '../types'
import { fallsUnder } from '../categoryTree'
import { Badge, Empty, LoadError, Loading, PageTitle } from '../ui'
import { button, focusRing, inputClass } from '../styles'
import { naira } from '../format'
import { shownImage } from '../../lib/media'

/** Every product, live or hidden, as a grid of cards. */
export function ProductsPage() {
  const { canWrite } = useMe()
  const { data, error, reload } = useResource('/products', () => adminApi<AdminProduct[]>('/products'))
  const categories = useResource('/categories', () => adminApi<AdminCategory[]>('/categories')).data ?? []
  const [category, setCategory] = useState<string>('all')
  // Main categories as filters; each one includes its sub-categories' products
  const mainCategories = categories.filter((c) => !c.parent)
  const inCategory = (slug: string) => {
    const chosen = categories.find((c) => c.slug === category)
    return chosen ? fallsUnder(slug, chosen, categories) : false
  }
  const [q, setQ] = useState('')

  const shown = (data ?? []).filter(
    (p) => (category === 'all' || inCategory(p.category)) && (!q.trim() || p.name.toLowerCase().includes(q.trim().toLowerCase())),
  )

  return (
    <>
      <PageTitle
        title="Products"
        description="What’s for sale on the website. Hidden products stay here but don’t show in the shop."
        actions={
          canWrite && (
            <Link to="/admin/products/new" className={button.primary}>
              <Plus className="size-4" aria-hidden="true" /> Add product
            </Link>
          )
        }
      />

      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] lg:mx-0 lg:px-0">
          {[{ slug: 'all', name: 'All' }, ...mainCategories].map((c) => (
            <button
              key={c.slug}
              type="button"
              onClick={() => setCategory(c.slug)}
              aria-pressed={category === c.slug}
              className={`shrink-0 cursor-pointer rounded-full border px-3.5 py-1.5 text-sm transition-colors ${focusRing} ${category === c.slug ? 'border-cloth-wine bg-cloth-wine text-paper' : 'border-seam bg-paper hover:border-ink'}`}
            >
              {c.name}
            </button>
          ))}
        </div>
        <div className="relative lg:w-64">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name" aria-label="Search products" className={`${inputClass} pl-9`} />
        </div>
      </div>

      {error && !data ? (
        <LoadError message={error} retry={reload} />
      ) : !data ? (
        <Loading />
      ) : shown.length === 0 ? (
        <Empty title={data.length ? 'No products match' : 'No products yet'}>{data.length ? 'Try another category or search.' : 'Add your first product to show it in the shop.'}</Empty>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
          {shown.map((p) => (
            <li key={p._id}>
              <Link to={`/admin/products/${p._id}`} className={`group block overflow-hidden rounded-lg border border-seam bg-paper transition-colors hover:border-ink ${focusRing}`}>
                <div className="relative aspect-[8/9] bg-stone">
                  {p.image ? (
                    <img src={shownImage(p.image)} alt="" loading="lazy" className={`size-full object-cover ${p.published ? '' : 'opacity-50'}`} />
                  ) : (
                    <span className="grid size-full place-items-center text-center text-xs text-muted">
                      <span>
                        <ImageOff className="mx-auto mb-1 size-5" aria-hidden="true" />
                        No photo yet
                      </span>
                    </span>
                  )}
                  <span className="absolute top-2 left-2 flex flex-wrap gap-1">
                    {!p.published && (
                      <Badge tone="grey">
                        <EyeOff className="mr-1 size-3" aria-hidden="true" /> Hidden
                      </Badge>
                    )}
                    {!p.category && <Badge tone="red">No category</Badge>}
                    {p.newIn && <Badge tone="amber">New</Badge>}
                  </span>
                </div>
                <div className="p-3">
                  <p className="truncate font-medium group-hover:underline">{p.name}</p>
                  <p className="mt-0.5 text-sm tabular-nums">
                    {naira(p.price)}
                    {p.priceNote && <span className="text-muted"> {p.priceNote}</span>}
                  </p>
                  <p className={`mt-0.5 text-sm ${p.stock === null ? 'text-warn' : 'text-muted'}`}>
                    {p.stock === null ? 'Quantity not set' : p.stock === 0 ? 'Out of stock (made to order)' : `${p.stock} available`}
                  </p>
                  <span className="mt-2 flex gap-1" aria-label={p.colours.join(', ')}>
                    {p.colours.map((c) => (
                      <span key={c} title={c} className={`size-3 rounded-full ring-1 ring-ink/10 ${swatchClass[c]}`} />
                    ))}
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
