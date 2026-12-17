import { useState, type FormEvent } from 'react'
import { Dialog } from 'radix-ui'
import { UserPlus } from 'lucide-react'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/Select'
import { adminApi } from '../client'
import { useAction, useResource } from '../hooks'
import { useMe } from '../session'
import type { TeamMember } from '../types'
import { Badge, Button, Field, LoadError, Loading, PageTitle } from '../ui'
import { inputClass } from '../styles'
import { day } from '../format'
import { useConfirm } from '../confirm'

const roleLabel = { admin: 'Admin', viewer: 'View only' }

/** Who can use the admin. Admins change anything; viewers can only look. */
export function TeamPage() {
  const me = useMe()
  const { data, error, reload } = useResource('/team', () => adminApi<TeamMember[]>('/team'))
  const { run, busy } = useAction()
  const confirm = useConfirm()
  const [adding, setAdding] = useState(false)

  const update = async (m: TeamMember, changes: Partial<Pick<TeamMember, 'role' | 'active'>>, success: string) => {
    const result = await run(() => adminApi(`/team/${m.id}`, { method: 'PATCH', body: changes }), success)
    if (result.ok) reload()
  }
  const changeRole = async (m: TeamMember, role: TeamMember['role']) => {
    const ok = await confirm({
      title: `Make ${m.name || m.email} ${role === 'admin' ? 'an admin' : 'view only'}?`,
      description: role === 'admin' ? 'They’ll be able to change anything in the admin, and get an email for each new order and message.' : 'They’ll be able to look at everything but not change anything.',
      confirmLabel: 'Change role',
    })
    if (ok) await update(m, { role }, 'Role changed.')
  }
  const remove = async (m: TeamMember) => {
    if (!(await confirm({ title: `Remove ${m.name || m.email}?`, description: 'They won’t be able to sign in any more. You can add them back later.', confirmLabel: 'Remove', danger: true }))) return
    void update(m, { active: false }, 'Removed from the team.')
  }

  return (
    <>
      <PageTitle
        title="Team"
        description="People who can sign in to the admin. Admins can change anything; “View only” people can look but not change things. Every admin gets an email for each new order and message."
        actions={
          me.canWrite && (
            <Button onClick={() => setAdding(true)}>
              <UserPlus className="size-4" aria-hidden="true" /> Add someone
            </Button>
          )
        }
      />
      {error && !data ? (
        <LoadError message={error} retry={reload} />
      ) : !data ? (
        <Loading />
      ) : (
        <ul className="divide-y divide-seam rounded-lg border border-seam bg-paper">
          {data
            .filter((m) => m.active)
            .map((m) => {
              const isMe = m.email === me.email
              const locked = m.protected || isMe || !me.canWrite
              return (
                <li key={m.id} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">
                      {m.name || m.email} {isMe && <span className="font-normal text-muted">(you)</span>}
                    </p>
                    <p className="truncate text-sm text-muted">
                      {m.name ? `${m.email} · ` : ''}
                      {m.lastLoginAt ? `Last signed in ${day(m.lastLoginAt)}` : 'Hasn’t signed in yet'}
                    </p>
                  </div>
                  {locked ? (
                    <Badge tone={m.role === 'admin' ? 'blue' : 'grey'}>
                      {roleLabel[m.role]}
                      {m.protected ? ' · owner' : ''}
                    </Badge>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      <RolePicker key={m.role} member={m} busy={busy} onSave={(role) => void changeRole(m, role)} />
                      <Button variant="danger" busy={busy} onClick={() => void remove(m)}>
                        Remove
                      </Button>
                    </div>
                  )}
                </li>
              )
            })}
        </ul>
      )}
      <AddDialog open={adding} onOpenChange={setAdding} onAdded={reload} />
    </>
  )
}

/** Choose a role, then press Save (which asks first): nothing changes just by picking from the list. */
function RolePicker({ member, busy, onSave }: { member: TeamMember; busy: boolean; onSave: (role: TeamMember['role']) => void }) {
  const [role, setRole] = useState(member.role)
  return (
    <>
      <Select value={role} onValueChange={(v) => setRole(v as TeamMember['role'])}>
        <SelectTrigger aria-label={`Role for ${member.email}`} className={`${inputClass} w-36 justify-between py-2 font-normal`}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="admin">Admin</SelectItem>
          <SelectItem value="viewer">View only</SelectItem>
        </SelectContent>
      </Select>
      {role !== member.role && (
        <Button busy={busy} onClick={() => onSave(role)}>
          Save
        </Button>
      )}
    </>
  )
}

function AddDialog({ open, onOpenChange, onAdded }: { open: boolean; onOpenChange: (o: boolean) => void; onAdded: () => void }) {
  const { run, busy } = useAction()
  const confirm = useConfirm()
  const [role, setRole] = useState<'admin' | 'viewer'>('admin')
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const who = String(f.get('name') ?? '').trim() || String(f.get('email') ?? '').trim()
    const ok = await confirm({
      title: `Add ${who} to the team?`,
      description: role === 'admin' ? 'As an admin they can change anything, and they’ll be emailed how to sign in.' : 'As view only they can look but not change anything. They’ll be emailed how to sign in.',
      confirmLabel: 'Add to team',
    })
    if (!ok) return
    const result = await run(
      () => adminApi('/team', { method: 'POST', body: { email: String(f.get('email') ?? '').trim(), name: String(f.get('name') ?? '').trim(), role } }),
      'Added. They’ve been emailed how to sign in.',
    )
    if (result.ok) {
      onOpenChange(false)
      onAdded()
    }
  }
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-ink/40" />
        <Dialog.Content className="fixed top-1/2 left-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-lg bg-paper p-6 shadow-xl">
          <Dialog.Title className="text-lg font-medium">Add someone to the team</Dialog.Title>
          <Dialog.Description className="mt-1 text-sm text-muted">We’ll email them how to sign in. There’s no password.</Dialog.Description>
          <form onSubmit={submit} className="mt-5 grid gap-4">
            <Field label="Name">
              <input name="name" autoComplete="off" className={inputClass} />
            </Field>
            <Field label="Email">
              <input name="email" type="email" required autoComplete="off" className={inputClass} />
            </Field>
            <Field label="Access">
              <Select value={role} onValueChange={(v) => setRole(v as typeof role)}>
                <SelectTrigger aria-label="Access" className={`${inputClass} justify-between font-normal`}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="z-[60]">
                  <SelectItem value="admin">Admin: can change anything</SelectItem>
                  <SelectItem value="viewer">View only: can look, not change</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <div className="mt-2 flex justify-end gap-2">
              <Dialog.Close asChild>
                <Button variant="secondary">Cancel</Button>
              </Dialog.Close>
              <Button type="submit" busy={busy}>
                Add and email them
              </Button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
