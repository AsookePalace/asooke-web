import { Link, useSearchParams } from 'react-router'
import { container, pageBottom, primaryButton } from '../components/layout'
import { PageHeader, ProductList, ShowMore } from '../components/ui'
import { Unreachable } from '../components/Unreachable'
import { usePagedProducts } from '../lib/usePagedProducts'

/** /search?q=: the API matches product names, descriptions, colours and categories; 24 at a time. */
export function SearchPage() {
  const [params] = useSearchParams()
  const q = (params.get('q') ?? '').trim()
  const list = usePagedProducts(q ? { q } : null)
  const results = q ? list.items : []

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Search' }]}
        title={q ? `Results for “${q}”` : 'Search'}
        intro={!q ? 'Use the search in the header to find a piece.' : list.loading ? 'Searching…' : `${list.total} ${list.total === 1 ? 'piece' : 'pieces'} found`}
      />
      <div className={`${container} ${pageBottom}`}>
        {!q ? null : list.loading ? (
          <div aria-busy="true" className="min-h-[40svh]" />
        ) : list.error ? (
          <Unreachable message={list.error} retry={list.retry} />
        ) : results.length > 0 ? (
          <>
            <ProductList products={results} />
            <ShowMore showing={results.length} total={list.total} onMore={() => void list.loadMore()} busy={list.loadingMore} error={list.moreError} />
          </>
        ) : (
          <div>
            <p className="text-ui text-muted">Try a simpler word like cotton, kente or caps, or browse by category.</p>
            <Link to="/shop" className={`mt-6 ${primaryButton}`}>
              Browse the shop
            </Link>
          </div>
        )}
      </div>
    </>
  )
}
