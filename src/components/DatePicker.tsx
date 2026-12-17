import { useState } from 'react'
import { Popover } from 'radix-ui'
import { DayPicker } from 'react-day-picker'
import { format, parseISO } from 'date-fns'
import { ChevronIcon } from './icons'
import { focus } from './layout'

/**
 * shadcn/ui Date Picker (Radix Popover + react-day-picker calendar), in the site's style. Use instead of
 * <input type="date">. `value` is "YYYY-MM-DD" or ''. A hidden input carries the value when `name` is given,
 * so it works inside an ordinary form.
 */
export function DatePicker({
  value,
  onChange,
  name,
  id,
  placeholder = 'Choose a date',
  fromToday = true,
  className = '',
  'aria-describedby': describedBy,
}: {
  value: string
  onChange: (value: string) => void
  name?: string
  id?: string
  placeholder?: string
  /** Only allow today and later */
  fromToday?: boolean
  className?: string
  'aria-describedby'?: string
}) {
  const [open, setOpen] = useState(false)
  const selected = value ? parseISO(value) : undefined
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      {name && <input type="hidden" name={name} value={value} />}
      <Popover.Trigger
        id={id}
        aria-describedby={describedBy}
        className={`flex w-full cursor-pointer items-center justify-between gap-3 text-left ${value ? '' : 'text-muted'} ${focus} ${className}`}
      >
        {selected ? format(selected, 'EEEE d MMMM yyyy') : placeholder}
        <ChevronIcon className="size-3.5 shrink-0 text-ink" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content align="start" sideOffset={8} className="z-50 border border-seam bg-paper p-3 text-ink shadow-[0_12px_32px_-12px_rgb(0_0_0/0.25)] data-[state=open]:animate-select-in">
          <DayPicker
            mode="single"
            selected={selected}
            defaultMonth={selected}
            onSelect={(day) => {
              onChange(day ? format(day, 'yyyy-MM-dd') : '')
              setOpen(false)
            }}
            disabled={fromToday ? { before: today } : undefined}
            weekStartsOn={1}
            classNames={{
              months: 'relative',
              month_caption: 'flex h-9 items-center justify-center text-sm font-medium',
              nav: 'absolute inset-x-0 top-0 flex h-9 items-center justify-between',
              button_previous: `grid size-9 cursor-pointer place-items-center hover:bg-shelf disabled:opacity-30 ${focus}`,
              button_next: `grid size-9 cursor-pointer place-items-center hover:bg-shelf disabled:opacity-30 ${focus}`,
              chevron: 'size-4 fill-ink',
              weekdays: 'flex',
              weekday: 'w-10 pb-1 text-center text-xs font-normal text-muted',
              week: 'flex',
              day: 'size-10 p-0 text-center text-sm',
              day_button: `size-10 cursor-pointer hover:bg-shelf disabled:cursor-default disabled:hover:bg-transparent ${focus}`,
              selected: '[&>button]:bg-ink [&>button]:text-paper [&>button]:hover:bg-ink',
              today: 'font-semibold underline underline-offset-4',
              outside: 'text-muted/50',
              disabled: 'text-muted/40',
            }}
          />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
