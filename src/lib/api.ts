// Client for the Asòòkè Palace API (the asooke-api folder): products, orders, messages and the admin area.
// Set VITE_API_URL (e.g. in .env.local or on Vercel) to use it. Without it the website runs on its built-in
// products and contact details, and checkout and the contact form say they aren't connected yet.
const configured = (import.meta.env.VITE_API_URL ?? '').trim().replace(/\/+$/, '')

/** Whether the website is connected to the API. */
export const apiConfigured = configured !== ''

/**
 * The API's second address, which doesn't go through Cloudflare (direct.<domain>, straight to the server). Some
 * networks can't reach Cloudflare's addresses: if the usual address can't be reached, the website checks this one and
 * uses it for the rest of the visit. Set VITE_API_FALLBACK_URL, or it's made from VITE_API_URL ("https://api.x" →
 * "https://direct.x") on the live site.
 */
const fallback = (() => {
  const set = (import.meta.env.VITE_API_FALLBACK_URL ?? '').trim().replace(/\/+$/, '')
  if (set) return set
  return import.meta.env.PROD && /^https:\/\/api\./.test(configured) ? configured.replace(/^https:\/\/api\./, 'https://direct.') : ''
})()

const ROUTE_KEY = 'asooke-api-route'
/** Which address this visit uses: null until a first request has worked (or the fallback was chosen earlier this visit). */
let route: 'usual' | 'fallback' | null = (() => {
  try {
    return fallback && sessionStorage.getItem(ROUTE_KEY) === fallback ? 'fallback' : null
  } catch {
    return null
  }
})()

/** The API address in use now (for the admin's uploads and downloads, which make their own requests). */
export const apiBase = () => (route === 'fallback' ? fallback : configured)

/** Whether an address answers at all, within `ms`. */
async function answers(base: string, ms: number) {
  try {
    return (await fetch(`${base}/health`, { cache: 'no-store', signal: AbortSignal.timeout(ms) })).ok
  } catch {
    return false
  }
}

/**
 * Sends a request on the address in use. Until one request has worked, the usual address gets a few seconds: a
 * network that can't reach it usually hangs rather than failing, and then the second address is tried.
 */
async function send(url: (base: string) => string, init: RequestInit): Promise<Response> {
  if (!fallback || route) return fetch(url(apiBase()), init)
  // Something that changes things (an order, a message) is never sent twice: find the address that answers first
  if ((init.method ?? 'GET') !== 'GET') {
    if (await answers(configured, 8000)) route = 'usual'
    else if (await answers(fallback, 8000)) switchToFallback()
    return fetch(url(apiBase()), init)
  }
  // The limit only covers getting an answer started: once the server replies, a slow download isn't cut off
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 8000)
  try {
    const response = await fetch(url(configured), { ...init, signal: controller.signal })
    clearTimeout(timer)
    route = 'usual'
    return response
  } catch (error) {
    clearTimeout(timer)
    if (!(await answers(fallback, 8000))) throw error
    switchToFallback()
    return fetch(url(fallback), init)
  }
}

/** Uses the second address for the rest of this visit. */
function switchToFallback() {
  route = 'fallback'
  try {
    sessionStorage.setItem(ROUTE_KEY, fallback)
  } catch {
    // Private browsing: it's tried again on the next visit
  }
}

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
    response = await send((base) => `${base}/api/v1${path}`, {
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
