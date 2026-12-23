// Calls to the Asòòkè Palace API as the signed-in admin.
import { api, apiBase, ApiError } from '../lib/api'
import { clearSession, getSession } from './session'

/** Thrown when there's no session, or the API says it has ended. The admin then shows the sign-in page. */
export class SignedOut extends Error {}

function requireToken() {
  const session = getSession()
  if (!session) throw new SignedOut()
  return session.token
}

function signOutOn401(error: unknown): never {
  if (error instanceof ApiError && error.status === 401) {
    clearSession()
    throw new SignedOut()
  }
  throw error
}

/** A JSON request to /api/v1/admin/…; resolves to the response's `data`. */
export async function adminApi<T>(path: string, init: { method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE'; body?: unknown } = {}): Promise<T> {
  const token = requireToken()
  try {
    return await api<T>(`/admin${path}`, { ...init, token })
  } catch (error) {
    signOutOn401(error)
  }
}

/** Uploads a photo as the form field "file", reporting progress (photos can take a while on mobile data). */
export function adminUpload<T>(path: string, file: Blob, onProgress?: (fraction: number) => void) {
  const token = requireToken()
  return new Promise<T>((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', `${apiBase()}/api/v1/admin${path}`)
    xhr.setRequestHeader('Authorization', `Bearer ${token}`)
    xhr.responseType = 'json'
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress?.(e.loaded / e.total)
    xhr.onload = () => {
      const body = xhr.response as { success?: boolean; message?: string; code?: string; data?: T } | null
      if (xhr.status >= 200 && xhr.status < 300 && body?.success) return resolve(body.data as T)
      try {
        signOutOn401(new ApiError(xhr.status, body?.message ?? 'The upload failed. Please try again.', body?.code))
      } catch (error) {
        reject(error)
      }
    }
    xhr.onerror = () => reject(new ApiError(0, 'We couldn’t reach the server just now. Check your connection and try again.', 'NETWORK'))
    const form = new FormData()
    form.append('file', file)
    xhr.send(form)
  })
}

/** Downloads a file from the admin API (e.g. a CSV export) with the session, and saves it with its own name. */
export async function adminDownload(path: string) {
  const token = requireToken()
  let response: Response
  try {
    response = await fetch(`${apiBase()}/api/v1/admin${path}`, { headers: { Authorization: `Bearer ${token}` } })
  } catch {
    throw new ApiError(0, 'We couldn’t reach the server just now. Check your connection and try again.', 'NETWORK')
  }
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { message?: string; code?: string } | null
    signOutOn401(new ApiError(response.status, body?.message ?? 'The download failed. Please try again.', body?.code))
  }
  const name = /filename="?([^";]+)"?/.exec(response.headers.get('content-disposition') ?? '')?.[1] ?? 'export.csv'
  const url = URL.createObjectURL(await response.blob())
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
