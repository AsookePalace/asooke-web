// Building blocks shared by the admin pages. Same fonts and colours as the shop; bigger targets and plainer labels.
import { cloneElement, isValidElement, useCallback, useId, useLayoutEffect, useRef, useState, type ComponentProps, type ReactElement, type ReactNode } from 'react'
import { Dialog, Popover } from 'radix-ui'
import { Info, Loader2 } from 'lucide-react'
import { Switch } from '../components/Switch'
import { ConfirmContext, type ConfirmOptions } from './confirm'
import { button, focusRing, inputClass } from './styles'

export function Button({ variant = 'primary', busy, children, className = '', ...props }: ComponentProps<'button'> & { variant?: keyof typeof button; busy?: boolean }) {
  return (
    <button type="button" className={`${button[variant]} ${className}`} {...props} disabled={busy || props.disabled}>
      {busy && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  )
}

/**
 * A small ⓘ button that shows extra help in a bubble: on hover with a mouse, on tap or Enter otherwise. Used instead
 * of grey hint text under fields, so forms stay calm (the user asked for this).
 */
export function InfoTip({ label, children }: { label: string; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const closing = useRef<number | undefined>(undefined)
  const hover = (next: boolean) => (e: { pointerType: string }) => {
    if (e.pointerType !== 'mouse') return
    window.clearTimeout(closing.current)
    if (next) setOpen(true)
    else closing.current = window.setTimeout(() => setOpen(false), 120)
  }
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger
        type="button"
        aria-label={`About ${label}`}
        onPointerEnter={hover(true)}
        onPointerLeave={hover(false)}
        className={`inline-grid size-5 shrink-0 cursor-pointer place-items-center rounded-full text-muted transition-colors hover:text-ink data-[state=open]:text-cloth-wine ${focusRing}`}
      >
        <Info className="size-4" aria-hidden="true" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          side="top"
          align="start"
          sideOffset={6}
          collisionPadding={12}
          onPointerEnter={hover(true)}
          onPointerLeave={hover(false)}
          onOpenAutoFocus={(e) => e.preventDefault()}
          className="z-[60] max-w-72 rounded-lg bg-wine-deep px-3.5 py-2.5 text-sm/snug text-paper shadow-lg data-[state=open]:animate-select-in [&_a]:underline"
        >
          {children}
          <Popover.Arrow className="fill-wine-deep" width={12} height={6} />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}

/**
 * A labelled form field. A hint becomes an ⓘ beside the label; errors still show under the field. With a hint the
 * label points at the control by id (a button inside a <label> would steal its clicks).
 */
export function Field({ label, hint, error, children, className = '' }: { label: string; hint?: ReactNode; error?: string; children: ReactNode; className?: string }) {
  const id = useId()
  const errorText = error && (
    <span role="alert" className="mt-1.5 block text-sm font-medium text-danger">
      {error}
    </span>
  )
  if (!hint) {
    return (
      <label className={`block ${className}`}>
        <span className="mb-1.5 block text-sm font-medium">{label}</span>
        {children}
        {errorText}
      </label>
    )
  }
  // Give the control the id, unless it's a plain wrapper <div> (e.g. the price box), which keeps its own
  const control =
    isValidElement(children) && children.type !== 'div' && !(children.props as { id?: string }).id ? cloneElement(children as ReactElement<{ id?: string }>, { id }) : children
  return (
    <div className={className}>
      <div className="mb-1.5 flex items-center gap-1.5">
        <label htmlFor={id} className="text-sm font-medium">
          {label}
        </label>
        <InfoTip label={label}>{hint}</InfoTip>
      </div>
      {control}
      {errorText}
    </div>
  )
}

/** The page heading; its description sits behind an ⓘ beside the title. */
export function PageTitle({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex items-center gap-2">
        <h1 className="font-display text-3xl font-normal tracking-[-0.02em]">{title}</h1>
        {description && <InfoTip label={title}>{description}</InfoTip>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}

export function Panel({ title, info, children, className = '', actions }: { title?: string; info?: ReactNode; children: ReactNode; className?: string; actions?: ReactNode }) {
  return (
    <section className={`rounded-lg border border-seam bg-paper p-5 sm:p-6 ${className}`}>
      {(title || actions) && (
        <div className="mb-4 flex items-center justify-between gap-4">
          {title && (
            <span className="flex items-center gap-1.5">
              <h2 className="text-base font-medium">{title}</h2>
              {info && <InfoTip label={title}>{info}</InfoTip>}
            </span>
          )}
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
  const id = useId()
  return (
    <div className={`flex items-center justify-between gap-4 ${disabled ? 'opacity-60' : ''}`}>
      <span className="flex min-w-0 items-center gap-1.5">
        <label htmlFor={id} className={`text-sm font-medium ${disabled ? 'cursor-not-allowed' : 'cursor-pointer'}`}>
          {label}
        </label>
        {hint && <InfoTip label={label}>{hint}</InfoTip>}
      </span>
      <Switch id={id} checked={checked} onCheckedChange={onChange} disabled={disabled} />
    </div>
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

/** An amount in naira: ₦ in front, digits only, shown with thousands commas. */
export function NairaInput({ value, onChange, id, placeholder, autoFocus }: { value: number | null; onChange: (v: number | null) => void; id?: string; placeholder?: string; autoFocus?: boolean }) {
  // Always shown with thousands commas. After each keystroke the cursor is put back after the same digit, so it never
  // jumps; selecting the amount and typing replaces it, as in any field.
  const field = useRef<HTMLInputElement>(null)
  const digitsBeforeCaret = useRef<number | null>(null)
  useLayoutEffect(() => {
    const el = field.current
    const wanted = digitsBeforeCaret.current
    if (!el || wanted === null || document.activeElement !== el) return
    let pos = 0
    for (let seen = 0; pos < el.value.length && seen < wanted; pos++) if (/\d/.test(el.value[pos]!)) seen++
    el.setSelectionRange(pos, pos)
    digitsBeforeCaret.current = null
  })
  return (
    <div className="relative">
      <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted">₦</span>
      <input
        ref={field}
        id={id}
        inputMode="numeric"
        autoComplete="off"
        autoFocus={autoFocus}
        value={value === null ? '' : value.toLocaleString('en-NG')}
        onChange={(e) => {
          const typed = e.target.value
          // Whole naira: anything after a decimal point is dropped (so "6,000.00" stays ₦6,000, not ₦600,000)
          const whole = typed.split('.')[0]
          const digits = whole.replace(/\D/g, '').slice(0, 10)
          const caret = Math.min(e.target.selectionStart ?? typed.length, whole.length)
          digitsBeforeCaret.current = Math.min(digits.length, typed.slice(0, caret).replace(/\D/g, '').length)
          onChange(digits === '' ? null : Math.min(Number(digits), 1_000_000_000))
        }}
        placeholder={placeholder}
        className={`${inputClass} pl-8 tabular-nums`}
      />
    </div>
  )
}

/** A form in a dialog: title, optional description, the fields, then Cancel and the main button. */
export function Modal({
  open,
  onOpenChange,
  title,
  description,
  children,
  wide,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: ReactNode
  children: ReactNode
  wide?: boolean
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-ink/40" />
        <Dialog.Content
          className={`fixed top-1/2 left-1/2 z-40 max-h-[calc(100svh-2rem)] w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-lg bg-paper p-6 shadow-xl ${wide ? 'max-w-xl' : 'max-w-md'}`}
        >
          <Dialog.Title className="text-lg font-medium">{title}</Dialog.Title>
          {description ? <Dialog.Description className="mt-1 text-sm text-muted">{description}</Dialog.Description> : <Dialog.Description className="sr-only">{title}</Dialog.Description>}
          <div className="mt-5">{children}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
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
              {/* For irreversible actions the focus starts on Cancel, so pressing Enter twice can't confirm by accident */}
              <Button variant="secondary" onClick={() => close(false)} autoFocus={state?.danger}>
                Cancel
              </Button>
              <Button variant={state?.danger ? 'danger' : 'primary'} onClick={() => close(true)} autoFocus={!state?.danger}>
                {state?.confirmLabel}
              </Button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </ConfirmContext.Provider>
  )
}

