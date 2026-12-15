import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import logo from '../assets/asooke-palace-logo.png'
import { audiences, type AudienceSlug, type Currency } from '../data/catalog'
import { useShop } from '../state/shop'
import { container, focus, gutter } from './layout'
import { whatsappLink } from '../data/site'
import { BagIcon, ChatIcon, SearchIcon } from './icons'

// Direct links next to Shop
const navAudiences: AudienceSlug[] = ['women', 'men']

const utilityLinks = [
  { to: '/help/faqs', label: 'FAQs' },
  { to: '/contact', label: 'Contact' },
]

const iconButton = `grid size-10 cursor-pointer place-items-center rounded-full transition-colors hover:bg-shelf ${focus}`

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
    <label className={`flex items-center ${className}`}>
      <span className="sr-only">Currency</span>
      <select
        value={currency}
        onChange={(e) => onChange(e.target.value as Currency)}
        className={`cursor-pointer bg-transparent font-medium ${focus}`}
      >
        <option value="NGN">NGN</option>
        <option value="GBP">GBP</option>
        <option value="USD">USD</option>
      </select>
    </label>
  )
}

export function Header() {
  const { bagCount, currency, setCurrency: onCurrencyChange } = useShop()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)

  return (
    <header className="sticky top-0 z-30 bg-paper">
      {/* Utility row */}
      <div className="hidden border-b border-seam lg:block">
        <div className={`${container} flex items-center justify-end gap-6 py-1.5 text-xs text-muted`}>
          {utilityLinks.map((l) => (
            <Link key={l.label} to={l.to} className={`hover:text-ink ${focus}`}>
              {l.label}
            </Link>
          ))}
          <CurrencySelect currency={currency} onChange={onCurrencyChange} className="text-ink" />
        </div>
      </div>

      {/* Main row */}
      <div className={`${container} flex items-center gap-8 py-3`}>
        <Link to="/" onClick={() => setMenuOpen(false)} className={`shrink-0 ${focus}`}>
          <img src={logo} alt="Asòòkè Palace home" className="h-10 w-auto sm:h-11" />
        </Link>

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

        <div className="ml-auto flex items-center gap-1">
          <a
            href={whatsappLink('Hello, Asòòkè Palace.')}
            target="_blank"
            rel="noreferrer"
            aria-label="Chat with us on WhatsApp (opens WhatsApp)"
            className={`mr-2 grid size-10 place-items-center transition-colors hover:bg-shelf md:mr-4 md:flex md:h-auto md:w-auto md:items-center md:gap-2 md:bg-ink md:px-5 md:py-2.5 md:text-paper md:hover:bg-ink/85 ${focus}`}
          >
            <ChatIcon className="size-5 md:size-4" />
            <span aria-hidden="true" className="hidden text-sm font-medium md:inline">
              Chat on WhatsApp
            </span>
          </a>
          <button
            type="button"
            className={iconButton}
            aria-label="Search"
            aria-expanded={searchOpen}
            onClick={() => setSearchOpen((o) => !o)}
          >
            <SearchIcon />
          </button>
          <Link to="/bag" onClick={() => setMenuOpen(false)} className={`${iconButton} relative`} aria-label={`Bag, ${bagCount} ${bagCount === 1 ? 'item' : 'items'}`}>
            <BagIcon />
            {bagCount > 0 && (
              <span
                aria-hidden="true"
                className="absolute top-0.5 right-0.5 grid size-4 place-items-center rounded-full bg-gold text-[10px] font-semibold text-paper"
              >
                {bagCount > 99 ? '99+' : bagCount}
              </span>
            )}
          </Link>
          <button
            type="button"
            className={`ml-2 cursor-pointer text-[15px] font-medium lg:hidden ${focus}`}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            onClick={() => setMenuOpen((o) => !o)}
          >
            {menuOpen ? 'Close' : 'Menu'}
          </button>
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
              className="w-full bg-transparent py-1 text-[15px] placeholder:text-muted focus:outline-none"
            />
          </div>
        </form>
      )}

      {menuOpen && (
        <nav
          id="mobile-menu"
          aria-label="Main"
          className={`max-h-[80svh] overflow-y-auto border-t border-seam pt-4 pb-6 lg:hidden ${gutter}`}
        >
          <ul className="flex flex-col gap-1 font-display text-2xl font-medium tracking-[-0.01em]">
            {[{ to: '/shop', label: 'Shop' }, ...navAudiences.map((a) => ({ to: `/shop/${a}`, label: audiences[a].name })), ...utilityLinks].map((l) => (
              <li key={l.label}>
                <Link to={l.to} onClick={() => setMenuOpen(false)} className={`block py-1 ${focus}`}>
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-5 flex items-center gap-3 text-[15px]">
            Currency
            <CurrencySelect currency={currency} onChange={onCurrencyChange} className="border border-seam px-2 py-1" />
          </div>
        </nav>
      )}
    </header>
  )
}
