import { useEffect, useState, type ReactNode } from 'react'
import { Tabs } from 'radix-ui'
import { ArrowDown, ArrowUp, ExternalLink, Plus, Trash2 } from 'lucide-react'
import type { FaqGroup, HelpContent, PolicyPage } from '../../data/help'
import { adminApi } from '../client'
import { useConfirm } from '../confirm'
import { day } from '../format'
import { useAction, useResource } from '../hooks'
import { useMe } from '../session'
import { focusRing, inputClass } from '../styles'
import { Button, Field, LoadError, Loading, PageTitle, Panel } from '../ui'

type Saved = HelpContent & { updatedAt?: string; updatedBy?: string | null }

/** The FAQ and the Shipping and Returns pages: every word on them, edited here. */
export function HelpPagesPage() {
  const { data, error, reload, setData } = useResource('/help', () => adminApi<Saved>('/help'))
  if (error && !data) return <LoadError message={error} retry={reload} />
  if (!data) return <Loading />
  return <Editor key={data.updatedAt ?? 'start'} saved={data} onSaved={setData} />
}

const tabs = [
  { value: 'faqs', label: 'FAQs', href: '/help/faqs' },
  { value: 'shipping', label: 'Shipping and delivery', href: '/help/shipping' },
  { value: 'returns', label: 'Returns and exchanges', href: '/help/returns' },
] as const

function Editor({ saved, onSaved }: { saved: Saved; onSaved: (s: Saved) => void }) {
  const { canWrite } = useMe()
  const { run, busy } = useAction()
  const [draft, setDraft] = useState<HelpContent>({ faqs: saved.faqs, shipping: saved.shipping, returns: saved.returns })
  const [tab, setTab] = useState<(typeof tabs)[number]['value']>('faqs')
  const changed = JSON.stringify(draft) !== JSON.stringify({ faqs: saved.faqs, shipping: saved.shipping, returns: saved.returns })

  // Warn before leaving the page with unsaved changes
  useEffect(() => {
    if (!changed) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [changed])

  const save = async () => {
    const result = await run(() => adminApi<Saved>('/help', { method: 'PUT', body: draft }), 'Saved. The help pages show the change straight away.')
    if (result.ok) onSaved(result.data)
  }

  return (
    <>
      <PageTitle
        title="Help pages"
        description="The words on the FAQ, Shipping and Returns pages. Edit, add, move or remove anything, then save."
        actions={
          canWrite && (
            <Button onClick={() => void save()} busy={busy} disabled={!changed}>
              {changed ? 'Save changes' : 'Saved'}
            </Button>
          )
        }
      />

      <Tabs.Root value={tab} onValueChange={(v) => setTab(v as typeof tab)}>
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Tabs.List aria-label="Help pages" className="-mx-4 flex gap-1.5 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">
            {tabs.map((t) => (
              <Tabs.Trigger
                key={t.value}
                value={t.value}
                className={`shrink-0 cursor-pointer rounded-full border border-seam bg-paper px-3.5 py-1.5 text-sm transition-colors hover:border-ink data-[state=active]:border-ink data-[state=active]:bg-ink data-[state=active]:text-paper ${focusRing}`}
              >
                {t.label}
              </Tabs.Trigger>
            ))}
          </Tabs.List>
          <a href={tabs.find((t) => t.value === tab)!.href} target="_blank" rel="noopener" className="inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
            View this page on the website <ExternalLink className="size-3.5" aria-hidden="true" />
          </a>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1fr_17rem]">
          <fieldset disabled={!canWrite} className="min-w-0">
            <Tabs.Content value="faqs">
              <FaqEditor groups={draft.faqs} onChange={(faqs) => setDraft((d) => ({ ...d, faqs }))} />
            </Tabs.Content>
            <Tabs.Content value="shipping">
              <PolicyEditor page={draft.shipping} onChange={(shipping) => setDraft((d) => ({ ...d, shipping }))} />
            </Tabs.Content>
            <Tabs.Content value="returns">
              <PolicyEditor page={draft.returns} onChange={(returns) => setDraft((d) => ({ ...d, returns }))} />
            </Tabs.Content>
          </fieldset>
          <WritingTips />
        </div>
      </Tabs.Root>

      {changed && canWrite && (
        <div className="sticky bottom-4 z-20 mt-8 flex items-center justify-between gap-4 rounded-lg bg-ink px-5 py-3 text-sm text-paper shadow-lg">
          <span>You have unsaved changes.</span>
          <Button variant="secondary" onClick={() => void save()} busy={busy}>
            Save changes
          </Button>
        </div>
      )}
      {saved.updatedAt && saved.updatedBy && (
        <p className="mt-6 text-sm text-muted">
          Last changed {day(saved.updatedAt)} by {saved.updatedBy}.
        </p>
      )}
    </>
  )
}

/* ------------------------------------------------------------------ FAQs */

function FaqEditor({ groups, onChange }: { groups: FaqGroup[]; onChange: (g: FaqGroup[]) => void }) {
  const confirm = useConfirm()
  const setGroup = (i: number, g: FaqGroup) => onChange(groups.map((x, n) => (n === i ? g : x)))
  const removeGroup = async (i: number) => {
    const g = groups[i]!
    if (g.items.length && !(await confirm({ title: `Remove “${g.title || 'this group'}”?`, description: `Its ${g.items.length} question${g.items.length === 1 ? '' : 's'} will be removed too, once you save.`, confirmLabel: 'Remove', danger: true }))) return
    onChange(groups.filter((_, n) => n !== i))
  }

  return (
    <div className="space-y-6">
      {groups.map((g, gi) => (
        <Panel key={gi}>
          <div className="flex items-end gap-2">
            <Field label="Group heading" className="flex-1">
              <input value={g.title} onChange={(e) => setGroup(gi, { ...g, title: e.target.value })} placeholder="e.g. Delivery" className={`${inputClass} font-medium`} />
            </Field>
            <MoveButtons index={gi} count={groups.length} onMove={(to) => onChange(move(groups, gi, to))} label="group" />
            <IconButton label="Remove group" onClick={() => void removeGroup(gi)} danger>
              <Trash2 className="size-4" />
            </IconButton>
          </div>

          <ol className="mt-5 space-y-3">
            {g.items.map((item, qi) => (
              <li key={qi} className="rounded-md border border-seam bg-shelf/40 p-4">
                <div className="flex items-start gap-2">
                  <span className="mt-2.5 w-5 shrink-0 text-sm text-muted tabular-nums">{qi + 1}.</span>
                  <div className="grid min-w-0 flex-1 gap-3">
                    <Field label="Question">
                      <input value={item.question} onChange={(e) => setGroup(gi, { ...g, items: g.items.map((x, n) => (n === qi ? { ...x, question: e.target.value } : x)) })} className={inputClass} />
                    </Field>
                    <Field label="Answer">
                      <textarea value={item.answer} onChange={(e) => setGroup(gi, { ...g, items: g.items.map((x, n) => (n === qi ? { ...x, answer: e.target.value } : x)) })} rows={3} className={`${inputClass} resize-y`} />
                    </Field>
                  </div>
                  <div className="mt-7 flex flex-col gap-1">
                    <MoveButtons index={qi} count={g.items.length} onMove={(to) => setGroup(gi, { ...g, items: move(g.items, qi, to) })} label="question" vertical />
                    <IconButton label="Remove question" onClick={() => setGroup(gi, { ...g, items: g.items.filter((_, n) => n !== qi) })} danger>
                      <Trash2 className="size-4" />
                    </IconButton>
                  </div>
                </div>
              </li>
            ))}
          </ol>
          <Button variant="secondary" className="mt-4" onClick={() => setGroup(gi, { ...g, items: [...g.items, { question: '', answer: '' }] })}>
            <Plus className="size-4" aria-hidden="true" /> Add a question
          </Button>
        </Panel>
      ))}
      <Button variant="secondary" onClick={() => onChange([...groups, { title: '', items: [{ question: '', answer: '' }] }])}>
        <Plus className="size-4" aria-hidden="true" /> Add a group
      </Button>
    </div>
  )
}

/* ------------------------------------------------------- Shipping, Returns */

function PolicyEditor({ page, onChange }: { page: PolicyPage; onChange: (p: PolicyPage) => void }) {
  const setSection = (i: number, s: PolicyPage['sections'][number]) => onChange({ ...page, sections: page.sections.map((x, n) => (n === i ? s : x)) })
  return (
    <div className="space-y-6">
      <Panel>
        <Field label="Summary" hint="The short line under the page title, in the black header.">
          <textarea value={page.summary} onChange={(e) => onChange({ ...page, summary: e.target.value })} rows={2} className={`${inputClass} resize-y`} />
        </Field>
      </Panel>
      {page.sections.map((s, i) => (
        <Panel key={i}>
          <div className="flex items-end gap-2">
            <Field label="Heading" className="flex-1">
              <input value={s.title} onChange={(e) => setSection(i, { ...s, title: e.target.value })} className={`${inputClass} font-medium`} />
            </Field>
            <MoveButtons index={i} count={page.sections.length} onMove={(to) => onChange({ ...page, sections: move(page.sections, i, to) })} label="section" />
            <IconButton label="Remove section" onClick={() => onChange({ ...page, sections: page.sections.filter((_, n) => n !== i) })} danger>
              <Trash2 className="size-4" />
            </IconButton>
          </div>
          <Field label="Text" className="mt-4">
            <textarea value={s.body} onChange={(e) => setSection(i, { ...s, body: e.target.value })} rows={Math.min(14, Math.max(4, s.body.split('\n').length + 1))} className={`${inputClass} resize-y`} />
          </Field>
        </Panel>
      ))}
      <Button variant="secondary" onClick={() => onChange({ ...page, sections: [...page.sections, { title: '', body: '' }] })}>
        <Plus className="size-4" aria-hidden="true" /> Add a section
      </Button>
    </div>
  )
}

/* ------------------------------------------------------------------ Bits */

function WritingTips() {
  return (
    <aside className="self-start rounded-lg border border-seam bg-paper p-5 text-sm lg:sticky lg:top-6">
      <h2 className="font-medium">Writing tips</h2>
      <dl className="mt-3 space-y-3 text-muted">
        <Tip term="New paragraph">Leave an empty line.</Tip>
        <Tip term="Bullet list">Start each line with a dash: - like this</Tip>
        <Tip term="Numbered steps">Start each line with 1. 2. 3.</Tip>
        <Tip term="Table">
          Put | between columns, one row per line. The first line is the headings:
          <code className="mt-1 block rounded bg-shelf px-2 py-1 text-xs text-ink">
            Where | Cost
            <br />
            Lagos | From ₦3,500
          </code>
        </Tip>
        <Tip term="Link">
          <code className="text-ink">[words](/contact)</code> for a page on the site, or <code className="text-ink">[words](whatsapp)</code> to open WhatsApp.
        </Tip>
      </dl>
    </aside>
  )
}

function Tip({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div>
      <dt className="font-medium text-ink">{term}</dt>
      <dd>{children}</dd>
    </div>
  )
}

function IconButton({ label, onClick, children, danger, disabled }: { label: string; onClick: () => void; children: ReactNode; danger?: boolean; disabled?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className={`grid size-10 shrink-0 cursor-pointer place-items-center rounded-md border border-seam bg-paper transition-colors disabled:cursor-not-allowed disabled:opacity-30 [&_svg]:shrink-0 ${danger ? 'text-danger hover:bg-danger-soft' : 'text-ink hover:bg-shelf'} ${focusRing}`}
    >
      {children}
    </button>
  )
}

function MoveButtons({ index, count, onMove, label, vertical }: { index: number; count: number; onMove: (to: number) => void; label: string; vertical?: boolean }) {
  return (
    <div className={`flex gap-1 ${vertical ? 'flex-col' : ''}`}>
      <IconButton label={`Move ${label} up`} onClick={() => onMove(index - 1)} disabled={index === 0}>
        <ArrowUp className="size-4" />
      </IconButton>
      <IconButton label={`Move ${label} down`} onClick={() => onMove(index + 1)} disabled={index === count - 1}>
        <ArrowDown className="size-4" />
      </IconButton>
    </div>
  )
}

function move<T>(list: T[], from: number, to: number) {
  if (to < 0 || to >= list.length) return list
  const next = [...list]
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item!)
  return next
}
