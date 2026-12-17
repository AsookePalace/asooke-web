import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Search } from 'lucide-react'
import { adminApi } from '../client'
import { useResource } from '../hooks'
import { orderStatuses, orderStatusInfo, type Order, type OrderStatus } from '../types'
import { Badge, Empty, LoadError, Loading, PageTitle } from '../ui'
import { focusRing, inputClass } from '../styles'
import { naira, when } from '../format'

/** Every order from the website, newest first, filtered by status and searchable. */
export function OrdersPage() {
  const [params, setParams] = useSearchParams()
  const status = (orderStatuses as readonly string[]).includes(params.get('status') ?? '') ? (params.get('status') as OrderStatus) : undefined
  const q = params.get('q') ?? ''
  const [search, setSearch] = useState(q)
  const query = new URLSearchParams({ ...(status ? { status } : {}), ...(q ? { q } : {}) }).toString()
  const { data, error, reload, isLoading } = useResource(`/orders?${query}`, () => adminApi<Order[]>(`/orders?${query}`))

  const setFilter = (next: { status?: string; q?: string }) => {
    const p = new URLSearchParams(params)
    for (const [k, v] of Object.entries(next)) {
      if (v) p.set(k, v)
      else p.delete(k)
    }
    setParams(p, { replace: true })
  }

  return (
    <>
      <PageTitle title="Orders" description="Orders placed on the website. Open one to contact the customer and update its status." />

      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] lg:mx-0 lg:px-0">
          {[undefined, ...orderStatuses].map((s) => (
            <button
              key={s ?? 'all'}
              type="button"
              onClick={() => setFilter({ status: s })}
              aria-pressed={status === s}
              className={`shrink-0 cursor-pointer rounded-full border px-3.5 py-1.5 text-sm transition-colors ${focusRing} ${status === s ? 'border-cloth-wine bg-cloth-wine text-paper' : 'border-seam bg-paper hover:border-ink'}`}
            >
              {s ? orderStatusInfo[s].label : 'All'}
            </button>
          ))}
        </div>
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault()
            setFilter({ q: search.trim() })
          }}
          className="relative lg:w-72"
        >
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              if (!e.target.value) setFilter({ q: '' })
            }}
            placeholder="Name, phone or reference"
            aria-label="Search orders"
            className={`${inputClass} pl-9`}
          />
        </form>
      </div>

      {error && !data ? (
        <LoadError message={error} retry={reload} />
      ) : !data ? (
        <Loading />
      ) : data.length === 0 ? (
        <Empty title={q || status ? 'No orders match' : 'No orders yet'}>{q || status ? 'Try another filter.' : 'Orders placed on the website appear here.'}</Empty>
      ) : (
        <div className={`overflow-hidden rounded-lg border border-seam bg-paper transition-opacity ${isLoading ? 'opacity-60' : ''}`}>
          <table className="w-full text-left text-[15px]">
            <thead className="hidden border-b border-seam bg-shelf/60 text-sm text-muted md:table-header-group">
              <tr>
                <th className="px-5 py-3 font-medium">Customer</th>
                <th className="px-5 py-3 font-medium">Placed</th>
                <th className="px-5 py-3 font-medium">Pieces</th>
                <th className="px-5 py-3 text-right font-medium">Subtotal</th>
                <th className="px-5 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-seam">
              {data.map((o) => (
                <tr key={o.id} className="relative block hover:bg-shelf/50 md:table-row">
                  <td className="block px-5 pt-4 md:table-cell md:py-4">
                    <Link to={`/admin/orders/${o.id}`} className="font-medium after:absolute after:inset-0">
                      {o.customer.name}
                    </Link>
                    <span className="block text-sm text-muted">{o.reference}</span>
                  </td>
                  <td className="block px-5 text-sm text-muted md:table-cell md:py-4">{when(o.createdAt)}</td>
                  <td className="block px-5 text-sm md:table-cell md:py-4">{o.items.reduce((n, i) => n + i.quantity, 0)}</td>
                  <td className="block px-5 tabular-nums md:table-cell md:py-4 md:text-right">{naira(o.subtotal)}</td>
                  <td className="block px-5 pt-1 pb-4 md:table-cell md:py-4">
                    <Badge tone={orderStatusInfo[o.status].tone}>{orderStatusInfo[o.status].label}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}
