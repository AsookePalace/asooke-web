import { useState } from 'react'
import { Check, Mail, MessageCircle, RotateCcw } from 'lucide-react'
import { adminApi } from '../client'
import { useAction, useResource } from '../hooks'
import { useConfirm } from '../confirm'
import { useMe } from '../session'
import type { Message } from '../types'
import { Badge, Button, Empty, LoadError, Loading, PageTitle } from '../ui'
import { button, focusRing } from '../styles'
import { waLink, when } from '../format'

/** Messages from the contact page. New ones first; mark each done once it's handled. */
export function MessagesPage() {
  const { canWrite } = useMe()
  const [filter, setFilter] = useState<'new' | 'done' | 'all'>('new')
  const key = filter === 'all' ? '/messages' : `/messages?status=${filter}`
  const { data, error, reload, isLoading } = useResource(key, () => adminApi<Message[]>(key))
  const { run, busy } = useAction()
  const confirm = useConfirm()

  const mark = async (m: Message, status: Message['status']) => {
    const ok = await confirm(
      status === 'done'
        ? { title: `Mark ${m.name}’s message as done?`, description: 'It moves to Done. You can move it back later.', confirmLabel: 'Mark as done' }
        : { title: `Move ${m.name}’s message back to “To reply”?`, description: 'It shows as new again.', confirmLabel: 'Move back' },
    )
    if (!ok) return
    const result = await run(() => adminApi(`/messages/${m.id}`, { method: 'PATCH', body: { status } }), status === 'done' ? 'Marked as done.' : 'Moved back to new.')
    if (result.ok) reload()
  }

  return (
    <>
      <PageTitle title="Messages" description="Everything sent from the contact page. You also get an email for each one." />
      <div className="mb-5 flex gap-1.5">
        {(['new', 'done', 'all'] as const).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            aria-pressed={filter === f}
            className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-sm transition-colors ${focusRing} ${filter === f ? 'border-cloth-wine bg-cloth-wine text-paper' : 'border-seam bg-paper hover:border-ink'}`}
          >
            {{ new: 'To reply', done: 'Done', all: 'All' }[f]}
          </button>
        ))}
      </div>

      {error && !data ? (
        <LoadError message={error} retry={reload} />
      ) : !data ? (
        <Loading />
      ) : data.length === 0 ? (
        <Empty title={filter === 'new' ? 'You’re all caught up' : 'No messages here'}>{filter === 'new' ? 'New messages from the contact page appear here.' : null}</Empty>
      ) : (
        <ul className={`space-y-3 transition-opacity ${isLoading ? 'opacity-60' : ''}`}>
          {data.map((m) => {
            const isEmail = m.contact.includes('@')
            return (
              <li key={m.id} className="rounded-lg border border-seam bg-paper p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-medium">{m.name}</p>
                    <p className="text-sm text-muted">
                      {m.contact} · {when(m.createdAt)}
                    </p>
                  </div>
                  {m.status === 'done' ? <Badge tone="green">Done{m.handledBy ? ` · ${m.handledBy}` : ''}</Badge> : <Badge tone="amber">To reply</Badge>}
                </div>
                <p className="mt-3 text-[15px]/relaxed whitespace-pre-line">{m.message}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {isEmail ? (
                    <a href={`mailto:${m.contact}?subject=${encodeURIComponent('Your message to Asòòkè Palace')}`} className={button.secondary}>
                      <Mail className="size-4" aria-hidden="true" /> Reply by email
                    </a>
                  ) : (
                    <a href={waLink(m.contact, `Hello ${m.name.split(' ')[0]}, thank you for your message to Asòòkè Palace.`)} target="_blank" rel="noreferrer" className={button.secondary}>
                      <MessageCircle className="size-4" aria-hidden="true" /> Reply on WhatsApp
                    </a>
                  )}
                  {canWrite &&
                    (m.status === 'new' ? (
                      <Button variant="ghost" busy={busy} onClick={() => void mark(m, 'done')}>
                        <Check className="size-4" aria-hidden="true" /> Mark as done
                      </Button>
                    ) : (
                      <Button variant="ghost" busy={busy} onClick={() => void mark(m, 'new')}>
                        <RotateCcw className="size-4" aria-hidden="true" /> Move back to “To reply”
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
