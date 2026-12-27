import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { ArrowIcon } from '../components/icons'
import { afterTitle, container, focus, lightButton, primaryButton, section, sectionInner, textLink } from '../components/layout'
import { BlankTile, PhotoSlot } from '../components/PhotoSlot'
import { Banner, ProductSection, SectionHeader } from '../components/ui'
import { photoFor } from '../data/photos'
import { directionsLink, mapEmbedUrl } from '../data/site'
import { useStorefront } from '../state/storefront'

// AI-generated (Codex) cloth close-ups made for this site; they show regardless of the stock-photo switch
// The client's own model photos. Desktop gets a landscape version (the plain studio backdrop extended
// at the sides); phones get the original upright photo.
const heroSlides = [
  { src: '/brand/hero-1.jpg', portrait: '/brand/hero-1-portrait.jpg', alt: 'A woman in a sky-blue buba with a navy and blue striped aṣọ-òkè iro, ipele and gele' },
  { src: '/brand/hero-2.jpg', portrait: '/brand/hero-2-portrait.jpg', alt: 'A smiling woman with her arms open, in blue striped aṣọ-òkè iro, ipele and gele' },
  { src: '/brand/hero-3.jpg', portrait: '/brand/hero-3-portrait.jpg', alt: 'A woman in a plum aṣọ-òkè outfit and gele, holding a blue clutch' },
]

function Hero() {
  const [slide, setSlide] = useState(0)

  // Slow crossfade between the slides; reduced-motion users keep the first one
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const t = setInterval(() => setSlide((n) => (n + 1) % heroSlides.length), 6500)
    return () => clearInterval(t)
  }, [])

  return (
    <section className="relative">
      <div className="relative h-[calc(100svh-6.25rem)] min-h-[32rem] w-full overflow-hidden bg-night sm:h-[calc(100svh-6.5rem)] md:h-[calc(100svh-6.75rem)] lg:h-[calc(100svh-7rem)]">
        {heroSlides.map((s, i) => (
          <picture key={s.src}>
            <source media="(max-width: 639px)" srcSet={s.portrait} />
            <img
              src={s.src}
              alt={i === slide ? s.alt : ''}
              aria-hidden={i !== slide}
              fetchPriority={i === 0 ? 'high' : 'low'}
              className={`absolute inset-0 size-full object-cover object-[50%_20%] transition-opacity duration-[1600ms] ease-in-out ${i === slide ? 'opacity-100' : 'opacity-0'}`}
            />
          </picture>
        ))}
      </div>
      {/* Darken the lower half so white type reads over any photo */}
      <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-night/70 via-night/20 to-transparent" />

      <div className="absolute inset-x-0 bottom-0">
        <div className={`${container} pb-10 lg:pb-16`}>
          <div className="max-w-2xl text-paper">
            <h1 className="font-display font-normal tracking-[-0.02em] text-4xl/[1.08] sm:text-5xl/[1.06] lg:text-6xl/[1.04]">
              Handwoven <span className="whitespace-nowrap">Aṣọ-Òkè</span> for Your Biggest Days
            </h1>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
              <Link to="/shop" className={lightButton}>
                Shop the Collection
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

function Categories() {
  // Only categories with something in them: a tile that opens an empty page would look broken
  // Main categories only; each one's page has its sub-categories
  const { mainCategories, countIn } = useStorefront()
  const categories = mainCategories.filter((c) => countIn(c.slug) > 0)
  return (
    <section id="categories" aria-labelledby="categories-title" className={section}>
      <div className={sectionInner}>
        <SectionHeader id="categories-title" title="Shop by Category" centred />
        {categories.length === 0 ? (
          // None yet (or still loading): blank tiles keep the section's space; phones show four, like the real ones
          <ul aria-hidden="true" className={`${afterTitle} grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3`}>
            {[0, 1, 2, 3, 4, 5].map((n) => (
              <li key={n} data-reveal className={n >= 4 ? 'hidden sm:block' : undefined}>
                <BlankTile className="aspect-[4/5]" />
              </li>
            ))}
          </ul>
        ) : (
        <ul className={`${afterTitle} grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3`}>
          {categories.map((c, i) => {
            const photo = c.image || photoFor(`cat-${c.slug}`)
            return (
            // Phones show the first four; the rest appear from tablet up
            <li key={c.slug} data-reveal className={i >= 4 ? 'hidden sm:block' : undefined}>
              <Link to={`/shop/${c.slug}`} className={`group relative block ${focus} focus-visible:-outline-offset-2`}>
                <PhotoSlot brief={c.brief} src={photo} backdrop focal="object-top" className="aspect-[4/5] transition-[filter] group-hover:brightness-95" />
                {/* With a photo, a dark fade keeps the white label readable */}
                {photo && <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1/3 bg-linear-to-t from-night/70 to-transparent" />}
                <span className={`absolute right-14 bottom-4 left-4 text-base/snug font-medium sm:text-lg/snug ${photo ? 'text-paper' : ''}`}>{c.name}</span>
                <span className="absolute right-4 bottom-4 grid size-8 place-items-center rounded-full bg-paper transition-transform group-hover:translate-x-0.5 sm:size-9">
                  <ArrowIcon />
                </span>
              </Link>
            </li>
            )
          })}
        </ul>
        )}
        {categories.length > 0 && (
          <Link to="/shop" className={`mt-6 block text-center text-ui font-medium underline decoration-brass decoration-2 underline-offset-4 sm:hidden ${focus}`}>
            See All Categories
          </Link>
        )}
      </div>
    </section>
  )
}

/** Where the store is, with a map and directions (the client asked for the address on the homepage). Shows once an address is set in Settings. */
function VisitStore() {
  const { site, whatsappLink } = useStorefront()
  if (!site.showroomAddress) return null
  return (
    <section aria-labelledby="visit-title" className={section}>
      <SectionHeader id="visit-title" title="Visit Our Store" />
      <div className={`${afterTitle} grid gap-8 lg:grid-cols-12 lg:gap-10`}>
        <div className="lg:col-span-4">
          <address className="text-xl/relaxed not-italic lg:text-2xl/relaxed">{site.showroomAddress}</address>
          <p className="mt-3 text-sm text-muted">{site.hours}</p>
          <p className="mt-4 text-ui/relaxed">See the cloth up close, match colours for your party, or collect your order.</p>
          <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-4">
            <a href={directionsLink(site.mapQuery)} target="_blank" rel="noreferrer" className={primaryButton}>
              Get Directions
            </a>
            <a href={whatsappLink('Hello, I’d like to visit the store.')} target="_blank" rel="noreferrer" className={`text-sm ${textLink}`}>
              Chat on WhatsApp
            </a>
          </div>
        </div>
        <iframe
          title="Map showing where to find Asòòkè Palace"
          src={mapEmbedUrl(site.mapQuery, 16)}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          className="block h-72 w-full border-0 bg-shelf grayscale lg:col-span-8 lg:h-96"
        />
      </div>
    </section>
  )
}

export function HomePage() {
  // Aso ebi = pieces priced per guest, whatever category they're in. Until there are any, the row shows the latest
  // pieces under its own title (the user asked for this rather than blank cards), and switches back by itself.
  const { home } = useStorefront()
  const hasAsoEbi = home.asoEbi.length > 0
  const row = hasAsoEbi ? { title: 'Shop Aso Ebi', products: home.asoEbi, link: '/shop/aso-ebi' } : { title: 'Latest Pieces', products: home.latest, link: '/shop' }
  return (
    <>
      <Hero />
      <Categories />
      <Banner
        heading="h2"
        eyebrow="Aso ebi"
        title="Dress the Whole Party"
        subline="Matching cloth for 10 guests or more"
        cta={{ to: hasAsoEbi ? '/shop/aso-ebi' : '/shop', label: 'Shop' }}
        brief="A family in matching green, cream and gold striped aṣọ-òkè: a couple on a sofa beside a mother and her three daughters"
        photo="banner-aso-ebi"
        textAt="bottom-left"
        focal="object-[85%_40%] sm:object-center"
        className="h-[clamp(30rem,48vw,52rem)]"
      />
      <ProductSection
        id="shop-aso-ebi"
        title={row.title}
        products={row.products}
        links={[{ label: 'View All', to: row.link }]}
        keepSpace
      />
      <Banner
        heading="h2"
        eyebrow="Our weavers"
        title="Woven Strip by Strip"
        subline="Each piece is carefully woven on a narrow loom, then expertly sewn together to create a complete length of beautiful Aṣọ-Òkè fabric"
        brief="Close-up of a wine, navy and gold striped aṣọ-òkè kaftan with fringed pockets, worn"
        photo="banner-weavers"
        textAt="bottom-left"
        className="h-[clamp(26rem,40vw,44rem)]"
      />
      <VisitStore />
    </>
  )
}
