import { useState } from 'react'
import type { Product } from '../data/catalog'
import { errorText } from './api'
import { fetchProducts, pageSize } from './catalogue'
import { useRemote } from './useRemote'

/**
 * A list of products from the API, a page at a time: the first `initial` (a multiple of the page size, so coming
 * back to a list can show as many as before), then `more()` adds the next page. A new query starts again; a null
 * query loads nothing.
 */
export function usePagedProducts(query: Record<string, string | undefined> | null, initial = pageSize) {
  const key = query ? JSON.stringify(query) : null
  const first = useRemote(key, () => fetchProducts(query ?? {}, 1, initial))
  const [extra, setExtra] = useState<{ key: string | null; items: Product[] }>({ key: '', items: [] })
  const [more, setMore] = useState<{ key: string | null; busy: boolean; error?: string }>({ key: '', busy: false })
  const items = first.data ? [...first.data.items, ...(extra.key === key ? extra.items : [])] : []
  const moreState = more.key === key ? more : { busy: false, error: undefined }

  const loadMore = async () => {
    if (!first.data || !query || !key || moreState.busy) return
    setMore({ key, busy: true })
    try {
      const next = await fetchProducts(query, items.length / pageSize + 1)
      setExtra((e) => ({ key, items: [...(e.key === key ? e.items : []), ...next.items] }))
      setMore({ key, busy: false })
      return items.length + next.items.length
    } catch (error) {
      setMore({ key, busy: false, error: errorText(error) })
    }
  }

  return {
    items,
    total: first.data?.total ?? 0,
    counts: first.data?.counts,
    loading: first.loading,
    error: first.error,
    retry: first.retry,
    /** The last list shown, while a new query loads (kept on screen, dimmed) */
    previous: first.previous?.items,
    loadMore,
    loadingMore: moreState.busy,
    moreError: moreState.error,
  }
}
