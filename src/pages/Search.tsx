import { Link, useSearchParams } from 'react-router'
import { container, pageBottom, primaryButton } from '../components/layout'
import { PageHeader, ProductList } from '../components/ui'
import { categories } from '../data/catalog'
import { useStorefront } from '../state/storefront'

/** /search?q=: matches product names, descriptions and categories. */
export function SearchPage() {
  const [params] = useSearchParams()
  const { products } = useStorefront()
  const q = (params.get('q') ?? '').trim()
  const words = q.toLowerCase().split(/\s+/).filter(Boolean)
  const results = words.length
    ? products.filter((p) => {
        const text = `${p.name} ${p.description} ${categories.find((c) => c.slug === p.category)?.name} ${p.colours.join(' ')}`.toLowerCase()
        return words.every((w) => text.includes(w))
      })
    : []

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Search' }]}
        title={q ? `Results for “${q}”` : 'Search'}
        intro={q ? `${results.length} ${results.length === 1 ? 'piece' : 'pieces'} found` : 'Use the search in the header to find a piece.'}
      />
      <div className={`${container} ${pageBottom}`}>
        {results.length > 0 ? (
          <ProductList products={results} />
        ) : (
          q && (
            <div>
              <p className="text-ui text-muted">Try a simpler word like gele, sanyan or fila, or browse by category.</p>
              <Link to="/shop" className={`mt-6 ${primaryButton}`}>
                Browse the shop
              </Link>
            </div>
          )
        )}
      </div>
    </>
  )
}
