import { useEffect, useState, type ReactNode } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { Dialog } from 'radix-ui'
import { CalendarCheck, ExternalLink, FileText, Inbox, LayoutDashboard, LogOut, Menu, Package, Settings, ShoppingBag, Tags, Users, Wallet, X, type LucideIcon } from 'lucide-react'
import logo from '../assets/asooke-palace-logo.png'
import { adminApi } from './client'
import { useResource } from './hooks'
import { clearSession, getSession, MeContext, type Me } from './session'
import { Button } from './ui'
import { focusRing } from './styles'
import { useConfirm } from './confirm'

type Counts = { newOrders: number; newMessages: number; newBookings: number }
type Section = { to: string; label: string; icon: LucideIcon; end?: boolean; count?: keyof Counts }

/** The admin's sections, in sidebar order. */
const sections: Section[] = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingBag, count: 'newOrders' },
  { to: '/admin/payments', label: 'Payments', icon: Wallet },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/categories', label: 'Categories', icon: Tags },
  { to: '/admin/bookings', label: 'Bookings', icon: CalendarCheck, count: 'newBookings' },
  { to: '/admin/messages', label: 'Messages', icon: Inbox, count: 'newMessages' },
  { to: '/admin/help-pages', label: 'Help pages', icon: FileText },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
  { to: '/admin/team', label: 'Team', icon: Users },
]

/** Checks there's a session and loads who is signed in, then shows the admin with its sidebar. */
export function SignedInShell() {
  const navigate = useNavigate()
  const [hasSession] = useState(() => getSession() !== null)
  const me = useResource(hasSession ? '/me' : null, () => adminApi<Me>('/me'))

  useEffect(() => {
    if (!hasSession) navigate('/admin/login', { replace: true })
  }, [hasSession, navigate])

  if (!me.data) {
    return (
      <div className="grid min-h-svh place-items-center bg-wine-deep px-6 text-paper">
        {me.error ? (
          <div role="alert" className="max-w-sm text-center">
            <p className="text-sm text-paper/80">{me.error}</p>
            <button type="button" onClick={me.reload} className="mt-4 cursor-pointer rounded-md border border-paper/25 px-4 py-2 text-sm hover:bg-paper/10">
              Try again
            </button>
          </div>
        ) : (
          <p className="text-sm text-paper/60">Loading…</p>
        )}
      </div>
    )
  }

  return (
    <MeContext.Provider value={me.data}>
      <Layout me={me.data}>
        <Outlet />
      </Layout>
    </MeContext.Provider>
  )
}

function Layout({ me, children }: { me: Me; children: ReactNode }) {
  const { pathname } = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const [menuPath, setMenuPath] = useState(pathname)
  // Badge counts for the sidebar, refreshed when moving between sections
  const counts = useResource(`/dashboard#${pathname}`, () => adminApi<{ counts: Counts }>('/dashboard'))

  // Close the phone menu once the person moves to another section
  if (menuPath !== pathname) {
    setMenuPath(pathname)
    setMenuOpen(false)
  }

  const sidebar = <Sidebar me={me} counts={counts.data?.counts} />
  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 bg-wine-deep lg:block print:hidden">{sidebar}</aside>

      <header className="sticky top-0 z-30 flex h-14 items-center justify-between bg-wine-deep px-4 lg:hidden print:hidden">
        <img src={logo} alt="Asòòkè Palace admin" className="h-8 w-auto" />
        <button type="button" onClick={() => setMenuOpen(true)} aria-label="Open menu" className={`grid size-10 cursor-pointer place-items-center rounded-md text-paper hover:bg-paper/10 ${focusRing}`}>
          <Menu className="size-5" />
        </button>
      </header>
      <Dialog.Root open={menuOpen} onOpenChange={setMenuOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-40 bg-ink/50 lg:hidden" />
          <Dialog.Content className="fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] bg-wine-deep lg:hidden">
            <Dialog.Title className="sr-only">Menu</Dialog.Title>
            <Dialog.Description className="sr-only">Admin sections and your account</Dialog.Description>
            <Dialog.Close aria-label="Close menu" className="absolute top-4 right-3 grid size-9 cursor-pointer place-items-center rounded-md text-paper/70 hover:bg-paper/10">
              <X className="size-5" />
            </Dialog.Close>
            {sidebar}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <main className="min-h-svh bg-cream lg:pl-64 print:bg-paper print:pl-0">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-8 lg:py-10 print:max-w-none print:p-0">{children}</div>
      </main>
    </>
  )
}

const itemClass = 'flex items-center gap-3 rounded-md px-3 py-2.5 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-paper/60'

function Sidebar({ me, counts }: { me: Me; counts?: Counts }) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex h-20 shrink-0 items-center px-5">
        <img src={logo} alt="Asòòkè Palace admin" className="h-10 w-auto" />
      </div>
      <nav aria-label="Admin sections" className="flex-1 overflow-y-auto px-3 py-2">
        <ul className="space-y-0.5">
          {sections.map(({ to, label, icon: Icon, end, count }) => {
            const n = count && counts ? counts[count] : 0
            return (
              <li key={to}>
                <NavLink
                  to={to}
                  end={end}
                  className={({ isActive }) => `group ${itemClass} text-[15px] ${isActive ? 'active bg-brass font-medium text-wine-deep' : 'text-paper/75 hover:bg-paper/8 hover:text-paper'}`}
                >
                  <Icon className="size-[18px] shrink-0" aria-hidden="true" />
                  <span className="flex-1">{label}</span>
                  {n > 0 && (
                    <span className="rounded-full bg-brass px-2 py-0.5 text-xs font-semibold text-wine-deep group-[.active]:bg-wine-deep group-[.active]:text-brass" aria-label={`${n} new`}>
                      {n}
                    </span>
                  )}
                </NavLink>
              </li>
            )
          })}
        </ul>
      </nav>
      <div className="shrink-0 border-t border-paper/12 px-3 py-3">
        <a href="/" target="_blank" rel="noopener" className={`${itemClass} text-sm text-paper/75 hover:bg-paper/8 hover:text-paper`}>
          <ExternalLink className="size-[18px]" aria-hidden="true" />
          View website
        </a>
        <Account me={me} />
      </div>
    </div>
  )
}

function Account({ me }: { me: Me }) {
  const navigate = useNavigate()
  const confirm = useConfirm()
  const signOut = async () => {
    if (!(await confirm({ title: 'Sign out?', description: 'You’ll need a new sign-in link from your email to come back.', confirmLabel: 'Sign out' }))) return
    clearSession()
    navigate('/admin/login', { replace: true })
  }
  const initials = (me.name || me.email)
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join('')
  return (
    <div className="mt-2 flex items-center gap-3 px-3 py-2">
      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-brass text-xs font-semibold text-wine-deep" aria-hidden="true">
        {initials}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-paper">{me.name || me.email}</p>
        <p className="truncate text-xs text-paper/60">{me.role === 'viewer' ? 'View only' : 'Admin'}</p>
      </div>
      <Button variant="ghost" onClick={() => void signOut()} className="px-2 text-paper/60 hover:bg-paper/10 hover:text-paper" aria-label="Sign out" title="Sign out">
        <LogOut className="size-4" />
      </Button>
    </div>
  )
}
