import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { ApiError, errorText } from '../lib/api'
import { SignedOut } from './client'

/** Runs an admin request; if the session has ended, goes to the sign-in page and resolves to undefined. */
function useAdminCall() {
  const navigate = useNavigate()
  return useCallback(
    async <T,>(request: () => Promise<T>): Promise<T | undefined> => {
      try {
        return await request()
      } catch (error) {
        if (error instanceof SignedOut) {
          navigate('/admin/login', { replace: true })
          return undefined
        }
        throw error
      }
    },
    [navigate],
  )
}

/**
 * Loads something from the API and keeps it in state. A new `key` loads again; while it loads, `data` keeps the
 * previous result so lists don't flash empty. Pass `null` to load nothing.
 */
export function useResource<T>(key: string | null, load: () => Promise<T>) {
  const call = useAdminCall()
  const loadRef = useRef(load)
  useEffect(() => {
    loadRef.current = load
  })
  const [state, setState] = useState<{ key: string | null; data?: T; error?: string }>({ key: null })
  const [version, setVersion] = useState(0)

  useEffect(() => {
    if (key === null) return
    let live = true
    call(() => loadRef.current())
      .then((data) => live && data !== undefined && setState({ key, data }))
      .catch((error) => live && setState((previous) => ({ key, data: previous.data, error: errorText(error) })))
    return () => {
      live = false
    }
  }, [call, key, version])

  const settled = state.key === key
  return {
    data: state.data,
    error: settled ? state.error : undefined,
    isLoading: key !== null && !settled,
    reload: useCallback(() => setVersion((v) => v + 1), []),
    setData: useCallback((data: T) => setState((previous) => ({ ...previous, data, error: undefined })), []),
  }
}

/** Runs a change (save, delete…) with a busy flag, a success toast and an error toast. */
export function useAction() {
  const call = useAdminCall()
  const [busy, setBusy] = useState(false)
  const run = useCallback(
    async <T,>(request: () => Promise<T>, success?: string): Promise<{ ok: true; data: T } | { ok: false; error: string | null; code?: string; status?: number }> => {
      setBusy(true)
      try {
        const data = await call(request)
        if (data === undefined) return { ok: false, error: null }
        if (success) toast.success(success)
        return { ok: true, data }
      } catch (error) {
        const message = errorText(error)
        toast.error(message)
        return { ok: false, error: message, code: error instanceof ApiError ? error.code : undefined, status: error instanceof ApiError ? error.status : undefined }
      } finally {
        setBusy(false)
      }
    },
    [call],
  )
  return { run, busy }
}
