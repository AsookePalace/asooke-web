import type { ComponentProps } from 'react'
import { Switch as SwitchPrimitive } from 'radix-ui'
import { focus } from './layout'

/** shadcn/ui Switch (Radix): an on/off control. */
export function Switch({ className = '', ...props }: ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full bg-seam transition-colors disabled:cursor-not-allowed disabled:opacity-60 data-[state=checked]:bg-ink ${focus} ${className}`}
      {...props}
    >
      <SwitchPrimitive.Thumb className="block size-5 translate-x-0.5 rounded-full bg-paper shadow transition-transform data-[state=checked]:translate-x-[22px]" />
    </SwitchPrimitive.Root>
  )
}
