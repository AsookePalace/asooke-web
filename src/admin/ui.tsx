// Building blocks shared by the admin pages. Same fonts and colours as the shop; bigger targets and plainer labels.
import { useCallback, useState, type ComponentProps, type ReactNode } from 'react'
import { Dialog } from 'radix-ui'
import { Loader2 } from 'lucide-react'
import { Switch } from '../components/Switch'
import { ConfirmContext, type ConfirmOptions } from './confirm'
import { button, focusRing } from './styles'

export function Button({ variant = 'primary', busy, children, className = '', ...props }: ComponentProps<'button'> & { variant?: keyof typeof button; busy?: boolean }) {
  return (
    <button type="button" className={`${button[variant]} ${className}`} disabled={busy || props.disabled} {...props}>
      {busy && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  )
}

export function Field({ label, hint, error, children, className = '' }: { label: string; hint?: ReactNode; error?: string; children: ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-sm font-medium">{label}</span>
      {children}
      {error ? <span className="mt-1.5 block text-sm font-medium text-danger">{error}</span> : hint && <span className="mt-1.5 block text-sm text-muted">{hint}</span>}
    </label>
  )
}

export function PageTitle({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="font-display text-3xl font-normal tracking-[-0.02em]">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-ui text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}

export function Panel({ title, children, className = '', actions }: { title?: string; children: ReactNode; className?: string; actions?: ReactNode }) {
  return (
    <section className={`rounded-lg border border-seam bg-paper p-5 sm:p-6 ${className}`}>
      {(title || actions) && (
        <div className="mb-4 flex items-center justify-between gap-4">
          {title && <h2 className="text-base font-medium">{title}</h2>}
          {actions}
        </div>
      )}
      {children}
    </section>
  )
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-seam px-6 py-14 text-center">
      <p className="font-medium">{title}</p>
      {children && <div className="mt-2 text-sm text-muted">{children}</div>}
    </div>
  )
}

export function Loading() {
  return (
    <p className="flex items-center gap-2 py-10 text-sm text-muted">
      <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Loading…
    </p>
  )
}

export function LoadError({ message, retry }: { message: string; retry: () => void }) {
  return (
    <div role="alert" className="rounded-lg bg-danger-soft px-5 py-4 text-sm">
      <p>{message}</p>
      <Button variant="secondary" className="mt-3" onClick={retry}>
        Try again
      </Button>
    </div>
  )
}

const tones = {
  amber: 'bg-warn-soft text-warn',
  blue: 'bg-info-soft text-info',
  green: 'bg-ok-soft text-ok',
  grey: 'bg-shelf text-muted',
  red: 'bg-danger-soft text-danger',
  violet: 'bg-plum-soft text-plum',
}
export function Badge({ tone = 'grey', children }: { tone?: keyof typeof tones; children: ReactNode }) {
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${tones[tone]}`}>{children}</span>
}

/** A labelled on/off switch: the label and hint on the left, the switch on the right (the whole row is clickable). */
export function Toggle({ checked, onChange, label, hint, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string; disabled?: boolean }) {
  return (
    <label className={`flex items-center justify-between gap-4 ${disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}`}>
      <span className="min-w-0">
        <span className="block text-sm font-medium">{label}</span>
        {hint && <span className="mt-0.5 block text-sm/snug text-muted">{hint}</span>}
      </span>
      <Switch checked={checked} onCheckedChange={onChange} disabled={disabled} />
    </label>
  )
}

/** A square button with only an icon (move up, remove…); the label is read out and shown on hover. */
export function IconButton({ label, onClick, children, danger, disabled }: { label: string; onClick: () => void; children: ReactNode; danger?: boolean; disabled?: boolean }) {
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

/* ---------------------------------------------------------------- Confirm dialog */

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<(ConfirmOptions & { resolve: (v: boolean) => void }) | null>(null)
  const confirm = useCallback((o: ConfirmOptions) => new Promise<boolean>((resolve) => setState({ ...o, resolve })), [])
  const close = (value: boolean) => {
    state?.resolve(value)
    setState(null)
  }
  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <Dialog.Root open={state !== null} onOpenChange={(open) => !open && close(false)}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-ink/40" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-lg bg-paper p-6 shadow-xl">
            <Dialog.Title className="text-lg font-medium">{state?.title}</Dialog.Title>
            {state?.description && <Dialog.Description className="mt-2 text-ui text-muted">{state.description}</Dialog.Description>}
            <div className="mt-6 flex justify-end gap-2">
              <Button variant="secondary" onClick={() => close(false)}>
                Cancel
              </Button>
              <Button variant={state?.danger ? 'danger' : 'primary'} onClick={() => close(true)} autoFocus>
                {state?.confirmLabel}
              </Button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </ConfirmContext.Provider>
  )
}

