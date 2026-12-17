// Class strings shared by the admin pages.

export const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink'

const buttonBase = `inline-flex cursor-pointer items-center justify-center gap-2 rounded-md px-4 py-2.5 text-sm font-medium whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${focusRing}`
export const button = {
  primary: `${buttonBase} bg-brass text-wine-deep hover:bg-brass-deep`,
  secondary: `${buttonBase} border border-seam bg-paper text-ink hover:bg-shelf`,
  danger: `${buttonBase} border border-seam bg-paper text-danger hover:bg-danger-soft`,
  ghost: `${buttonBase} text-ink hover:bg-shelf`,
}

export const inputClass = `block w-full rounded-md border border-seam bg-paper px-3.5 py-2.5 text-[15px] placeholder:text-muted/70 focus:border-ink focus:outline-none disabled:bg-shelf disabled:text-muted`
