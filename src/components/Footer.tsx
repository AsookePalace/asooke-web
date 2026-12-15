import { Link } from 'react-router'
import logo from '../assets/asooke-palace-logo.png'
import { audiences } from '../data/catalog'
import { useStockPhotos } from '../data/photos'
import { site, whatsappLink } from '../data/site'
import { ChatIcon } from './icons'
import { container, focusOnDark } from './layout'

type FooterLink = { label: string; to: string; external?: boolean }

// Replace the social links with the client's real profiles
const columns: { title: string; links: FooterLink[] }[] = [
  {
    title: 'Shop',
    links: [
      { label: 'Shop all', to: '/shop' },
      ...(['women', 'men'] as const).map((slug) => ({ label: audiences[slug].name, to: `/shop/${slug}` })),
    ],
  },
  {
    title: 'Help',
    links: [
      { label: 'FAQs', to: '/help/faqs' },
      { label: 'Shipping and delivery', to: '/help/shipping' },
      { label: 'Returns and exchanges', to: '/help/returns' },
      { label: 'Contact us', to: '/contact' },
    ],
  },
  {
    title: 'Follow us',
    links: [
      { label: 'Instagram', to: '#', external: true },
      { label: 'TikTok', to: '#', external: true },
      { label: 'Facebook', to: '#', external: true },
    ],
  },
]

const footerLink = `transition-colors hover:text-paper ${focusOnDark}`

export function Footer() {
  return (
    <footer className="bg-night text-paper/70">
      <div className={`${container} pt-14 pb-8 lg:pt-20`}>
        <div className="grid gap-12 lg:grid-cols-[1.3fr_2fr] lg:gap-20">
          {/* Brand */}
          <div className="max-w-sm">
            <Link to="/" className={`inline-block ${focusOnDark}`}>
              <img src={logo} alt="Asòòkè Palace home" className="h-12 w-auto" />
            </Link>
            <p className="mt-5 text-[15px]/relaxed">
              Hand-woven aṣọ-òkè for weddings, naming ceremonies and every big day in between. Delivered across Nigeria and abroad.
            </p>
            <a
              href={whatsappLink('Hello, Asòòkè Palace.')}
              target="_blank"
              rel="noreferrer"
              className={`mt-6 inline-flex items-center gap-2 bg-paper px-5 py-3 text-sm font-medium text-ink transition-colors hover:bg-shelf ${focusOnDark}`}
            >
              <ChatIcon className="size-4" />
              Chat on WhatsApp
            </a>
            <p className="mt-4 text-sm text-paper/50">{site.hours}</p>
          </div>

          {/* Link columns */}
          <nav aria-label="Footer" className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3">
            {columns.map((col) => (
              <div key={col.title}>
                <h2 className="text-sm font-bold text-paper">{col.title}</h2>
                <ul className="mt-4 space-y-2.5 text-[15px]">
                  {col.links.map((l) => (
                    <li key={l.label}>
                      {l.external ? (
                        <a href={l.to} className={footerLink}>
                          {l.label}
                        </a>
                      ) : (
                        <Link to={l.to} className={footerLink}>
                          {l.label}
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <div className="mt-14 flex flex-col gap-3 border-t border-paper/15 pt-6 text-sm text-paper/50 sm:flex-row sm:items-center sm:justify-between lg:mt-20">
          <p>© {new Date().getFullYear()} Asòòkè Palace. All rights reserved.</p>
          <p>Prices shown in naira, pounds or dollars</p>
          {useStockPhotos && (
            <Link to="/credits" className={footerLink}>
              Photo credits
            </Link>
          )}
        </div>
      </div>
    </footer>
  )
}
