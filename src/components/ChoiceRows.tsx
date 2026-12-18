import type { ReactNode } from 'react'
import { RadioGroup, RadioGroupItem } from './RadioGroup'
import { fieldHint, fieldLabel, focus } from './layout'

export type Choice = { value: string; label: ReactNode; aside?: ReactNode }

/**
 * A short list of choices as full-width rows with a round marker (checkout's delivery prices, the booking form's
 * service and meeting place). The chosen row gets a wine border. Arrow keys move between rows.
 */
export function ChoiceRows({
  id,
  label,
  choices,
  value,
  onChange,
  error,
  hint,
  columns = false,
}: {
  id: string
  label: string
  choices: Choice[]
  value: string | null
  onChange: (value: string) => void
  error?: string
  hint?: ReactNode
  /** Side by side from small screens up (for short labels) */
  columns?: boolean
}) {
  return (
    <div id={id}>
      <p id={`${id}-label`} className={fieldLabel}>
        {label}
      </p>
      <RadioGroup
        value={value ?? undefined}
        onValueChange={onChange}
        aria-labelledby={`${id}-label`}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        className={`mt-2 grid gap-2 ${columns ? 'sm:grid-flow-col sm:auto-cols-fr' : ''}`}
      >
        {choices.map((c) => (
          <RadioGroupItem
            key={c.value}
            value={c.value}
            className={`flex w-full items-center justify-between gap-4 border border-seam bg-paper px-4 py-3.5 text-left text-ui transition-colors hover:border-ink ${focus} data-[state=checked]:border-cloth-wine data-[state=checked]:ring-1 data-[state=checked]:ring-cloth-wine`}
          >
            <span className="flex items-center gap-3">
              <span aria-hidden="true" className={`grid size-4.5 shrink-0 place-items-center rounded-full border ${value === c.value ? 'border-cloth-wine' : 'border-muted'}`}>
                {value === c.value && <span className="size-2.5 rounded-full bg-cloth-wine" />}
              </span>
              {c.label}
            </span>
            {c.aside}
          </RadioGroupItem>
        ))}
      </RadioGroup>
      {error ? (
        <span id={`${id}-error`} role="alert" className="mt-1 block text-sm font-medium">
          {error}
        </span>
      ) : (
        hint && (
          <span id={`${id}-hint`} className={`${fieldHint} block`}>
            {hint}
          </span>
        )
      )}
    </div>
  )
}
