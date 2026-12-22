import { useState, type FormEvent } from 'react'
import { Dialog } from 'radix-ui'
import { ExternalLink, ImageOff, Pencil, Plus, Trash2, X } from 'lucide-react'
import { toast } from 'sonner'
import { adminApi } from '../client'
import { useConfirm } from '../confirm'
import { useAction, useResource } from '../hooks'
import { PhotoField } from '../PhotoField'
import { useMe } from '../session'
import { inputClass } from '../styles'
import type { AdminCategory } from '../types'
import { Badge, Button, Empty, Field, IconButton, LoadError, Loading, PageTitle, Toggle } from '../ui'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/Select'
import { categoryTree } from '../categoryTree'

/** The header has room for this many category links (the API holds the same limit). */
const headerLimit = 2
const noParent = 'none'

/** The web address a name gets, the same way the API makes it ("Bridal sets" → "bridal-sets"). */
const slugOf = (name: string) =>
  name
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

/** /admin/categories: add, rename, hide or remove the shop's categories. */
export function CategoriesPage() {
  const { canWrite } = useMe()
  const { data, error, reload } = useResource('/categories', () => adminApi<AdminCategory[]>('/categories'))
  // null: closed; 'new': adding; otherwise the category being edited
  const [editing, setEditing] = useState<AdminCategory | 'new' | null>(null)

  return (
    <>
      <PageTitle
        title="Categories"
        description="The groups the shop is sorted into. Main categories get their own page, a tile under “Shop by category” on the homepage and a filter in the shop. Sub-categories (e.g. Loom Asooke under Cotton Asooke) show as links at the top of their main category’s page."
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
          {categoryTree(data).map((c) => (
            <li key={c._id} className={`flex items-center gap-3 p-3 sm:gap-4 sm:p-4 ${c.parent ? 'pl-8 sm:pl-14' : ''}`}>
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
                  {c.inHeader && !c.parent && <Badge tone="amber">In the header</Badge>}
                </p>
                <p className="mt-0.5 text-sm text-muted">
                  {c.parent ? 'Sub-category · ' : ''}
                  {c.productCount} product{c.productCount === 1 ? '' : 's'}
                </p>
              </div>
              {canWrite && (
                <div className="flex shrink-0 gap-1.5">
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
                all={data ?? []}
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

type Draft = Pick<AdminCategory, 'name' | 'intro' | 'image' | 'published' | 'parent' | 'inHeader'>

function CategoryEditor({ category, all, onDone }: { category?: AdminCategory; all: AdminCategory[]; onDone: (saved: boolean) => void }) {
  const others = all.filter((c) => c._id !== category?._id)
  // Only main categories can hold sub-categories, and a category with its own sub-categories stays a main one
  const mains = others.filter((c) => !c.parent)
  const hasSubcategories = !!category && all.some((c) => c.parent === category.slug)
  const headerFull = others.filter((c) => c.inHeader && !c.parent).length >= headerLimit
  const { run, busy } = useAction()
  const confirm = useConfirm()
  const [draft, setDraft] = useState<Draft>(() => (category
      ? { name: category.name, intro: category.intro, image: category.image, published: category.published, parent: category.parent, inHeader: category.inHeader }
      : { name: '', intro: '', image: null, published: true, parent: '', inHeader: false }))
  const [nameError, setNameError] = useState<string>()
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }))

  const parent = mains.find((c) => c.slug === draft.parent)
  // A sub-category's address starts with its main category's, as the API makes it
  const slugFor = (name: string) => (parent ? slugOf(`${parent.slug} ${name}`) : slugOf(name))
  const slug = category ? category.slug : draft.name.trim() ? slugFor(draft.name) : ''

  const save = async (e: FormEvent) => {
    e.preventDefault()
    const name = draft.name.trim()
    if (!name) return setNameError('Enter a name.')
    const sameName = others.find((c) => c.parent === draft.parent && c.name.trim().toLowerCase() === name.toLowerCase())
    if (sameName || (!category && others.some((c) => c.slug === slugFor(name)))) return setNameError(`There’s already a category with this name${parent ? ` under ${parent.name}` : ''}.`)
    const body = { ...draft, name, intro: draft.intro.trim(), inHeader: !draft.parent && draft.inHeader }
    const ok = await confirm(
      category
        ? { title: `Save changes to ${name}?`, description: 'The website shows the change straight away.', confirmLabel: 'Save changes' }
        : {
            title: `Add the category ${name}?`,
            description: `It gets its own page at /shop/${slugFor(name)}${
              !draft.published ? ', hidden until you turn on “Show on the website”' : parent ? `, and a link at the top of ${parent.name}’s page` : ' and a tile on the homepage'
            }.`,
            confirmLabel: 'Add category',
          },
    )
    if (!ok) return
    const result = category
      ? await run(() => adminApi(`/categories/${category._id}`, { method: 'PATCH', body }), 'Saved. The website shows the change straight away.')
      : await run(() => adminApi('/categories', { method: 'POST', body }), 'Category added. Choose it when you add or edit a product.')
    if (result.ok) onDone(true)
  }

  const remove = async () => {
    if (!category) return
    const n = category.productCount
    const products = `${n} product${n === 1 ? '' : 's'}`
    const subs = all.filter((c) => c.parent === category.slug)
    const subsNote = subs.length ? ` Its ${subs.length} sub-categor${subs.length === 1 ? 'y stays and becomes a main category' : 'ies stay and become main categories'}.` : ''
    const ok = await confirm({
      title: `Delete ${category.name}?`,
      description: n
        ? `Its page and homepage tile go. Its ${products} won’t be deleted, but ${n === 1 ? 'it’s' : 'they’re'} hidden from the shop until you give ${n === 1 ? 'it' : 'them'} a new category in Products.${subsNote} To take the category off the website for a while instead, turn off “Show on the website”.`
        : `Its page (/shop/${category.slug}) and homepage tile go.${subsNote} To take it off the website for a while instead, turn off “Show on the website”.`,
      confirmLabel: 'Delete category',
      danger: true,
    })
    if (!ok) return
    const result = await run(() => adminApi(`/categories/${category._id}`, { method: 'DELETE' }))
    if (!result.ok) return
    toast.success(n ? `Category deleted. Its ${products} ${n === 1 ? 'is' : 'are'} hidden until you give ${n === 1 ? 'it' : 'them'} a new category.` : 'Category deleted.')
    onDone(true)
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

      {/* Only main categories get a homepage tile */}
      <div className={`grid gap-6 overflow-y-auto px-6 py-5 ${parent ? '' : 'sm:grid-cols-[13rem_1fr]'}`}>
        {!parent && <PhotoField
          value={draft.image}
          onChange={(url) => set('image', url)}
          title="Homepage tile"
          aspect="aspect-[4/5]"
          saveNote="Save the category to keep it."
          hint="Shown under “Shop by category”. Portrait photos fit best."
        />}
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
              placeholder={parent ? 'e.g. Loom Asooke' : 'e.g. Cotton Asooke'}
              maxLength={60}
              autoFocus={!category}
              className={inputClass}
            />
          </Field>
          <Field
            label="Main category"
            hint={hasSubcategories ? 'It has sub-categories of its own, so it stays a main category.' : 'Choose one to make this a sub-category of it, e.g. Loom Asooke under Cotton Asooke.'}
          >
            <Select value={draft.parent || noParent} onValueChange={(v) => set('parent', v === noParent ? '' : v)} disabled={hasSubcategories}>
              <SelectTrigger aria-label="Main category" className={`${inputClass} justify-between font-normal`}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={noParent}>None, this is a main category</SelectItem>
                {mains.map((c) => (
                  <SelectItem key={c.slug} value={c.slug}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Intro" hint="One line under the title on its shop page.">
            <textarea value={draft.intro} onChange={(e) => set('intro', e.target.value)} rows={3} maxLength={300} className={`${inputClass} resize-y`} />
          </Field>
          <Toggle
            checked={draft.published}
            onChange={(v) => set('published', v)}
            label="Show on the website"
            hint={parent ? 'When off, the sub-category and its products are hidden from the shop.' : 'When off, the category, its sub-categories and their products are hidden from the shop.'}
          />
          {!parent && (
            <Toggle
              checked={draft.inHeader}
              onChange={(v) => set('inHeader', v)}
              disabled={!draft.inHeader && headerFull}
              label="Link in the header"
              hint={
                !draft.inHeader && headerFull
                  ? `The header has room for ${headerLimit} categories and both are taken. Turn it off on one of them first.`
                  : `Puts it beside “Shop” at the top of every page, and in the footer (room for ${headerLimit}). It appears once it has products.`
              }
            />
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-seam px-6 py-4">
        {category ? (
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
