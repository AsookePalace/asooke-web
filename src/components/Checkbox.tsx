import type { ComponentProps } from 'react'
import { Checkbox as CheckboxPrimitive } from 'radix-ui'
import { CheckIcon } from './icons'
import { focus } from './layout'

/** shadcn/ui Checkbox (Radix), in the site's black and white. Use instead of <input type="checkbox">. */
export function Checkbox({ className = '', ...props }: ComponentProps<typeof CheckboxPrimitive.Root>) {
  return (
    <CheckboxPrimitive.Root
      className={`grid size-[18px] shrink-0 cursor-pointer place-items-center border border-ink/40 bg-paper transition-colors hover:border-ink disabled:cursor-default disabled:border-seam data-[state=checked]:border-ink data-[state=checked]:bg-ink data-[state=checked]:text-paper ${focus} ${className}`}
      {...props}
    >
      <CheckboxPrimitive.Indicator>
        <CheckIcon className="size-3.5" />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  )
}
