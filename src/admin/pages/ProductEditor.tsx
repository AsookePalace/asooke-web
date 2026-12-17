import { useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ArrowLeft, ExternalLink, ImagePlus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/Select'
import { categories, colours, kindLabels, swatchClass, type CategorySlug, type Colour, type Kind, type ProductAudience } from '../../data/catalog'
import { errorText } from '../../lib/api'
import { adminApi, adminUpload } from '../client'
import { useAction, useResource } from '../hooks'
import { useMe } from '../session'
import type { AdminProduct } from '../types'
import { Button, Field, LoadError, Loading, Panel, Toggle } from '../ui'
import { focusRing, inputClass } from '../styles'
import { useConfirm } from '../confirm'

type Draft = Omit<AdminProduct, '_id' | 'id' | 'updatedAt'>

const blank: Draft = {
  name: '',
  category: 'gele',
  kind: 'gele',
  audience: 'women',
  price: 0,
  priceNote: '',
  colours: [],
  size: '',
  description: '',
  image: null,
  newIn: true,
  published: true,
  position: 0,
}

/** The type that usually goes with each category, picked for you when the category changes. */
const usualKind: Record<CategorySlug, Kind> = { gele: 'gele', ipele: 'ipele', iro: 'set', agbada: 'agbada-fila', fila: 'agbada-fila', 'aso-ebi': 'set' }
const audienceLabels: Record<ProductAudience, string> = { women: 'Women', men: 'Men', both: 'Women and men' }
const priceNoteLabels = { '': 'Each', 'per guest': 'Per guest (aso ebi)', 'per pair': 'Per pair' } as const

/** /admin/products/new and /admin/products/:id */
export function ProductEditorPage() {
  const { id = 'new' } = useParams()
  const isNew = id === 'new'
  const existing = useResource(isNew ? null : `/products/${id}`, () => adminApi<AdminProduct>(`/products/${id}`))
  if (!isNew) {
    if (existing.error && !existing.data) return <LoadError message={existing.error} retry={existing.reload} />
    if (!existing.data) return <Loading />
  }
  return <Editor key={existing.data?._id ?? 'new'} product={existing.data} />
}

function Editor({ product }: { product?: AdminProduct }) {
  const { canWrite } = useMe()
  const navigate = useNavigate()
  const confirm = useConfirm()
  const { run, busy } = useAction()
  const [draft, setDraft] = useState<Draft>(() => (product ? { ...product } : blank))
  const [errors, setErrors] = useState<Partial<Record<keyof Draft, string>>>({})
  const [savedName, setSavedName] = useState(product?.name ?? '')
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => {
    setDraft((d) => ({ ...d, [key]: value }))
    setErrors((e) => ({ ...e, [key]: undefined }))
  }

  const save = async (e: FormEvent) => {
    e.preventDefault()
    const problems: typeof errors = {}
    if (!draft.name.trim()) problems.name = 'Enter a name.'
    if (!(draft.price > 0)) problems.price = 'Enter a price in naira.'
    if (draft.colours.length === 0) problems.colours = 'Choose at least one colour.'
    setErrors(problems)
    if (Object.keys(problems).length) {
      toast.error('Check the highlighted fields.')
      return
    }
    const body = { ...draft, name: draft.name.trim() }
    const result = product
      ? await run(() => adminApi<AdminProduct>(`/products/${product._id}`, { method: 'PATCH', body }), 'Saved. The website shows the change straight away.')
      : await run(() => adminApi<AdminProduct>('/products', { method: 'POST', body }), 'Product added.')
    if (result.ok) setSavedName(result.data.name)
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
              <Field label="Category">
                <Choice
                  value={draft.category}
                  onChange={(v) => {
                    const category = v as CategorySlug
                    setDraft((d) => ({ ...d, category, kind: usualKind[category], priceNote: category === 'aso-ebi' ? 'per guest' : d.priceNote === 'per guest' ? '' : d.priceNote }))
                  }}
                  options={categories.map((c) => ({ value: c.slug, label: c.name }))}
                  label="Category"
                />
              </Field>
              <Field label="Type" hint="Used by the shop’s filters.">
                <Choice value={draft.kind} onChange={(v) => set('kind', v as Kind)} options={Object.entries(kindLabels).map(([value, label]) => ({ value, label }))} label="Type" />
              </Field>
              <Field label="Who it’s for" hint="Lists it under “For women”, “For men” or both.">
                <Choice value={draft.audience} onChange={(v) => set('audience', v as ProductAudience)} options={Object.entries(audienceLabels).map(([value, label]) => ({ value, label }))} label="Who it’s for" />
              </Field>
              <Field label="What’s included" hint="e.g. 2.5 yards, or Gele 2.5 yards and ipele 2 yards">
                <input value={draft.size} onChange={(e) => set('size', e.target.value)} className={inputClass} />
              </Field>
              <Field label="Description" className="sm:col-span-2" hint="A sentence or two about the cloth: the weave, the feel, when to wear it.">
                <textarea value={draft.description} onChange={(e) => set('description', e.target.value)} rows={4} className={`${inputClass} resize-y`} />
              </Field>
            </div>
          </Panel>

          <Panel title="Price">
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
            </div>
          </Panel>

          <Panel title="Colours">
            <p className="mb-4 text-sm text-muted">The colours it can be woven in. Shoppers pick one when they order.</p>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Colours">
              {colours.map((c) => {
                const on = draft.colours.includes(c)
                return (
                  <button
                    key={c}
                    type="button"
                    aria-pressed={on}
                    onClick={() => set('colours', on ? draft.colours.filter((x) => x !== c) : ([...draft.colours, c] as Colour[]))}
                    className={`flex cursor-pointer items-center gap-2 rounded-full border py-1.5 pr-3.5 pl-2 text-sm transition-colors disabled:cursor-not-allowed ${focusRing} ${on ? 'border-ink bg-ink text-paper' : 'border-seam bg-paper hover:border-ink'}`}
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

function Choice({ value, onChange, options, label }: { value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; label: string }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label} className={`${inputClass} justify-between font-normal`}>
        <SelectValue />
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

/** One photo per product: upload, replace or remove. Uploads straight away; the product saves the address. */
function PhotoField({ value, onChange }: { value: string | null; onChange: (url: string | null) => void }) {
  const { canWrite } = useMe()
  const input = useRef<HTMLInputElement>(null)
  const [progress, setProgress] = useState<number | null>(null)

  const upload = async (file: File | undefined) => {
    if (!file) return
    setProgress(0)
    try {
      const { url } = await adminUpload<{ url: string }>('/images', file, setProgress)
      onChange(url)
      toast.success('Photo uploaded. Save the product to keep it.')
    } catch (error) {
      toast.error(errorText(error))
    } finally {
      setProgress(null)
      if (input.current) input.current.value = ''
    }
  }

  return (
    <Panel title="Photo">
      <div className="relative aspect-[8/9] overflow-hidden rounded-md bg-stone">
        {value ? (
          <img src={value} alt="Product photo" className="size-full object-cover" />
        ) : (
          <button
            type="button"
            disabled={!canWrite}
            onClick={() => input.current?.click()}
            className={`grid size-full cursor-pointer place-items-center text-center text-sm text-muted hover:bg-seam/40 disabled:cursor-default ${focusRing}`}
          >
            <span>
              <ImagePlus className="mx-auto mb-2 size-6" aria-hidden="true" />
              Add a photo
              <span className="mt-1 block text-xs">JPG or PNG, up to 15 MB</span>
            </span>
          </button>
        )}
        {progress !== null && (
          <div className="absolute inset-0 grid place-items-center bg-paper/80 text-sm">
            <span>Uploading… {Math.round(progress * 100)}%</span>
          </div>
        )}
      </div>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" tabIndex={-1} onChange={(e) => void upload(e.target.files?.[0])} />
      {value && canWrite && (
        <div className="mt-3 flex gap-2">
          <Button variant="secondary" onClick={() => input.current?.click()} disabled={progress !== null} className="flex-1">
            Replace
          </Button>
          <Button variant="secondary" onClick={() => onChange(null)} disabled={progress !== null}>
            Remove
          </Button>
        </div>
      )}
      <p className="mt-3 text-xs text-muted">Best on a plain, light background so the colours show true. Portrait photos fit best.</p>
    </Panel>
  )
}
