// The admin area, loaded only when someone opens /admin so shoppers never download it.
import { useEffect } from 'react'
import { Route, Routes } from 'react-router'
import { Toaster } from 'sonner'
import logo from '../assets/asooke-palace-logo.png'
import { apiConfigured } from '../lib/api'
import { applyMeta } from '../lib/seo'
import { CategoriesPage } from './pages/Categories'
import { HelpPagesPage } from './pages/HelpPages'
import { InvoicePage } from './pages/Invoice'
import { PaymentsPage } from './pages/Payments'
import { LoginPage } from './pages/Login'
import { MessagesPage } from './pages/Messages'
import { BookingsPage } from './pages/Bookings'
import { OrderDetailPage } from './pages/OrderDetail'
import { OrdersPage } from './pages/Orders'
import { OverviewPage } from './pages/Overview'
import { ProductEditorPage } from './pages/ProductEditor'
import { ProductsPage } from './pages/Products'
import { SettingsPage } from './pages/Settings'
import { TeamPage } from './pages/Team'
import { SignedInShell } from './Shell'
import { ConfirmProvider } from './ui'

export default function AdminApp() {
  // Warm admin colours (see body[data-theme='admin'] in index.css); the shop keeps its black and white
  useEffect(() => {
    document.body.dataset.theme = 'admin'
    // Never in search results
    applyMeta({ title: 'Admin | Asòòkè Palace', description: '', path: '/admin', noindex: true })
    return () => {
      delete document.body.dataset.theme
    }
  }, [])
  if (!apiConfigured) return <NotConnected />
  return (
    <div className="min-h-svh font-sans text-ink">
      <ConfirmProvider>
        <Routes>
          <Route path="login" element={<LoginPage />} />
          <Route element={<SignedInShell />}>
            <Route index element={<OverviewPage />} />
            <Route path="orders" element={<OrdersPage />} />
            <Route path="orders/:id" element={<OrderDetailPage />} />
            <Route path="orders/:id/invoice" element={<InvoicePage />} />
            <Route path="payments" element={<PaymentsPage />} />
            <Route path="products" element={<ProductsPage />} />
            <Route path="products/:id" element={<ProductEditorPage />} />
            <Route path="categories" element={<CategoriesPage />} />
            <Route path="messages" element={<MessagesPage />} />
            <Route path="bookings" element={<BookingsPage />} />
            <Route path="help-pages" element={<HelpPagesPage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="team" element={<TeamPage />} />
          </Route>
        </Routes>
      </ConfirmProvider>
      <Toaster position="bottom-center" toastOptions={{ className: '!rounded-lg !font-sans !text-[15px]' }} />
    </div>
  )
}

/** Shown when the website has no API address (VITE_API_URL) yet. */
function NotConnected() {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center bg-wine-deep px-6 text-center text-paper">
      <img src={logo} alt="Asòòkè Palace" className="mb-8 h-14 w-auto" />
      <h1 className="text-xl font-medium">The admin isn’t connected yet</h1>
      <p className="mt-2 max-w-sm text-sm text-paper/70">This website doesn’t have its server address set. Ask your developer to set VITE_API_URL and redeploy.</p>
      <a href="/" className="mt-6 text-sm text-paper/60 underline underline-offset-4 hover:text-paper">
        Back to the website
      </a>
    </div>
  )
}
