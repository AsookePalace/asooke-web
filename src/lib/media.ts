// Photos are stored on Cloudflare R2 (images.asookepalace.com). Some Nigerian networks can't reach the Cloudflare
// addresses that domain uses, so on the live site photos are fetched through the website's own address instead:
// /media/<path> is passed on to R2 by Vercel (vercel.json). The stored address never changes; only what's shown.

const photoHost = 'https://images.asookepalace.com/'

/** The address to show a stored photo at. Locally (no Vercel in front) it's the stored address itself. */
export function shownImage(url: string): string
export function shownImage(url: string | null | undefined): string | null | undefined
export function shownImage(url: string | null | undefined) {
  if (!url || !import.meta.env.PROD || !url.startsWith(photoHost)) return url
  return `/media/${url.slice(photoHost.length)}`
}
