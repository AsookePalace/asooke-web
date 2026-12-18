import { useEffect, useState } from 'react'
import { Tabs } from 'radix-ui'
import { Ban, Check, CheckCheck, ExternalLink, Mail, MessageCircle, Phone, Plus, RotateCcw, Trash2 } from 'lucide-react'
import { adminApi } from '../client'
import { useConfirm } from '../confirm'
import { day, waLink, when } from '../format'
import { useAction, useResource } from '../hooks'
import { useMe } from '../session'
import { button, focusRing, inputClass } from '../styles'
import type { Booking, BookingStatus, Service, Settings } from '../types'
import { Badge, Button, Empty, Field, IconButton, LoadError, Loading, PageTitle, Panel } from '../ui'

const timeLabel = { morning: 'Morning', afternoon: 'Afternoon', evening: 'Evening' } as const
const placeLabel = { showroom: 'At the showroom', call: 'Phone or WhatsApp call', video: 'Video call' } as const
const statusBadge: Record<BookingStatus, { tone: 'amber' | 'blue' | 'green' | 'grey'; label: string }> = {
  new: { tone: 'amber', label: 'To confirm' },
  confirmed: { tone: 'blue', label: 'Confirmed' },
  done: { tone: 'green', label: 'Done' },
  cancelled: { tone: 'grey', label: 'Cancelled' },
}
/** "Sat 14 Feb 2027" from YYYY-MM-DD */
const longDay = (iso: string) => new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${iso}T12:00:00Z`))

/** Bookings from the Sewing and consultations page, and the services that page offers. */
export function BookingsPage() {
  const [tab, setTab] = useState<'bookings' | 'services'>('bookings')
  return (
    <>
      <PageTitle title="Bookings" description="Requests for sewing and consultations from the website. You also get an email for each one. Confirm a time with the customer on WhatsApp, then mark it confirmed here." />
      <Tabs.Root value={tab} onValueChange={(v) => setTab(v as typeof tab)}>
        <Tabs.List aria-label="Bookings" className="mb-6 flex gap-1.5">
          {(
            [
              ['bookings', 'Bookings'],
              ['services', 'Services offered'],
            ] as const
          ).map(([value, label]) => (
            <Tabs.Trigger
              key={value}
              value={value}
              className={`cursor-pointer rounded-full border border-seam bg-paper px-3.5 py-1.5 text-sm transition-colors hover:border-ink data-[state=active]:border-cloth-wine data-[state=active]:bg-cloth-wine data-[state=active]:text-paper ${focusRing}`}
            >
              {label}
            </Tabs.Trigger>
          ))}
        </Tabs.List>
        <Tabs.Content value="bookings">
          <BookingList />
        </Tabs.Content>
        <Tabs.Content value="services">
          <ServicesTab />
        </Tabs.Content>
      </Tabs.Root>
    </>
  )
}

/* ---------------------------------------------------------------- Bookings */

type Filter = BookingStatus | 'all'
const filters: { value: Filter; label: string }[] = [
  { value: 'new', label: 'To confirm' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'done', label: 'Done' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'all', label: 'All' },
]

/** What each button does to a booking, and how it asks first. */
const moves: Record<BookingStatus, { to: BookingStatus; label: string; icon: typeof Check; title: (n: string) => string; description: string; danger?: boolean }[]> = {
  new: [
    { to: 'confirmed', label: 'Mark confirmed', icon: Check, title: (n) => `Mark ${n}’s booking as confirmed?`, description: 'Do this once you’ve agreed a time with them. It moves to Confirmed.' },
    { to: 'cancelled', label: 'Cancel', icon: Ban, title: (n) => `Cancel ${n}’s booking?`, description: 'It moves to Cancelled. Let them know on WhatsApp too. You can move it back later.', danger: true },
  ],
  confirmed: [
    { to: 'done', label: 'Mark done', icon: CheckCheck, title: (n) => `Mark ${n}’s booking as done?`, description: 'It moves to Done.' },
    { to: 'cancelled', label: 'Cancel', icon: Ban, title: (n) => `Cancel ${n}’s booking?`, description: 'It moves to Cancelled. Let them know on WhatsApp too. You can move it back later.', danger: true },
  ],
  done: [{ to: 'confirmed', label: 'Move back to confirmed', icon: RotateCcw, title: (n) => `Move ${n}’s booking back to Confirmed?`, description: 'It shows as confirmed again.' }],
  cancelled: [{ to: 'new', label: 'Move back to “To confirm”', icon: RotateCcw, title: (n) => `Move ${n}’s booking back to “To confirm”?`, description: 'It shows as a new request again.' }],
}

function BookingList() {
  const { canWrite } = useMe()
  const [filter, setFilter] = useState<Filter>('new')
  const key = filter === 'all' ? '/bookings' : `/bookings?status=${filter}`
  const { data, error, reload, isLoading } = useResource(key, () => adminApi<Booking[]>(key))
  const { run, busy } = useAction()
  const confirm = useConfirm()

  const move = async (b: Booking, m: (typeof moves)[BookingStatus][number]) => {
    const first = b.name.split(' ')[0] ?? b.name
    if (!(await confirm({ title: m.title(first), description: m.description, confirmLabel: m.label, danger: m.danger }))) return
    const result = await run(() => adminApi(`/bookings/${b.id}`, { method: 'PATCH', body: { status: m.to } }), 'Saved.')
    if (result.ok) reload()
  }

  return (
    <>
      <div className="mb-5 flex flex-wrap gap-1.5">
        {filters.map((f) => (
          <button
            key={f.value}
            type="button"
            onClick={() => setFilter(f.value)}
            aria-pressed={filter === f.value}
            className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-sm transition-colors ${focusRing} ${filter === f.value ? 'border-cloth-wine bg-cloth-wine text-paper' : 'border-seam bg-paper hover:border-ink'}`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {error && !data ? (
        <LoadError message={error} retry={reload} />
      ) : !data ? (
        <Loading />
      ) : data.length === 0 ? (
        <Empty title={filter === 'new' ? 'No bookings to confirm' : 'No bookings here'}>{filter === 'new' ? 'Requests from the Sewing and consultations page appear here.' : null}</Empty>
      ) : (
        <ul className={`space-y-3 transition-opacity ${isLoading ? 'opacity-60' : ''}`}>
          {data.map((b) => {
            const first = b.name.split(' ')[0] ?? b.name
            const badge = statusBadge[b.status]
            return (
              <li key={b.id} className="rounded-lg border border-seam bg-paper p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-medium">
                      {b.service} <span className="font-normal text-muted">for</span> {b.name}
                    </p>
                    <p className="text-sm text-muted">
                      {b.phone}
                      {b.email ? ` · ${b.email}` : ''} · requested {when(b.createdAt)}
                    </p>
                  </div>
                  <Badge tone={badge.tone}>
                    {badge.label}
                    {b.handledBy && b.status !== 'new' ? ` · ${b.handledBy}` : ''}
                  </Badge>
                </div>
                <dl className="mt-4 grid gap-x-8 gap-y-3 text-sm sm:grid-cols-3">
                  <div>
                    <dt className="text-muted">Preferred day</dt>
                    <dd className="mt-0.5 font-medium">
                      {longDay(b.date)}, {timeLabel[b.time].toLowerCase()}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted">Where</dt>
                    <dd className="mt-0.5 font-medium">{placeLabel[b.place]}</dd>
                  </div>
                  {b.eventDate && (
                    <div>
                      <dt className="text-muted">Event date</dt>
                      <dd className="mt-0.5 font-medium">{longDay(b.eventDate)}</dd>
                    </div>
                  )}
                </dl>
                {b.notes && <p className="mt-4 rounded-md bg-shelf px-4 py-3 text-[15px]/relaxed whitespace-pre-line">{b.notes}</p>}
                <div className="mt-4 flex flex-wrap gap-2">
                  <a
                    href={waLink(b.phone, `Hello ${first}, thank you for booking ${b.service.toLowerCase()} with Asòòkè Palace. Can we confirm ${longDay(b.date)}, ${timeLabel[b.time].toLowerCase()}?`)}
                    target="_blank"
                    rel="noreferrer"
                    className={button.secondary}
                  >
                    <MessageCircle className="size-4" aria-hidden="true" /> WhatsApp
                  </a>
                  <a href={`tel:${b.phone.replace(/[^\d+]/g, '')}`} className={button.secondary}>
                    <Phone className="size-4" aria-hidden="true" /> Call
                  </a>
                  {b.email && (
                    <a href={`mailto:${b.email}?subject=${encodeURIComponent('Your booking with Asòòkè Palace')}`} className={button.secondary}>
                      <Mail className="size-4" aria-hidden="true" /> Email
                    </a>
                  )}
                  {canWrite &&
                    moves[b.status].map((m) => (
                      <Button key={m.to} variant={m.danger ? 'danger' : 'ghost'} busy={busy} onClick={() => void move(b, m)}>
                        <m.icon className="size-4" aria-hidden="true" /> {m.label}
                      </Button>
                    ))}
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}

/* ---------------------------------------------------------------- Services */

function ServicesTab() {
  const { data, error, reload, setData } = useResource('/settings', () => adminApi<Settings>('/settings'))
  if (error && !data) return <LoadError message={error} retry={reload} />
  if (!data) return <Loading />
  return <ServicesEditor key={data.updatedAt ?? 'start'} settings={data} onSaved={setData} />
}

function ServicesEditor({ settings, onSaved }: { settings: Settings; onSaved: (s: Settings) => void }) {
  const confirm = useConfirm()
  const { canWrite } = useMe()
  const { run, busy } = useAction()
  const [draft, setDraft] = useState<Service[]>(settings.services)
  const [problem, setProblem] = useState<string | null>(null)
  const changed = JSON.stringify(draft) !== JSON.stringify(settings.services)

  // Warn before leaving the page with unsaved changes
  useEffect(() => {
    if (!changed) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [changed])

  const set = (i: number, patch: Partial<Service>) => {
    setDraft((list) => list.map((s, n) => (n === i ? { ...s, ...patch } : s)))
    setProblem(null)
  }

  const remove = async (i: number) => {
    const s = draft[i]!
    if (!(await confirm({ title: `Remove ${s.name ? `“${s.name}”` : 'this service'}?`, description: 'Customers can’t book it once you save. Bookings already made keep it.', confirmLabel: 'Remove service', danger: true }))) return
    setDraft((list) => list.filter((_, n) => n !== i))
  }

  const save = async () => {
    const services = draft.map((s) => ({ name: s.name.trim(), description: s.description.trim(), price: s.price.trim() }))
    if (services.some((s) => !s.name)) return setProblem('Give every service a name, or remove it.')
    if (new Set(services.map((s) => s.name.toLowerCase())).size !== services.length) return setProblem('Two services have the same name. Give each its own.')
    if (!(await confirm({ title: 'Save the services?', description: 'The Sewing and consultations page shows them straight away.', confirmLabel: 'Save changes' }))) return
    const result = await run(() => adminApi<Settings>('/settings', { method: 'PUT', body: { services } }), 'Saved. The website shows the change straight away.')
    if (result.ok) onSaved(result.data)
    else if (result.error) setProblem(result.error)
  }

  return (
    <div className="max-w-3xl">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <a href="/services" target="_blank" rel="noopener" className="inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
          View the page on the website <ExternalLink className="size-3.5" aria-hidden="true" />
        </a>
        {canWrite && (
          <Button onClick={() => void save()} busy={busy} disabled={!changed}>
            {changed ? 'Save changes' : 'Saved'}
          </Button>
        )}
      </div>

      <fieldset disabled={!canWrite} className="grid min-w-0 gap-4">
        {draft.length === 0 && <Empty title="No services">With none, the page asks customers to chat with you on WhatsApp instead of booking.</Empty>}
        {draft.map((s, i) => (
          <Panel
            key={i}
            title={s.name || 'New service'}
            actions={
              canWrite && (
                <IconButton label={`Remove ${s.name || 'this service'}`} danger onClick={() => void remove(i)}>
                  <Trash2 className="size-4" aria-hidden="true" />
                </IconButton>
              )
            }
          >
            <div className="grid gap-5 sm:grid-cols-[1fr_14rem]">
              <Field label="Name">
                <input value={s.name} maxLength={80} onChange={(e) => set(i, { name: e.target.value })} placeholder="e.g. Sewing" className={inputClass} />
              </Field>
              <Field label="Price (optional)" hint="Shown as you write it, e.g. “From ₦25,000” or “Free”. Leave empty if it depends.">
                <input value={s.price} maxLength={60} onChange={(e) => set(i, { price: e.target.value })} placeholder="e.g. From ₦25,000" className={inputClass} />
              </Field>
              <Field label="Description" className="sm:col-span-2">
                <textarea value={s.description} maxLength={600} rows={3} onChange={(e) => set(i, { description: e.target.value })} className={`${inputClass} resize-y`} />
              </Field>
            </div>
          </Panel>
        ))}
      </fieldset>

      {problem && (
        <p role="alert" className="mt-4 text-sm font-medium text-danger">
          {problem}
        </p>
      )}
      {canWrite && draft.length < 12 && (
        <Button variant="secondary" className="mt-4" onClick={() => setDraft((list) => [...list, { name: '', description: '', price: '' }])}>
          <Plus className="size-4" aria-hidden="true" /> Add a service
        </Button>
      )}
      {settings.updatedAt && settings.updatedBy && (
        <p className="mt-6 text-sm text-muted">
          Settings last changed {day(settings.updatedAt)} by {settings.updatedBy}.
        </p>
      )}
    </div>
  )
}
