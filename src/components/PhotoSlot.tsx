/**
 * A photo, or a stand-in when there isn't one yet (warm clay backdrop by default, neutral `backdrop` for products). The brief says what the photo
 * should show, so the page doubles as a shot list, and is the alt text once a photo is in.
 * `dark` is for low-key shots that sit under white type.
 */
import clayBackdrop from '../assets/backdrop-clay.jpg'
import productBackdrop from '../assets/product-backdrop.jpg'

type PhotoSlotProps = {
  brief: string
  className?: string
  dark?: boolean
  briefAtBottom?: boolean
  /** Image URL. Without one, the grey placeholder shows. */
  src?: string
  /** Tailwind object-position class to choose the crop, e.g. "object-top" */
  focal?: string
  /** Placeholder on the neutral studio backdrop instead of flat grey (product and category photos) */
  backdrop?: boolean
}

export function PhotoSlot({ brief, className = '', dark = false, briefAtBottom = false, src, focal = 'object-center', backdrop = false }: PhotoSlotProps) {
  if (src) {
    return (
      <div className={`relative overflow-hidden bg-photo ${className}`}>
        <img src={src} alt={brief} loading="lazy" decoding="async" className={`absolute inset-0 size-full object-cover ${focal}`} />
      </div>
    )
  }
  if (backdrop) {
    return (
      <div className={`relative overflow-hidden bg-stone ${className}`} role="img" aria-label={`Photo to come: ${brief}`}>
        <img src={productBackdrop} alt="" className="absolute inset-0 size-full object-cover" />
        <p className={`absolute left-3 max-w-[80%] text-xs/snug text-ink/55 ${briefAtBottom ? 'bottom-3' : 'top-3'}`}>Photo: {brief}</p>
      </div>
    )
  }
  // Default placeholder: the warm clay studio backdrop with the shot brief (no image yet)
  return (
    <div className={`relative overflow-hidden bg-clay ${className}`} role="img" aria-label={`Photo to come: ${brief}`}>
      <img src={clayBackdrop} alt="" className="absolute inset-0 size-full object-cover" />
      <p className={`absolute left-3 max-w-[80%] text-xs/snug ${dark ? 'text-paper/60' : 'text-ink/55'} ${briefAtBottom ? 'bottom-3' : 'top-3'}`}>Photo: {brief}</p>
    </div>
  )
}

/**
 * An empty tile on the neutral studio backdrop, with no caption: keeps the space (and the page's rhythm) where
 * categories or products will appear, before the shop has any or while they load. Hidden from screen readers.
 */
export function BlankTile({ className = '' }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`relative overflow-hidden bg-stone ${className}`}>
      <img src={productBackdrop} alt="" className="absolute inset-0 size-full object-cover" />
    </div>
  )
}

