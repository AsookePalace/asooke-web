import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { ArrowIcon } from '../components/icons'
import { afterTitle, container, focus, lightButton, section, sectionInner } from '../components/layout'
import { PhotoSlot } from '../components/PhotoSlot'
import { Banner, ProductSection, SectionHeader } from '../components/ui'
import { photoFor } from '../data/photos'
import { asoEbiProducts, categories, kindLabels, type Kind } from '../data/catalog'

// AI-generated (Codex) cloth close-ups made for this site; they show regardless of the stock-photo switch
const heroSlides = [
  { src: '/brand/hero-1.jpg', alt: 'Wine and gold aṣọ-òkè in deep folds, a hand lifting the cloth' },
  { src: '/brand/hero-2.jpg', alt: 'Indigo and ivory aṣọ-òkè stretched out by hand against a dark wall' },
  { src: '/brand/hero-3.jpg', alt: 'Golden sanyan aṣọ-òkè draped in a diagonal sweep, held by hand in warm light' },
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
      <div className="relative h-[calc(100svh-4rem)] min-h-[32rem] w-full overflow-hidden bg-night lg:h-[calc(100svh-6.125rem)]">
        {heroSlides.map((s, i) => (
          <img
            key={s.src}
            src={s.src}
            alt={i === slide ? s.alt : ''}
            aria-hidden={i !== slide}
            fetchPriority={i === 0 ? 'high' : 'low'}
            className={`absolute inset-0 size-full object-cover transition-opacity duration-[1600ms] ease-in-out ${i === slide ? 'opacity-100' : 'opacity-0'}`}
          />
        ))}
      </div>
      {/* Darken the lower half so white type reads over any photo */}
      <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-night/70 via-night/20 to-transparent" />

      <div className="absolute inset-x-0 bottom-0">
        <div className={`${container} pb-10 lg:pb-16`}>
          <div className="max-w-2xl text-paper">
            <h1 className="font-display font-normal tracking-[-0.02em] text-4xl/[1.08] sm:text-5xl/[1.06] lg:text-6xl/[1.04]">
              Hand-woven <span className="whitespace-nowrap">aṣọ-òkè</span> for your biggest days
            </h1>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
              <Link to="/shop" className={lightButton}>
                Shop the collection
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

function Categories() {
  return (
    <section id="categories" aria-labelledby="categories-title" className={section}>
      <div className={sectionInner}>
        <SectionHeader id="categories-title" title="Shop by category" centred />
        <ul className={`${afterTitle} grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3`}>
          {categories.map((c, i) => (
            // Phones show the first four; the rest appear from tablet up
            <li key={c.slug} className={i >= 4 ? 'hidden sm:block' : undefined}>
              <Link to={`/shop/${c.slug}`} className={`group relative block ${focus} focus-visible:-outline-offset-2`}>
                <PhotoSlot brief={c.brief} src={photoFor(`cat-${c.slug}`)} backdrop focal="object-top" className="aspect-[4/5] transition-[filter] group-hover:brightness-95" />
                {/* With a photo, a dark fade keeps the white label readable */}
                {photoFor(`cat-${c.slug}`) && <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1/3 bg-linear-to-t from-night/70 to-transparent" />}
                <span className={`absolute right-14 bottom-4 left-4 text-base/snug font-medium sm:text-lg/snug ${photoFor(`cat-${c.slug}`) ? 'text-paper' : ''}`}>{c.name}</span>
                <span className="absolute right-4 bottom-4 grid size-8 place-items-center rounded-full bg-paper transition-transform group-hover:translate-x-0.5 sm:size-9">
                  <ArrowIcon />
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <Link to="/shop" className={`mt-6 block text-center text-ui font-medium underline underline-offset-4 sm:hidden ${focus}`}>
          See all categories
        </Link>
      </div>
    </section>
  )
}

const asoEbiKinds: Kind[] = ['gele', 'ipele', 'set', 'agbada-fila']

export function HomePage() {
  return (
    <>
      <Hero />
      <Categories />
      <Banner
        heading="h2"
        eyebrow="Aso ebi"
        title="Dress the whole party"
        subline="Matching cloth for 10 guests or more"
        cta={{ to: '/shop/aso-ebi', label: 'Shop aso ebi' }}
        brief="A bride seated in ivory aṣọ-òkè with four bridesmaids in matching dusty-rose aṣọ-òkè against a tall warm wall, two whispering and laughing"
        photo="banner-aso-ebi"
        textAt="top-left"
        focal="object-[72%_bottom] lg:object-[60%_bottom]"
        className="h-[clamp(30rem,48vw,52rem)]"
      />
      <ProductSection
        id="shop-aso-ebi"
        title="Shop aso ebi"
        products={asoEbiProducts}
        links={[
          ...asoEbiKinds.map((k) => ({ label: kindLabels[k], to: `/shop/aso-ebi?kind=${k}` })),
          { label: 'View all', to: '/shop/aso-ebi' },
        ]}
      />
      <Banner
        heading="h2"
        eyebrow="Our weavers"
        title="Woven strip by strip"
        subline="Every piece is made on a narrow loom, then sewn into full lengths"
        brief="Weaver at a narrow-strip loom, hands and shuttle in frame"
        photo="banner-weavers"
        textAt="bottom-left"
        className="h-[clamp(26rem,40vw,44rem)]"
      />
    </>
  )
}
