import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import logo from '../assets/asooke-palace-logo.png'
import { audiences, type AudienceSlug, type Currency } from '../data/catalog'
import { useShop } from '../state/shop'
import { useStorefront } from '../state/storefront'
import { useBagLines } from '../state/useBagLines'
import { container, focus, gutter } from './layout'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './Select'
import { BagIcon, ChatIcon, SearchIcon } from './icons'

// Direct links next to Shop
const navAudiences: AudienceSlug[] = ['women', 'men']

const utilityLinks = [
  { to: '/help/faqs', label: 'FAQs' },
  { to: '/contact', label: 'Contact' },
]

const iconButton = `grid size-10 cursor-pointer place-items-center rounded-full transition-colors hover:bg-shelf ${focus}`

/** The NGN / GBP / USD switch is hidden for now (prices show in the default currency). */
const showCurrency = false

function CurrencySelect({
  currency,
  onChange,
  className = '',
}: {
  currency: Currency
  onChange: (c: Currency) => void
  className?: string
}) {
  return (
    <Select value={currency} onValueChange={(v) => onChange(v as Currency)}>
      <SelectTrigger aria-label="Currency" className={className}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent align="end">
        <SelectItem value="NGN">NGN</SelectItem>
        <SelectItem value="GBP">GBP</SelectItem>
        <SelectItem value="USD">USD</SelectItem>
      </SelectContent>
    </Select>
  )
}

// The header is sticky: a soft shadow under it separates it from white sections scrolling beneath
export function Header() {
  const { whatsappLink } = useStorefront()
  const { currency, setCurrency: onCurrencyChange } = useShop()
  // Counted from what can actually be ordered, so removed pieces don't inflate it
  const { count: bagCount } = useBagLines()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)

  return (
    <header className="sticky top-0 z-30 bg-cream print:hidden shadow-[0_1px_0_rgb(0_0_0/0.05),0_8px_20px_-12px_rgb(0_0_0/0.25)]">
      {/* Main row: links left, logo centred, actions right (three columns so the logo stays truly centred) */}
      <div className={`${container} grid grid-cols-[1fr_auto_1fr] items-center gap-4 py-3 lg:py-3.5`}>
        <div className="flex items-center gap-1">
            <button
              type="button"
              className={`relative -ml-2 grid size-10 cursor-pointer place-items-center lg:hidden ${focus}`}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              onClick={() => setMenuOpen((o) => !o)}
            >
              {/* two long lines and a short one; they fold into a cross when open */}
              <span aria-hidden="true" className={`relative block h-3.5 w-6 transition-transform duration-300 motion-reduce:transition-none ${menuOpen ? 'scale-[0.7]' : ''}`}>
                <span className={`absolute top-0 left-0 h-0.5 w-6 bg-ink transition-transform duration-300 motion-reduce:transition-none ${menuOpen ? 'translate-y-1.5 rotate-45' : ''}`} />
                <span className={`absolute top-1.5 left-0 h-0.5 w-6 bg-ink transition-opacity duration-200 motion-reduce:transition-none ${menuOpen ? 'opacity-0' : ''}`} />
                <span className={`absolute top-3 left-0 h-0.5 bg-ink transition-[width,transform] duration-300 motion-reduce:transition-none ${menuOpen ? 'w-6 -translate-y-1.5 -rotate-45' : 'w-3.5'}`} />
              </span>
            </button>
          <nav aria-label="Main" className="hidden lg:block">
            <ul className="flex items-center gap-8 text-base font-medium">
              <li>
                <Link to="/shop" className={`underline-offset-4 hover:underline ${focus}`}>
                  Shop
                </Link>
              </li>
              {navAudiences.map((slug) => (
                <li key={slug}>
                  <Link to={`/shop/${slug}`} className={`underline-offset-4 hover:underline ${focus}`}>
                    {audiences[slug].name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          {/* Search sits with the shop links (desktop) and by the menu button (phones), at the user's request */}
          <button type="button" className={`${iconButton} lg:ml-5`} aria-label="Search" aria-expanded={searchOpen} onClick={() => setSearchOpen((o) => !o)}>
            <SearchIcon />
          </button>
        </div>

        <Link to="/" onClick={() => setMenuOpen(false)} className={`shrink-0 ${focus}`}>
          <img src={logo} alt="Asòòkè Palace home" className="h-10 w-auto sm:h-11" />
        </Link>

        <div className="flex items-center justify-end gap-1">
          {/* Desktop: Consultations sits on the right, before the WhatsApp button (the user asked for this) */}
          <Link to="/services" className={`mr-6 hidden text-base font-medium whitespace-nowrap underline-offset-4 hover:underline lg:block ${focus}`}>
            Consultations
          </Link>
          <a
            href={whatsappLink('Hello, Asòòkè Palace.')}
            target="_blank"
            rel="noreferrer"
            aria-label="Chat with us on WhatsApp (opens WhatsApp)"
            className={`grid size-10 place-items-center transition-colors hover:bg-shelf md:mr-3 md:flex md:h-auto md:w-auto md:items-center md:gap-2 md:bg-cloth-wine md:px-6 md:py-3.5 md:text-cream md:hover:bg-wine-deep ${focus}`}
          >
            <ChatIcon className="size-[1.375rem] md:size-[1.125rem]" />
            <span aria-hidden="true" className="hidden text-sm font-medium whitespace-nowrap md:inline">
              Chat on WhatsApp
            </span>
          </a>
          {/* currency (desktop; on mobile it's in the menu). Hidden for now at the user's request: set showCurrency to bring it back */}
          {showCurrency && <CurrencySelect currency={currency} onChange={onCurrencyChange} className="mr-2 hidden text-sm lg:inline-flex" />}
          <Link to="/bag" onClick={() => setMenuOpen(false)} className={`${iconButton} relative`} aria-label={`Bag, ${bagCount} ${bagCount === 1 ? 'item' : 'items'}`}>
            <BagIcon />
            {bagCount > 0 && (
              <span
                aria-hidden="true"
                className="absolute top-0.5 right-0.5 grid size-4 place-items-center rounded-full bg-gold text-micro font-semibold text-paper"
              >
                {bagCount > 99 ? '99+' : bagCount}
              </span>
            )}
          </Link>
        </div>
      </div>

      {searchOpen && (
        <form
          role="search"
          className="border-t border-seam"
          onSubmit={(e) => {
            e.preventDefault()
            const q = String(new FormData(e.currentTarget).get('q') ?? '').trim()
            if (!q) return
            setSearchOpen(false)
            setMenuOpen(false)
            navigate(`/search?q=${encodeURIComponent(q)}`)
          }}
        >
          <div className={`${container} flex items-center gap-3 py-3`}>
            <SearchIcon className="size-5 shrink-0 text-muted" />
            <label htmlFor="site-search" className="sr-only">
              Search the shop
            </label>
            <input
              id="site-search"
              name="q"
              type="search"
              autoFocus
              placeholder="Search gele, sanyan, aso ebi…"
              className="w-full bg-transparent py-1 text-field placeholder:text-muted focus:outline-none"
            />
          </div>
        </form>
      )}

      {/* Mobile menu: always mounted so it can slide open and closed (height via grid rows, plus a fade);
          inert when closed so its links can't be tabbed to. */}
      <div
        className={`grid transition-[grid-template-rows] duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none lg:hidden ${menuOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
        inert={!menuOpen}
      >
        <div className="min-h-0 overflow-hidden">
          <nav
            id="mobile-menu"
            aria-label="Main"
            className={`max-h-[80svh] overflow-y-auto border-t border-seam pt-4 pb-6 transition-[opacity,translate] duration-300 motion-reduce:transition-none ${gutter} ${menuOpen ? 'translate-y-0 opacity-100 delay-75' : '-translate-y-2 opacity-0'}`}
          >
            <ul className="flex flex-col gap-0.5 text-lg font-medium tracking-wide uppercase">
              {[{ to: '/shop', label: 'Shop' }, ...navAudiences.map((a) => ({ to: `/shop/${a}`, label: audiences[a].name })), { to: '/services', label: 'Sewing and Consultations' }, ...utilityLinks].map((l) => (
                <li key={l.label}>
                  <Link to={l.to} onClick={() => setMenuOpen(false)} className={`block py-1 ${focus}`}>
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
            {showCurrency && (
              <div className="mt-5 flex items-center gap-3 text-ui">
                Currency
                <CurrencySelect currency={currency} onChange={onCurrencyChange} className="border border-seam px-2 py-1" />
              </div>
            )}
          </nav>
        </div>
      </div>
    </header>
  )
}

/**
 * The gold strip above the header (scrolls away; the header stays). Height is fixed (h-9) because the homepage hero
 * subtracts it with the header's height: change both together.
 */
/** The client's two lines for the gold bar (Dec 2026). */
const announcements = ['Delivery Available Worldwide', 'Matching Fabrics Available for Groups of 10 or More']

/**
 * The gold bar above the header. Wide screens show both lines side by side; phones show one at a time, swapping every
 * 5 seconds (without the fade for reduced motion). Screen readers get both once, not the swapping.
 */
export function AnnouncementBar() {
  const [shown, setShown] = useState(0)
  useEffect(() => {
    const timer = window.setInterval(() => setShown((n) => (n + 1) % announcements.length), 5000)
    return () => window.clearInterval(timer)
  }, [])
  return (
    <div className="flex h-9 items-center justify-center bg-brass px-4 text-center text-note font-medium text-wine-deep print:hidden">
      <p className="sr-only">{announcements.join('. ')}.</p>
      <p aria-hidden="true" className="hidden items-center gap-5 sm:flex">
        {announcements.map((a, i) => (
          <span key={a} className="flex items-center gap-5">
            {i > 0 && <span className="size-1 rotate-45 bg-wine-deep" />}
            {a}
          </span>
        ))}
      </p>
      <p aria-hidden="true" className="relative grid w-full sm:hidden">
        {announcements.map((a, i) => (
          <span key={a} className={`col-start-1 row-start-1 transition-opacity duration-500 motion-reduce:transition-none ${i === shown ? 'opacity-100' : 'opacity-0'}`}>
            {a}
          </span>
        ))}
      </p>
    </div>
  )
}

