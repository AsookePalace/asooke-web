// Text and tiles rise gently into place as they scroll into view (the user asked for "all texts to animate in").
//
// It works on the page as rendered, so pages need no changes: headings, paragraphs and list items in the page and
// footer, plus anything marked data-reveal (product cards, category tiles). Rules, so it can never get in the way:
// - It fails open: an element is only hidden once it's being watched, and anything that can't be watched shows.
// - Nothing inside forms, dialogs, live regions (the payment page's status), the header, or [data-no-reveal].
// - Visitors who ask for reduced motion get no animation at all.
// - React may redraw an element's classes at any time; that just shows it, which is fine.
import { useEffect } from 'react'

// Full class strings, so Tailwind generates them
const MOVING = ['transition-[opacity,translate]', 'duration-700', 'ease-out']
const HIDDEN = ['opacity-0', 'translate-y-4']
const STAGGER = ['delay-0', 'delay-100', 'delay-200', 'delay-300', 'delay-400']

const TARGETS = 'h1, h2, h3, h4, p, dt, dd, blockquote, [data-reveal]'
const SKIP = 'form, [role="dialog"], [aria-live], header, [data-no-reveal]'

const done = new WeakSet<Element>()

export function useReveal(roots: string, key: unknown) {
  useEffect(() => {
    if (typeof window === 'undefined' || !('IntersectionObserver' in window)) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let batch = 0
    let batchTimer: ReturnType<typeof setTimeout> | undefined
    const settle = new Map<Element, ReturnType<typeof setTimeout>>()
    // Only what this code hid is ever un-hidden by it
    const hidden = new Set<Element>()

    const show = (el: Element) => {
      // Items arriving together come in one after another
      const delay = STAGGER[Math.min(batch++, STAGGER.length - 1)]!
      clearTimeout(batchTimer)
      batchTimer = setTimeout(() => (batch = 0), 120)
      el.classList.add(delay)
      el.classList.remove(...HIDDEN)
      hidden.delete(el)
      // Once it has arrived, hand the element back exactly as it was (its own transitions work again)
      settle.set(
        el,
        setTimeout(() => el.classList.remove(...MOVING, delay), 1300),
      )
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          observer.unobserve(entry.target)
          show(entry.target)
        }
      },
      { threshold: 0 },
    )

    const watch = () => {
      for (const root of document.querySelectorAll(roots)) {
        for (const el of root.querySelectorAll(TARGETS)) {
          if (done.has(el)) continue
          done.add(el)
          if (el.closest(SKIP)) continue
          // A heading or paragraph inside a tile that animates as a whole moves with its tile
          if (!el.hasAttribute('data-reveal') && el.parentElement?.closest('[data-reveal]')) continue
          // Text that is already moved, faded or animated by its own classes is left as it is
          if (/(^|\s|:)(-?translate|rotate|scale|opacity-|transition|animate-)/.test(el.className)) continue
          // Already well above the screen (e.g. arriving by the back button): just show it
          if (el.getBoundingClientRect().bottom < 0) continue
          el.classList.add(...MOVING, ...HIDDEN)
          hidden.add(el)
          observer.observe(el)
        }
      }
    }

    // Now, and again whenever the page adds content (products loading, a section opening)
    const first = requestAnimationFrame(watch)
    let pending: number | undefined
    const mutations = new MutationObserver(() => {
      if (pending !== undefined) return
      pending = requestAnimationFrame(() => {
        pending = undefined
        watch()
      })
    })
    for (const root of document.querySelectorAll(roots)) mutations.observe(root, { childList: true, subtree: true })

    return () => {
      cancelAnimationFrame(first)
      if (pending !== undefined) cancelAnimationFrame(pending)
      mutations.disconnect()
      observer.disconnect()
      clearTimeout(batchTimer)
      // Leaving the page: nothing may stay hidden
      for (const el of hidden) el.classList.remove(...HIDDEN, ...MOVING)
      for (const t of settle.values()) clearTimeout(t)
    }
  }, [roots, key])
}
