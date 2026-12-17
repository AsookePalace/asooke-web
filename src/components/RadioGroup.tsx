import type { ComponentProps } from 'react'
import { RadioGroup as RadioGroupPrimitive } from 'radix-ui'

/**
 * shadcn/ui RadioGroup (Radix). Use instead of <input type="radio">. Items are unstyled on purpose so each use can
 * look its own way (colour swatches, status buttons); style the checked one with `data-[state=checked]:`.
 * Arrow keys move between items, as with native radios.
 */
export const RadioGroup = RadioGroupPrimitive.Root

export function RadioGroupItem({ className = '', ...props }: ComponentProps<typeof RadioGroupPrimitive.Item>) {
  return <RadioGroupPrimitive.Item className={`cursor-pointer disabled:cursor-not-allowed ${className}`} {...props} />
}
