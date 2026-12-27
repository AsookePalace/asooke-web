import { Link } from 'react-router'
import logo from '../assets/asooke-palace-logo.png'
import { collections } from '../data/catalog'
import { useStorefront } from '../state/storefront'
import { useStockPhotos } from '../data/photos'
import { ChatIcon } from './icons'
import { container, focusOnDark } from './layout'

type FooterLink = { label: string; to: string; external?: boolean }

const shopAndHelp: { title: string; links: FooterLink[] }[] = [
  {
    title: 'Shop',
    links: [
      { label: 'Shop All', to: '/shop' },
      { label: collections.new.name, to: '/shop/new' },
      { label: collections['aso-ebi'].name, to: '/shop/aso-ebi' },
      { label: 'Sewing and Consultations', to: '/services' },
    ],
  },
  {
    title: 'Help',
    links: [
      { label: 'FAQs', to: '/help/faqs' },
      { label: 'Shipping and Delivery', to: '/help/shipping' },
      { label: 'Returns and Exchanges', to: '/help/returns' },
      { label: 'Contact Us', to: '/contact' },
    ],
  },
]

const footerLink = `transition-colors hover:text-paper ${focusOnDark}`

export function Footer() {
  const { site, whatsappLink } = useStorefront()
  // Social profiles are set in the admin (Settings); until then the links are placeholders.
  const socials = [
    { label: 'Instagram', to: site.instagram },
    { label: 'TikTok', to: site.tiktok },
    { label: 'Facebook', to: site.facebook },
  ]
  const anySocial = socials.some((s) => s.to)
  const columns: { title: string; links: FooterLink[] }[] = [
    ...shopAndHelp,
    { title: 'Follow Us', links: socials.filter((s) => s.to || !anySocial).map((s) => ({ label: s.label, to: s.to || '#', external: true })) },
  ]
  return (
    <footer className="bg-wine-deep text-paper/75 print:hidden">
      <div className={`${container} pt-14 pb-8 lg:pt-20`}>
        <div className="grid gap-12 lg:grid-cols-[1.3fr_2fr] lg:gap-20">
          {/* Brand */}
          <div className="max-w-sm">
            <Link to="/" className={`inline-block ${focusOnDark}`}>
              <img src={logo} alt="Asòòkè Palace home" className="h-12 w-auto" />
            </Link>
            <p className="mt-5 text-ui/relaxed">
              Handwoven Aṣọ-Òkè for weddings, naming ceremonies and every special occasion in between. Beautifully crafted and delivered worldwide.
            </p>
            <a
              href={whatsappLink('Hello, Asòòkè Palace.')}
              target="_blank"
              rel="noreferrer"
              className={`mt-6 inline-flex items-center gap-2 bg-brass px-5 py-3 text-sm font-medium text-wine-deep transition-colors hover:bg-brass-deep ${focusOnDark}`}
            >
              <ChatIcon className="size-5" />
              Chat on WhatsApp
            </a>
            {site.showroomAddress && <p className="mt-4 text-sm">{site.showroomAddress}</p>}
            <p className={`${site.showroomAddress ? 'mt-1' : 'mt-4'} text-sm text-paper/50`}>{site.hours}</p>
          </div>

          {/* Link columns */}
          <nav aria-label="Footer" className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3">
            {columns.map((col) => (
              <div key={col.title}>
                <h2 className="text-sm font-bold tracking-wider text-paper uppercase">{col.title}</h2>
                <ul className="mt-4 space-y-2.5 text-ui">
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
          <p>© {new Date().getFullYear()} Asòòkè Palace. All Rights Reserved.</p>
          <p className="flex flex-wrap gap-x-5 gap-y-1">
            <span>Prices in Nigerian Naira</span>
            <Link to="/help/privacy" className={footerLink}>
              Privacy Policy
            </Link>
            <Link to="/help/terms" className={footerLink}>
              Terms of Sale
            </Link>
          </p>
          {useStockPhotos && (
            <Link to="/credits" className={footerLink}>
              Photo credits
            </Link>
          )}
          {/* The shop team's way into the admin; a plain link, since signing in needs an emailed link anyway */}
          <a href="/admin" className={footerLink}>
            Staff Sign In
          </a>
        </div>
      </div>
    </footer>
  )
}
