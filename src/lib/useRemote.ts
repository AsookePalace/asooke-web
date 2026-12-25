import { useCallback, useEffect, useState } from 'react'
import { ApiError, errorText } from './api'

/**
 * Loads something from the API for `key` (null: nothing to load), and again whenever the key changes. While a new
 * key loads, `data` is undefined but `previous` keeps the last answer, so a list can stay on screen (dimmed) instead
 * of flashing empty. Answers for an older key are ignored.
 */
export function useRemote<T>(key: string | null, load: () => Promise<T>) {
  const [state, setState] = useState<{ key: string | null; data?: T; error?: string; notFound?: boolean }>({ key: null })
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    if (key === null) return
    let current = true
    load().then(
      (data) => current && setState({ key, data }),
      (error: unknown) => current && setState({ key, error: errorText(error), notFound: error instanceof ApiError && error.status === 404 }),
    )
    return () => {
      current = false
    }
    // `load` is a new function each render; `key` is what says the request changed
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, attempt])
  const mine = state.key === key ? state : undefined
  return {
    data: mine?.data,
    error: mine?.error,
    /** The API said there's no such thing (404), as opposed to not answering */
    notFound: mine?.notFound ?? false,
    loading: key !== null && !mine,
    previous: state.data,
    retry: useCallback(() => {
      setState((s) => ({ ...s, key: null }))
      setAttempt((n) => n + 1)
    }, []),
  }
}
