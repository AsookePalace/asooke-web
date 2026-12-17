import type { ComponentProps } from 'react'
import { Switch as SwitchPrimitive } from 'radix-ui'
import { Check } from 'lucide-react'
import { focus } from './layout'

/**
 * shadcn/ui Switch (Radix): an on/off control. A 48×28 track (a soft inset grey when off, emerald when on) with a
 * white knob centred in it that slides across with a small overshoot and shows a check mark when on.
 */
export function Switch({ className = '', ...props }: ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      className={`group relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full bg-ink/15 p-0.5 shadow-[inset_0_1px_2px_rgb(0_0_0/0.12)] transition-colors duration-200 hover:bg-ink/25 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-cloth-emerald data-[state=checked]:hover:bg-cloth-emerald/90 motion-reduce:transition-none ${focus} ${className}`}
      {...props}
    >
      <SwitchPrimitive.Thumb className="grid size-6 translate-x-0 place-items-center rounded-full bg-paper shadow-[0_1px_3px_rgb(0_0_0/0.25),0_0_0_0.5px_rgb(0_0_0/0.06)] transition-transform duration-200 ease-[cubic-bezier(0.3,1.4,0.6,1)] data-[state=checked]:translate-x-5 motion-reduce:transition-none">
        <Check
          aria-hidden="true"
          strokeWidth={3.5}
          className="size-3 scale-50 text-cloth-emerald opacity-0 transition duration-200 group-data-[state=checked]:scale-100 group-data-[state=checked]:opacity-100 motion-reduce:transition-none"
        />
      </SwitchPrimitive.Thumb>
    </SwitchPrimitive.Root>
  )
}
