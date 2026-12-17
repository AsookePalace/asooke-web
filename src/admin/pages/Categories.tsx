import { useState, type FormEvent } from 'react'
import { Dialog } from 'radix-ui'
import { ArrowDown, ArrowUp, ExternalLink, ImageOff, Pencil, Plus, Trash2, X } from 'lucide-react'
import { toast } from 'sonner'
import { adminApi } from '../client'
import { useConfirm } from '../confirm'
import { useAction, useResource } from '../hooks'
import { PhotoField } from '../PhotoField'
import { useMe } from '../session'
import { inputClass } from '../styles'
import type { AdminCategory } from '../types'
import { Badge, Button, Empty, Field, IconButton, LoadError, Loading, PageTitle, Toggle } from '../ui'

/** The web address a name gets, the same way the API makes it ("Bridal sets" → "bridal-sets"). */
const slugOf = (name: string) =>
  name
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

/** /admin/categories: add, rename, reorder, hide or remove the shop's categories. */
export function CategoriesPage() {
  const { canWrite } = useMe()
  const { data, error, reload, setData } = useResource('/categories', () => adminApi<AdminCategory[]>('/categories'))
  const { run, busy } = useAction()
  // null: closed; 'new': adding; otherwise the category being edited
  const [editing, setEditing] = useState<AdminCategory | 'new' | null>(null)

  const move = async (from: number, to: number) => {
    if (!data) return
    const next = [...data]
    const [item] = next.splice(from, 1)
    next.splice(to, 0, item)
    setData(next)
    const result = await run(() => adminApi<AdminCategory[]>('/categories/order', { method: 'PUT', body: { ids: next.map((c) => c._id) } }), 'Order saved.')
    if (result.ok) setData(result.data)
    else reload()
  }

  return (
    <>
      <PageTitle
        title="Categories"
        description="The groups the shop is sorted into. Each one gets its own page, a tile under “Shop by category” on the homepage and a filter in the shop, in the order shown here."
        actions={
          canWrite && (
            <Button onClick={() => setEditing('new')}>
              <Plus className="size-4" aria-hidden="true" /> Add category
            </Button>
          )
        }
      />

      {error && !data ? (
        <LoadError message={error} retry={reload} />
      ) : !data ? (
        <Loading />
      ) : data.length === 0 ? (
        <Empty title="No categories yet">Add one to start sorting your products.</Empty>
      ) : (
        <ul className="divide-y divide-seam rounded-lg border border-seam bg-paper">
          {data.map((c, i) => (
            <li key={c._id} className="flex items-center gap-3 p-3 sm:gap-4 sm:p-4">
              <div className="aspect-[4/5] w-10 shrink-0 overflow-hidden rounded bg-stone sm:w-14">
                {c.image ? (
                  <img src={c.image} alt="" loading="lazy" className={`size-full object-cover ${c.published ? '' : 'opacity-50'}`} />
                ) : (
                  <span className="grid size-full place-items-center text-muted" title="No photo yet">
                    <ImageOff className="size-4" aria-hidden="true" />
                  </span>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="font-medium">{c.name}</span>
                  {!c.published && <Badge>Hidden</Badge>}
                  {c.builtIn && <Badge tone="violet">Built in</Badge>}
                </p>
                <p className="mt-0.5 text-sm text-muted">
                  {c.productCount} product{c.productCount === 1 ? '' : 's'}
                </p>
              </div>
              {canWrite && (
                <div className="flex shrink-0 gap-1.5">
                    <IconButton label={`Move ${c.name} up`} onClick={() => void move(i, i - 1)} disabled={i === 0 || busy}>
                      <ArrowUp className="size-4" aria-hidden="true" />
                    </IconButton>
                    <IconButton label={`Move ${c.name} down`} onClick={() => void move(i, i + 1)} disabled={i === data.length - 1 || busy}>
                      <ArrowDown className="size-4" aria-hidden="true" />
                    </IconButton>
                  <IconButton label={`Edit ${c.name}`} onClick={() => setEditing(c)}>
                    <Pencil className="size-4" aria-hidden="true" />
                  </IconButton>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      <Dialog.Root open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-40 bg-ink/40" />
          <Dialog.Content
            aria-describedby={undefined}
            className="fixed top-1/2 left-1/2 z-40 flex max-h-[calc(100svh-2rem)] w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2 -translate-y-1/2 flex-col rounded-lg bg-paper shadow-xl"
          >
            {editing !== null && (
              <CategoryEditor
                key={editing === 'new' ? 'new' : editing._id}
                category={editing === 'new' ? undefined : editing}
                taken={(data ?? []).filter((c) => editing === 'new' || c._id !== editing._id).map((c) => c.slug)}
                onDone={(saved) => {
                  setEditing(null)
                  if (saved) reload()
                }}
              />
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  )
}

type Draft = Pick<AdminCategory, 'name' | 'intro' | 'image' | 'published'>

function CategoryEditor({ category, taken, onDone }: { category?: AdminCategory; taken: string[]; onDone: (saved: boolean) => void }) {
  const { run, busy } = useAction()
  const confirm = useConfirm()
  const [draft, setDraft] = useState<Draft>(() => (category ? { name: category.name, intro: category.intro, image: category.image, published: category.published } : { name: '', intro: '', image: null, published: true }))
  const [nameError, setNameError] = useState<string>()
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }))

  const slug = category ? category.slug : slugOf(draft.name)

  const save = async (e: FormEvent) => {
    e.preventDefault()
    const name = draft.name.trim()
    if (!name) return setNameError('Enter a name.')
    if (!category && taken.includes(slugOf(name))) return setNameError('There’s already a category with this name.')
    const body = { ...draft, name, intro: draft.intro.trim() }
    const result = category
      ? await run(() => adminApi(`/categories/${category._id}`, { method: 'PATCH', body }), 'Saved. The website shows the change straight away.')
      : await run(() => adminApi('/categories', { method: 'POST', body }), 'Category added. Choose it when you add or edit a product.')
    if (result.ok) onDone(true)
  }

  const remove = async () => {
    if (!category) return
    if (category.productCount > 0) {
      toast.error(`Move its ${category.productCount} product${category.productCount === 1 ? '' : 's'} to another category first.`)
      return
    }
    const ok = await confirm({
      title: `Delete ${category.name}?`,
      description: `Its page (/shop/${category.slug}) and homepage tile go. To take it off the website for a while instead, turn off “Show on the website”.`,
      confirmLabel: 'Delete category',
      danger: true,
    })
    if (!ok) return
    const result = await run(() => adminApi(`/categories/${category._id}`, { method: 'DELETE' }), 'Category deleted.')
    if (result.ok) onDone(true)
  }

  return (
    <form onSubmit={save} className="flex min-h-0 flex-col">
      <div className="flex items-start justify-between gap-4 border-b border-seam px-6 py-4">
        <div>
          <Dialog.Title className="text-lg font-medium">{category ? `Edit ${category.name}` : 'Add a category'}</Dialog.Title>
          {category ? (
            <a href={`/shop/${category.slug}`} target="_blank" rel="noopener" className="mt-0.5 inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
              View on the website <ExternalLink className="size-3.5" aria-hidden="true" />
            </a>
          ) : null}
        </div>
        <IconButton label="Close" onClick={() => onDone(false)}>
          <X className="size-4" aria-hidden="true" />
        </IconButton>
      </div>

      <div className="grid gap-6 overflow-y-auto px-6 py-5 sm:grid-cols-[13rem_1fr]">
        <PhotoField
          value={draft.image}
          onChange={(url) => set('image', url)}
          title="Homepage tile"
          aspect="aspect-[4/5]"
          saveNote="Save the category to keep it."
          hint="Shown under “Shop by category”. Portrait photos fit best."
        />
        <div className="space-y-5">
          <Field
            label="Name"
            error={nameError}
            hint={
              slug ? (
                <>
                  Its page: /shop/{slug}
                  {category && ' (stays the same if you rename it, so links keep working)'}
                </>
              ) : undefined
            }
          >
            <input
              value={draft.name}
              onChange={(e) => {
                set('name', e.target.value)
                setNameError(undefined)
              }}
              placeholder="e.g. Bridal sets"
              maxLength={60}
              autoFocus={!category}
              className={inputClass}
            />
          </Field>
          <Field label="Intro" hint="One line under the title on its shop page.">
            <textarea value={draft.intro} onChange={(e) => set('intro', e.target.value)} rows={3} maxLength={300} className={`${inputClass} resize-y`} />
          </Field>
          <Toggle
            checked={draft.published}
            onChange={(v) => set('published', v)}
            label="Show on the website"
            hint={category?.builtIn ? 'Aso ebi is built into the shop, so it always shows.' : 'When off, the category and its products are hidden from the shop.'}
            disabled={category?.builtIn}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-seam px-6 py-4">
        {category && !category.builtIn ? (
          <Button variant="danger" onClick={() => void remove()} disabled={busy}>
            <Trash2 className="size-4" aria-hidden="true" /> Delete
          </Button>
        ) : (
          <span />
        )}
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => onDone(false)}>
            Cancel
          </Button>
          <Button type="submit" busy={busy}>
            {category ? 'Save changes' : 'Add category'}
          </Button>
        </div>
      </div>
    </form>
  )
}
