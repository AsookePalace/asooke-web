import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ArrowLeft, ExternalLink, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/Select'
import { colours, swatchClass, type Colour } from '../../data/catalog'
import { categoryLabel, categoryTree } from '../categoryTree'
import { adminApi } from '../client'
import { PhotoField } from '../PhotoField'
import { useAction, useResource } from '../hooks'
import { useMe } from '../session'
import type { AdminCategory, AdminProduct } from '../types'
import { Button, Field, LoadError, Loading, Panel, Toggle } from '../ui'
import { focusRing, inputClass } from '../styles'
import { useConfirm } from '../confirm'

type Draft = Omit<AdminProduct, '_id' | 'id' | 'updatedAt'>

const blank: Draft = {
  name: '',
  category: '',
  price: 0,
  priceNote: '',
  colours: [],
  size: '',
  description: '',
  image: null,
  newIn: true,
  published: true,
  position: 0,
  stock: null,
}

const priceNoteLabels = { '': 'Each', 'per guest': 'Per guest (aso ebi)', 'per pair': 'Per pair' } as const

/** /admin/products/new and /admin/products/:id */
export function ProductEditorPage() {
  const { id = 'new' } = useParams()
  const isNew = id === 'new'
  const existing = useResource(isNew ? null : `/products/${id}`, () => adminApi<AdminProduct>(`/products/${id}`))
  const categories = useResource('/categories', () => adminApi<AdminCategory[]>('/categories'))
  if (categories.error && !categories.data) return <LoadError message={categories.error} retry={categories.reload} />
  if (!isNew) {
    if (existing.error && !existing.data) return <LoadError message={existing.error} retry={existing.reload} />
    if (!existing.data) return <Loading />
  }
  if (!categories.data) return <Loading />
  return <Editor key={existing.data?._id ?? 'new'} product={existing.data} categories={categories.data} />
}

function Editor({ product, categories }: { product?: AdminProduct; categories: AdminCategory[] }) {
  const { canWrite } = useMe()
  const navigate = useNavigate()
  const confirm = useConfirm()
  const { run, busy } = useAction()
  const [draft, setDraft] = useState<Draft>(() => (product ? { ...product } : { ...blank, category: categoryTree(categories)[0]?.slug ?? '' }))
  const [errors, setErrors] = useState<Partial<Record<keyof Draft, string>>>({})
  const [savedName, setSavedName] = useState(product?.name ?? '')
  // The quantity as last loaded from the server. Orders change it while the page is open, so a save only sends the
  // quantity when it was changed here, with this figure: the server refuses it if a sale happened in between.
  const [shownStock, setShownStock] = useState(product?.stock ?? null)
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => {
    setDraft((d) => ({ ...d, [key]: value }))
    setErrors((e) => ({ ...e, [key]: undefined }))
  }

  const save = async (e: FormEvent) => {
    e.preventDefault()
    const problems: typeof errors = {}
    if (!draft.name.trim()) problems.name = 'Enter a name.'
    if (!(draft.price > 0)) problems.price = 'Enter a price in naira.'
    if (!draft.category) problems.category = 'Choose a category.'
    if (draft.colours.length === 0) problems.colours = 'Choose at least one colour.'
    if (draft.stock === null) problems.stock = 'Enter how many are available. Enter 0 if none: customers can still order it, made to order.'
    setErrors(problems)
    if (Object.keys(problems).length) {
      toast.error('Check the highlighted fields.')
      return
    }
    const { stock, ...fields } = draft
    const stockChanged = !product || stock !== shownStock
    const body = { ...fields, name: draft.name.trim(), ...(stockChanged ? { stock, ...(product ? { expectedStock: shownStock } : {}) } : {}) }
    const ok = await confirm(
      product
        ? { title: `Save changes to ${body.name}?`, description: draft.published ? 'The website shows the change straight away.' : 'It stays hidden from the website until you turn on “Show on the website”.', confirmLabel: 'Save changes' }
        : { title: `Add ${body.name}?`, description: draft.published ? 'It shows in the shop straight away.' : 'It’s saved but hidden from the website until you turn on “Show on the website”.', confirmLabel: 'Add product' },
    )
    if (!ok) return
    const result = product
      ? await run(() => adminApi<AdminProduct>(`/products/${product._id}`, { method: 'PATCH', body }), 'Saved. The website shows the change straight away.')
      : await run(() => adminApi<AdminProduct>('/products', { method: 'POST', body }), 'Product added.')
    if (result.ok) {
      setSavedName(result.data.name)
      // Orders may have changed the quantity since the page opened: show what it is now
      setShownStock(result.data.stock)
      setDraft((d) => ({ ...d, stock: result.data.stock }))
    }
    if (!result.ok && result.code === 'STALE_STOCK' && product) {
      const fresh = await adminApi<AdminProduct>(`/products/${product._id}`).catch(() => null)
      if (fresh) {
        setShownStock(fresh.stock)
        setErrors((e) => ({ ...e, stock: `An order came in while you were editing: ${fresh.stock ?? 'no quantity'} available now. Check the number and save again.` }))
      }
    }
    if (result.ok && !product) navigate(`/admin/products/${result.data._id}`, { replace: true })
  }

  const remove = async () => {
    if (!product) return
    const ok = await confirm({
      title: `Delete ${product.name}?`,
      description: 'It’s removed from the website and the admin for good. Past orders keep their details. To take it off the website for a while instead, turn off “Show on the website”.',
      confirmLabel: 'Delete product',
      danger: true,
    })
    if (!ok) return
    const result = await run(() => adminApi(`/products/${product._id}`, { method: 'DELETE' }), 'Product deleted.')
    if (result.ok) navigate('/admin/products', { replace: true })
  }

  return (
    <form onSubmit={save}>
      <Link to="/admin/products" className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden="true" /> All products
      </Link>
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-normal tracking-[-0.02em]">{product ? savedName : 'Add a product'}</h1>
          {product && (
            <a href={`/product/${product.id}`} target="_blank" rel="noopener" className="mt-1.5 inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
              View on the website <ExternalLink className="size-3.5" aria-hidden="true" />
            </a>
          )}
        </div>
        {canWrite && (
          <div className="flex gap-2">
            {product && (
              <Button variant="danger" onClick={() => void remove()} disabled={busy}>
                <Trash2 className="size-4" aria-hidden="true" /> Delete
              </Button>
            )}
            <Button type="submit" busy={busy}>
              {product ? 'Save changes' : 'Add product'}
            </Button>
          </div>
        )}
      </div>

      {product && !product.category && (
        <p role="status" className="mb-6 rounded-lg bg-warn-soft px-5 py-4 text-sm">
          Its category was deleted, so it’s hidden from the shop. Choose a new category and turn on “Show on the website” to put it back.
        </p>
      )}
      <fieldset disabled={!canWrite} className="grid gap-6 lg:grid-cols-[18rem_1fr]">
        <div className="space-y-6">
          <PhotoField value={draft.image} onChange={(url) => set('image', url)} />
          <Panel title="On the website">
            <div className="space-y-5">
              <Toggle checked={draft.published} onChange={(v) => set('published', v)} label="Show on the website" hint="Turn off to hide it without deleting it." disabled={!canWrite} />
              <Toggle checked={draft.newIn} onChange={(v) => set('newIn', v)} label="Show a “New” tag" disabled={!canWrite} />
            </div>
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="Details">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Name" error={errors.name} className="sm:col-span-2">
                <input value={draft.name} onChange={(e) => set('name', e.target.value)} placeholder="e.g. Alaari gele" className={inputClass} />
              </Field>
              <Field label="Category" error={errors.category} hint={<>Add or rename them under <Link to="/admin/categories" className="underline underline-offset-2 hover:text-ink">Categories</Link>.</>}>
                <Choice
                  value={draft.category}
                  onChange={(v) => {
                    setErrors((e) => ({ ...e, category: undefined }))
                    setDraft((d) => ({ ...d, category: v }))
                  }}
                  options={categoryTree(categories).map((c) => ({ value: c.slug, label: `${categoryLabel(c, categories)}${c.published ? '' : ' (hidden)'}` }))}
                  label="Category"
                  placeholder="Choose a category"
                />
              </Field>
              <Field label="What’s included" hint="e.g. 2.5 yards, or Gele 2.5 yards and ipele 2 yards">
                <input value={draft.size} onChange={(e) => set('size', e.target.value)} className={inputClass} />
              </Field>
              <Field label="Description" className="sm:col-span-2" hint="A sentence or two about the cloth: the weave, the feel, when to wear it.">
                <textarea value={draft.description} onChange={(e) => set('description', e.target.value)} rows={4} className={`${inputClass} resize-y`} />
              </Field>
            </div>
          </Panel>

          <Panel title="Price and stock">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Price in naira" error={errors.price}>
                <div className="relative">
                  <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted">₦</span>
                  <input
                    inputMode="numeric"
                    value={draft.price ? draft.price.toLocaleString('en-NG') : ''}
                    onChange={(e) => set('price', Number(e.target.value.replace(/\D/g, '')) || 0)}
                    placeholder="65,000"
                    className={`${inputClass} pl-8 tabular-nums`}
                  />
                </div>
              </Field>
              <Field label="Priced" hint={draft.priceNote === 'per guest' ? 'Aso ebi: customers order for 10 guests or more.' : undefined}>
                <Choice value={draft.priceNote || 'each'} onChange={(v) => set('priceNote', (v === 'each' ? '' : v) as Draft['priceNote'])} options={Object.entries(priceNoteLabels).map(([value, label]) => ({ value: value || 'each', label }))} label="Priced" />
              </Field>
              <Field
                label="Available quantity"
                error={errors.stock}
                hint="How many are ready to send. It goes down by itself as people order, and back up if an order is cancelled. At 0 customers can still order it: it shows as made to order."
              >
                <input
                  inputMode="numeric"
                  value={draft.stock === null ? '' : String(draft.stock)}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/\D/g, '')
                    set('stock', digits === '' ? null : Math.min(Number(digits), 1_000_000))
                  }}
                  placeholder="e.g. 5"
                  className={`${inputClass} tabular-nums`}
                />
              </Field>
            </div>
          </Panel>

          <Panel title="Colours" info="The colours it can be woven in. Shoppers pick one when they order.">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Colours">
              {colours.map((c) => {
                const on = draft.colours.includes(c)
                return (
                  <button
                    key={c}
                    type="button"
                    aria-pressed={on}
                    onClick={() => set('colours', on ? draft.colours.filter((x) => x !== c) : ([...draft.colours, c] as Colour[]))}
                    className={`flex cursor-pointer items-center gap-2 rounded-full border py-1.5 pr-3.5 pl-2 text-sm transition-colors disabled:cursor-not-allowed ${focusRing} ${on ? 'border-cloth-wine bg-cloth-wine text-paper' : 'border-seam bg-paper hover:border-ink'}`}
                  >
                    <span className={`size-4 rounded-full ring-1 ${on ? 'ring-paper/40' : 'ring-ink/10'} ${swatchClass[c]}`} aria-hidden="true" />
                    {c}
                  </button>
                )
              })}
            </div>
            {errors.colours && <p className="mt-3 text-sm font-medium text-danger">{errors.colours}</p>}
          </Panel>
        </div>
      </fieldset>
    </form>
  )
}

function Choice({ id, value, onChange, options, label, placeholder }: { id?: string; value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; label: string; placeholder?: string }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger id={id} aria-label={label} className={`${inputClass} justify-between font-normal`}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
