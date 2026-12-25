import { useReveal } from './lib/reveal'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { BrowserRouter, Route, Routes, useLocation, type Location } from 'react-router'
import logo from './assets/asooke-palace-logo.png'
import { Footer } from './components/Footer'
import { AnnouncementBar, Header } from './components/Header'
import { BagPage } from './pages/Bag'
import { CheckoutPage } from './pages/Checkout'
import { PayPage } from './pages/Pay'
import { CollectionPage } from './pages/Collection'
import { ServicesPage } from './pages/Services'
import { ContactPage } from './pages/Contact'
import { CreditsPage } from './pages/Credits'
import { HelpPage } from './pages/Help'
import { HomePage } from './pages/Home'
import { NotFoundPage } from './pages/NotFound'
import { ProductPage } from './pages/Product'
import { SearchPage } from './pages/Search'
import { ShopProvider } from './state/ShopProvider'
import { StorefrontProvider } from './state/StorefrontProvider'
import { useStorefront } from './state/storefront'
import { applyMeta, metaFor } from './lib/seo'

// The admin area is a separate download, only fetched when someone opens /admin.
const AdminApp = lazy(() => import('./admin/AdminApp'))

// Curtain transition: two black panels close from top and bottom, the page swaps behind them, then they open.
const CURTAIN_MS = 550

/** Filter and sort changes on the shop move between /shop/... and /shop?...: no curtain, keep the scroll position. */
const isShopToShop = (from: string, to: string) => from.startsWith('/shop') && to.startsWith('/shop')

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** New page: go to the top, or to the #anchor if the link has one. Runs on the page actually shown. */
function ScrollManager({ location }: { location: Location }) {
  const { pathname, hash } = location
  const previous = useRef(pathname)
  useEffect(() => {
    const from = previous.current
    previous.current = pathname
    if (from !== pathname && isShopToShop(from, pathname)) return
    if (hash) {
      document.getElementById(hash.slice(1))?.scrollIntoView()
    } else {
      window.scrollTo(0, 0)
    }
  }, [pathname, hash])
  return null
}

/** The page's title, description and main address (see lib/seo.ts). Product and category pages wait for the shop's data. */
function PageMeta({ location }: { location: Location }) {
  const { categories, loading } = useStorefront()
  // Product pages set their own once the product has loaded; category pages wait for the categories
  const own = location.pathname.startsWith('/product/')
  const waits = location.pathname.startsWith('/shop/')
  useEffect(() => {
    if (own || (waits && loading)) return
    applyMeta(metaFor(location.pathname, { categories }))
  }, [location.pathname, categories, loading, waits, own])
  return null
}

function Curtain({ closed }: { closed: boolean }) {
  const panel = `fixed inset-x-0 z-50 h-1/2 bg-wine-deep transition-transform duration-[550ms] ease-[cubic-bezier(0.76,0,0.24,1)]`
  return (
    <div aria-hidden="true" className={closed ? '' : 'pointer-events-none'}>
      <div className={`${panel} top-0 ${closed ? 'translate-y-0' : '-translate-y-full'}`} />
      <div className={`${panel} bottom-0 ${closed ? 'translate-y-0' : 'translate-y-full'}`} />
      <img
        src={logo}
        alt=""
        className={`fixed top-1/2 left-1/2 z-50 h-12 w-auto -translate-x-1/2 -translate-y-1/2 transition-opacity duration-300 ${closed ? 'opacity-100 delay-300' : 'opacity-0'}`}
      />
    </div>
  )
}

/** Text and tiles rise into place as they come into view (see lib/reveal.ts) */
function RevealText({ page }: { page: string }) {
  useReveal('main, footer', page)
  return null
}

function Shell() {
  const location = useLocation()
  // The page on screen. It only catches up with the URL once the curtain has closed.
  const [shown, setShown] = useState(location)
  const [closed, setClosed] = useState(false)

  const animate = location.pathname !== shown.pathname && !isShopToShop(shown.pathname, location.pathname) && !prefersReducedMotion()
  const displayed = animate ? shown : location

  useEffect(() => {
    if (!animate) {
      // Keep "shown" current for the next comparison
      const t = setTimeout(() => setShown(location))
      return () => clearTimeout(t)
    }
    const raf = requestAnimationFrame(() => setClosed(true))
    const swap = setTimeout(() => {
      setShown(location)
      setClosed(false)
    }, CURTAIN_MS + 100)
    return () => {
      cancelAnimationFrame(raf)
      clearTimeout(swap)
    }
  }, [animate, location])

  return (
    // Footer stays at the bottom of the screen on short pages
    <div className="flex min-h-svh flex-col">
      <ScrollManager location={displayed} />
      <PageMeta location={displayed} />
      <RevealText page={displayed.pathname} />
      <AnnouncementBar />
      <Header />
      <main className="flex-1">
        <Routes location={displayed}>
          <Route index element={<HomePage />} />
          <Route path="shop" element={<CollectionPage />} />
          <Route path="shop/:category" element={<CollectionPage />} />
          <Route path="product/:id" element={<ProductPage />} />
          <Route path="bag" element={<BagPage />} />
          <Route path="checkout" element={<CheckoutPage />} />
          <Route path="pay/:token" element={<PayPage />} />
          <Route path="help" element={<HelpPage />} />
          <Route path="help/:topic" element={<HelpPage />} />
          <Route path="contact" element={<ContactPage />} />
          <Route path="services" element={<ServicesPage />} />
          <Route path="search" element={<SearchPage />} />
          <Route path="credits" element={<CreditsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      <Footer />
      <Curtain closed={closed} />
    </div>
  )
}

// The host (Vercel, see vercel.json) sends index.html for every path so these work on refresh.
function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* The admin has its own layout: no shop header, footer or page curtain. */}
        <Route
          path="admin/*"
          element={
            <Suspense fallback={<div className="min-h-svh bg-night" />}>
              <AdminApp />
            </Suspense>
          }
        />
        <Route
          path="*"
          element={
            <StorefrontProvider>
              <ShopProvider>
                <Shell />
              </ShopProvider>
            </StorefrontProvider>
          }
        />
      </Routes>
    </BrowserRouter>
  )
}

export default App
