import { useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { ArrowDownLeft, ArrowUpRight, Download, Receipt, Wallet } from 'lucide-react'
import { toast } from 'sonner'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/Select'
import { errorText } from '../../lib/api'
import { adminApi, adminDownload } from '../client'
import { day, naira } from '../format'
import { useResource } from '../hooks'
import { focusRing, inputClass } from '../styles'
import { methodLabel, type PaymentMethod, type PaymentRecord } from '../types'
import { Badge, Button, Empty, LoadError, Loading, PageTitle } from '../ui'

type Totals = { received: number; refunded: number; net: number; fees: number }

const periods = {
  '30d': 'Last 30 days',
  month: 'This month',
  'last-month': 'Last month',
  year: 'This year',
  all: 'All time',
} as const
type Period = keyof typeof periods

/** The date range for a period, as ISO strings (Lagos and the browser are close enough for month boundaries). */
function range(period: Period): { from?: string; to?: string } {
  const now = new Date()
  const start = (y: number, m: number) => new Date(y, m, 1).toISOString()
  switch (period) {
    case '30d':
      return { from: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString() }
    case 'month':
      return { from: start(now.getFullYear(), now.getMonth()) }
    case 'last-month':
      return { from: start(now.getFullYear(), now.getMonth() - 1), to: start(now.getFullYear(), now.getMonth()) }
    case 'year':
      return { from: start(now.getFullYear(), 0) }
    default:
      return {}
  }
}

/** /admin/payments: every payment and refund, with totals for a period, and spreadsheet exports. */
export function PaymentsPage() {
  const [period, setPeriod] = useState<Period>('30d')
  const [method, setMethod] = useState<PaymentMethod | 'all'>('all')
  // Worked out when the period changes, not on every render (it uses the current time)
  const dates = useMemo(() => range(period), [period])
  const query = new URLSearchParams(Object.entries({ ...dates, ...(method === 'all' ? {} : { method }) }) as [string, string][]).toString()
  const { data, error, reload, isLoading } = useResource(`/payments?${query}`, () => adminApi<{ records: PaymentRecord[]; totals: Totals; count: number; shown: number }>(`/payments?${query}`))
  const [downloading, setDownloading] = useState<string | null>(null)

  const download = async (what: 'payments' | 'orders') => {
    setDownloading(what)
    try {
      await adminDownload(what === 'payments' ? `/exports/payments.csv?${query}` : '/exports/orders.csv')
    } catch (err) {
      toast.error(errorText(err))
    } finally {
      setDownloading(null)
    }
  }

  return (
    <>
      <PageTitle
        title="Payments"
        description="Every payment and refund: online through Paystack, and anything recorded by hand. Download a spreadsheet for your accounts."
        actions={
          <>
            <Button variant="secondary" busy={downloading === 'orders'} onClick={() => void download('orders')}>
              <Download className="size-4" aria-hidden="true" /> All orders
            </Button>
            <Button variant="secondary" busy={downloading === 'payments'} onClick={() => void download('payments')}>
              <Download className="size-4" aria-hidden="true" /> These payments
            </Button>
          </>
        }
      />

      <div className="mb-5 grid gap-3 sm:flex">
        <Select value={period} onValueChange={(v) => setPeriod(v as Period)}>
          <SelectTrigger aria-label="Period" className={`${inputClass} justify-between py-2 font-normal sm:w-48!`}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(periods).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={method} onValueChange={(v) => setMethod(v as typeof method)}>
          <SelectTrigger aria-label="How paid" className={`${inputClass} justify-between py-2 font-normal sm:w-48!`}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Every method</SelectItem>
            <SelectItem value="paystack">Online (Paystack)</SelectItem>
            <SelectItem value="transfer">Bank transfer</SelectItem>
            <SelectItem value="cash">Cash</SelectItem>
            <SelectItem value="other">Other</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {error && !data ? (
        <LoadError message={error} retry={reload} />
      ) : !data ? (
        <Loading />
      ) : (
        <div className={`transition-opacity ${isLoading ? 'opacity-60' : ''}`}>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Figure label="Received" value={data.totals.received} icon={ArrowDownLeft} tone="emerald" />
            <Figure label="Refunded" value={data.totals.refunded} icon={ArrowUpRight} tone="coral" />
            <Figure label="Net" value={data.totals.net} icon={Wallet} tone="gold" />
            <Figure label="Paystack fees" value={data.totals.fees} icon={Receipt} tone="navy" />
          </div>

          {data.records.length === 0 ? (
            <div className="mt-6">
              <Empty title="No payments in this period">Payments appear here as customers pay online, or when you record one on an order.</Empty>
            </div>
          ) : (
            <>
            {data.shown < data.count && (
              <p className="mt-6 text-sm text-muted">
                Showing the latest {data.shown.toLocaleString('en-NG')} of {data.count.toLocaleString('en-NG')}. The totals and the download include all of them.
              </p>
            )}
            <div className="mt-6 overflow-hidden rounded-lg border border-seam bg-paper">
              <table className="w-full text-[15px]">
                <thead className="hidden border-b border-seam bg-shelf/60 text-left text-sm text-muted md:table-header-group">
                  <tr>
                    <th className="px-5 py-3 font-medium">Date</th>
                    <th className="px-5 py-3 font-medium">Order</th>
                    <th className="px-5 py-3 font-medium">How</th>
                    <th className="px-5 py-3 font-medium">Reference</th>
                    <th className="px-5 py-3 text-right font-medium">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-seam">
                  {data.records.map((p) => (
                    <tr key={p.id} className="relative block px-5 py-3 hover:bg-shelf/50 md:table-row md:p-0">
                      <Cell className="text-muted">{p.paidAt ? day(p.paidAt) : ''}</Cell>
                      <Cell>
                        <Link to={`/admin/orders/${p.orderId}`} className={`font-medium after:absolute after:inset-0 hover:underline ${focusRing}`}>
                          {p.orderReference}
                        </Link>
                        <span className="block text-sm text-muted">{p.customerName}</span>
                      </Cell>
                      <Cell>
                        <span className="flex flex-wrap items-center gap-1.5">
                          {p.kind === 'refund' && <Badge tone="red">Refund</Badge>}
                          {methodLabel(p)}
                          {p.practice && <Badge tone="amber">Practice</Badge>}
                        </span>
                        {p.note && <span className="block text-sm text-muted">{p.note}</span>}
                      </Cell>
                      <Cell className="text-sm text-muted">{p.reference}</Cell>
                      <Cell className={`tabular-nums md:text-right ${p.kind === 'refund' ? 'text-danger' : 'font-medium'}`}>
                        {p.kind === 'refund' ? '−' : ''}
                        {naira(p.amount)}
                      </Cell>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            </>
          )}
        </div>
      )}
    </>
  )
}

function Cell({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <td className={`block py-0.5 md:table-cell md:px-5 md:py-3 ${className}`}>{children}</td>
}

const tones = {
  emerald: { card: 'bg-emerald-soft', chip: 'bg-cloth-emerald', text: 'text-cloth-emerald' },
  coral: { card: 'bg-coral-soft', chip: 'bg-cloth-wine', text: 'text-cloth-wine' },
  gold: { card: 'bg-gold-soft', chip: 'bg-gold', text: 'text-gold' },
  navy: { card: 'bg-navy-soft', chip: 'bg-cloth-navy', text: 'text-cloth-navy' },
}

function Figure({ label, value, icon: Icon, tone }: { label: string; value: number; icon: typeof Wallet; tone: keyof typeof tones }) {
  const t = tones[tone]
  return (
    <div className={`rounded-xl p-4 ring-1 ring-ink/5 sm:p-5 ${t.card}`}>
      <span className="flex items-start justify-between gap-3">
        <span className="text-sm/snug font-medium">{label}</span>
        <span className={`grid size-8 shrink-0 place-items-center rounded-lg text-paper sm:size-9 ${t.chip}`}>
          <Icon className="size-[18px]" aria-hidden="true" />
        </span>
      </span>
      <span className={`mt-2 block font-display text-2xl font-medium tracking-[-0.02em] tabular-nums sm:text-3xl ${t.text}`}>{naira(value)}</span>
    </div>
  )
}
