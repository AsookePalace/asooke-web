// Client for the Asòòkè Palace API (the asooke-api folder): products, orders, messages and the admin area.
// Set VITE_API_URL (e.g. in .env.local or on Vercel) to use it. Without it the website runs on its built-in
// products and contact details, and checkout and the contact form say they aren't connected yet.
const configured = (import.meta.env.VITE_API_URL ?? '').trim().replace(/\/+$/, '')

/** Whether the website is connected to the API. */
export const apiConfigured = configured !== ''
export const API_BASE = configured

export class ApiError extends Error {
  readonly status: number
  readonly code?: string
  readonly fields?: { field: string; message: string }[]

  constructor(status: number, message: string, code?: string, fields?: { field: string; message: string }[]) {
    super(message)
    this.status = status
    this.code = code
    this.fields = fields
  }
}

const NETWORK_MESSAGE = 'We couldn’t reach Asòòkè Palace just now. Please check your connection and try again.'

/** A JSON request to /api/v1/…; resolves to the response's `data`. */
export async function api<T>(path: string, init: { method?: string; body?: unknown; token?: string | null } = {}): Promise<T> {
  if (!apiConfigured) throw new ApiError(0, 'This part of the website isn’t connected yet.', 'NOT_CONNECTED')
  let response: Response
  try {
    response = await fetch(`${API_BASE}/api/v1${path}`, {
      method: init.method ?? 'GET',
      headers: {
        ...(init.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(init.token ? { Authorization: `Bearer ${init.token}` } : {}),
      },
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
    })
  } catch {
    throw new ApiError(0, NETWORK_MESSAGE, 'NETWORK')
  }
  const body = await response.json().catch(() => null)
  if (!response.ok || !body?.success) {
    throw new ApiError(response.status, body?.message ?? NETWORK_MESSAGE, body?.code, body?.errors)
  }
  return body.data as T
}

/** A message to show for any error. */
export const errorText = (error: unknown) =>
  error instanceof ApiError ? error.message : error instanceof Error && error.message ? error.message : NETWORK_MESSAGE
