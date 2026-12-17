import type { ComponentProps } from 'react'
import { Toggle as TogglePrimitive } from 'radix-ui'

/** shadcn/ui Toggle (Radix): a button that stays pressed. Style the pressed state with `data-[state=on]:`. */
export function Toggle({ className = '', ...props }: ComponentProps<typeof TogglePrimitive.Root>) {
  return <TogglePrimitive.Root className={`cursor-pointer disabled:cursor-default ${className}`} {...props} />
}
