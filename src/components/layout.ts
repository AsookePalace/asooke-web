// Shared class strings. Every page uses these so spacing, type and controls stay consistent.

// Site-wide horizontal padding and page width. Use these everywhere so edges line up.
export const gutter = 'px-6 sm:px-10 lg:px-14'
export const container = `mx-auto max-w-[90rem] ${gutter}`

export const focus = 'focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink'
export const focusOnDark = 'focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-paper'

// Vertical rhythm, used on every page: one spacing between sections (64px phone / 96px desktop),
// and the same amount at the bottom of a page before the footer. Don't hand-write section padding.
export const sectionY = 'py-16 lg:py-24'
export const sectionTop = 'pt-16 lg:pt-24'
export const pageBottom = 'pb-16 lg:pb-24'

// Content sections: same padding, narrow width option, title style and title-to-content gap
export const section = `${container} scroll-mt-24 ${sectionY}`
export const sectionInner = 'mx-auto max-w-6xl'
export const sectionTitle = 'font-display font-normal tracking-[-0.02em] text-3xl/tight text-wine-deep lg:text-4xl/tight'
/** Smaller section title for secondary sections (e.g. "You may also like" on product pages). */
export const sectionTitleSmall = 'font-display font-normal tracking-[-0.02em] text-2xl/tight text-wine-deep lg:text-[1.75rem]/tight'
export const afterTitle = 'mt-6 lg:mt-7'

// Buttons (square, sentence case, as in the hero)
const buttonBase = `inline-flex cursor-pointer items-center justify-center px-7 py-3.5 text-ui font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50`
// Gold main buttons with wine text, wine outlines for secondary ones (the client's colours, Dec 2026)
export const primaryButton = `${buttonBase} bg-brass text-wine-deep hover:bg-brass-deep ${focus}`
export const secondaryButton = `${buttonBase} border border-cloth-wine text-cloth-wine hover:bg-cloth-wine hover:text-paper ${focus}`
/** On photos and dark bands */
export const lightButton = `${buttonBase} bg-brass text-wine-deep hover:bg-brass-deep ${focusOnDark}`
export const textLink = `font-medium underline decoration-brass decoration-2 underline-offset-4 hover:text-cloth-wine ${focus}`

// Form fields
export const fieldLabel = 'block text-sm font-medium'
export const fieldHint = 'mt-1 text-sm text-muted'
export const fieldInput =
  'mt-1.5 block w-full border border-seam bg-paper px-4 py-3 text-field placeholder:text-muted focus:border-ink focus:outline-none'
