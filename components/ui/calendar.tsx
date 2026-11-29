'use client'

import * as React from 'react'
import {
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from 'lucide-react'
import { DayButton, DayPicker, getDefaultClassNames } from 'react-day-picker'

import { cn } from '@/lib/utils'
import { Button, buttonVariants } from '@/components/ui/button'

function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  captionLayout = 'label',
  buttonVariant = 'ghost',
  formatters,
  components,
  ...props
}: React.ComponentProps<typeof DayPicker> & {
  buttonVariant?: React.ComponentProps<typeof Button>['variant']
}) {
  const defaultClassNames = getDefaultClassNames()

  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      className={cn(
        'bg-transparent group/calendar p-3 [--cell-size:32px] [[data-slot=card-content]_&]:bg-transparent [[data-slot=popover-content]_&]:bg-transparent',
        String.raw`rtl:**:[.rdp-button\_next>svg]:rotate-180`,
        String.raw`rtl:**:[.rdp-button\_previous>svg]:rotate-180`,
        className,
      )}
      captionLayout={captionLayout}
      formatters={{
        formatMonthDropdown: (date) =>
          date.toLocaleString('default', { month: 'short' }),
        ...formatters,
      }}
      classNames={{
        root: cn('w-full', defaultClassNames.root),
        months: cn(
          'flex w-full gap-4 flex-col md:flex-row relative',
          defaultClassNames.months,
        ),
        month: cn('flex flex-col w-full min-w-[300px] gap-5', defaultClassNames.month),
        nav: cn(
          'flex items-center gap-2 absolute top-0 right-0 justify-end',
          defaultClassNames.nav,
        ),
        button_previous: cn(
          buttonVariants({ variant: buttonVariant }),
          'size-8 rounded-full aria-disabled:opacity-40 p-0 select-none text-gray-500 hover:bg-gray-100',
          defaultClassNames.button_previous,
        ),
        button_next: cn(
          buttonVariants({ variant: buttonVariant }),
          'size-8 rounded-full aria-disabled:opacity-40 p-0 select-none text-gray-500 hover:bg-gray-100',
          defaultClassNames.button_next,
        ),
        month_caption: cn(
          'flex items-center justify-start h-8 w-full pr-20',
          defaultClassNames.month_caption,
        ),
        dropdowns: cn(
          'w-full flex items-center text-sm font-medium justify-center h-8 gap-1.5',
          defaultClassNames.dropdowns,
        ),
        dropdown_root: cn(
          'relative has-focus:border-ring border border-input shadow-xs has-focus:ring-ring/50 has-focus:ring-[3px] rounded-md',
          defaultClassNames.dropdown_root,
        ),
        dropdown: cn(
          'absolute bg-popover inset-0 opacity-0',
          defaultClassNames.dropdown,
        ),
        caption_label: cn(
          'select-none font-medium',
          captionLayout === 'label'
            ? 'text-sm font-semibold uppercase tracking-wide text-gray-700'
            : 'rounded-md pl-2 pr-1 flex items-center gap-1 text-sm h-8 [&>svg]:text-muted-foreground [&>svg]:size-3.5',
          defaultClassNames.caption_label,
        ),
        table: 'w-full table-fixed border-collapse',
        weekdays: cn('flex', defaultClassNames.weekdays),
        weekday: cn(
          'text-muted-foreground rounded-md flex-1 font-medium text-[0.65rem] uppercase tracking-wide select-none',
          defaultClassNames.weekday,
        ),
        week: cn('flex w-full mt-2.5', defaultClassNames.week),
        week_number_header: cn(
          'select-none w-8',
          defaultClassNames.week_number_header,
        ),
        week_number: cn(
          'text-[0.8rem] select-none text-muted-foreground',
          defaultClassNames.week_number,
        ),
        day: cn(
          'relative w-full h-full p-0 text-center group/day aspect-square select-none',
          defaultClassNames.day,
        ),
        range_start: cn(
          'rounded-l-md bg-accent',
          defaultClassNames.range_start,
        ),
        range_middle: cn('rounded-none', defaultClassNames.range_middle),
        range_end: cn('rounded-r-md bg-accent', defaultClassNames.range_end),
        today: cn(defaultClassNames.today, 'bg-transparent text-inherit rounded-full'),
        outside: cn(
          defaultClassNames.outside,
          'text-gray-400 aria-selected:text-gray-400',
        ),
        disabled: cn(
          defaultClassNames.disabled,
          'text-gray-500 opacity-100',
        ),
        hidden: cn('invisible', defaultClassNames.hidden),
        ...classNames,
      }}
      components={{
        Root: ({ className, rootRef, ...props }) => {
          return (
            <div
              data-slot="calendar"
              ref={rootRef}
              className={cn(className)}
              {...props}
            />
          )
        },
        Chevron: ({ className, orientation, ...props }) => {
          if (orientation === 'left') {
            return (
              <ChevronLeftIcon className={cn('size-4', className)} {...props} />
            )
          }

          if (orientation === 'right') {
            return (
              <ChevronRightIcon
                className={cn('size-4', className)}
                {...props}
              />
            )
          }

          return (
            <ChevronDownIcon className={cn('size-4', className)} {...props} />
          )
        },
        DayButton: CalendarDayButton,
        WeekNumber: ({ children, ...props }) => {
          return (
            <td {...props}>
              <div className="flex size-8 items-center justify-center text-center">
                {children}
              </div>
            </td>
          )
        },
        ...components,
      }}
      {...props}
    />
  )
}

function CalendarDayButton({
  className,
  day,
  modifiers,
  ...props
}: React.ComponentProps<typeof DayButton>) {
  const defaultClassNames = getDefaultClassNames()

  const ref = React.useRef<HTMLButtonElement>(null)
  React.useEffect(() => {
    if (modifiers.focused) ref.current?.focus()
  }, [modifiers.focused])

  // Availability levels are separate modifiers so full dates remain visibly red even while disabled.
  const isFullyBooked = modifiers.fullyBooked
  const isLowAvailability = modifiers.lowAvailability
  const isGoodAvailability = modifiers.goodAvailability
  const isDisabled = modifiers.disabled

  return (
    <Button
      ref={ref}
      variant="ghost"
      size="icon"
      data-day={day.date.toLocaleDateString()}
      data-selected-single={
        modifiers.selected &&
        !modifiers.range_start &&
        !modifiers.range_end &&
        !modifiers.range_middle
      }
      data-today={modifiers.today}
      data-range-start={modifiers.range_start}
      data-range-end={modifiers.range_end}
      data-range-middle={modifiers.range_middle}
      className={cn(
        'flex h-9 w-9 min-w-9 mx-auto items-center justify-center rounded-full text-sm font-medium leading-none transition-colors disabled:opacity-100 aria-disabled:opacity-100 focus-visible:ring-gray-300 data-[today=true]:border-2 data-[today=true]:border-[#591FFF] data-[today=true]:bg-transparent [&>span]:hidden',
        'data-[selected-single=true]:bg-[#591FFF] data-[selected-single=true]:text-white data-[range-middle=true]:bg-accent data-[range-middle=true]:text-accent-foreground data-[range-start=true]:bg-[#591FFF] data-[range-start=true]:text-white data-[range-end=true]:bg-[#591FFF] data-[range-end=true]:text-white group-data-[focused=true]/day:ring-gray-300 group-data-[focused=true]/day:ring-[2px]',
        // Availability gradients use round backgrounds like the supplied reference.
        isFullyBooked && !modifiers.selected && 'bg-gradient-to-br from-red-100 to-rose-200 text-red-700 font-bold opacity-100 cursor-pointer hover:from-red-200 hover:to-rose-300 hover:text-red-800',
        isLowAvailability && !isDisabled && !modifiers.selected && 'bg-gradient-to-br from-yellow-50 to-amber-200 text-amber-800 font-semibold hover:from-yellow-100 hover:to-amber-300 hover:text-amber-900 cursor-pointer',
        isGoodAvailability && !isDisabled && !modifiers.selected && 'bg-gradient-to-br from-emerald-50 to-green-200 text-green-800 font-semibold hover:from-emerald-100 hover:to-green-300 hover:text-green-900 cursor-pointer',
        isDisabled && !isFullyBooked && 'bg-gray-100 text-gray-500 cursor-not-allowed hover:bg-gray-100 font-normal',
        !isDisabled && !isFullyBooked && !isLowAvailability && !isGoodAvailability && 'hover:bg-[#591FFF]/10 cursor-pointer',
        defaultClassNames.day,
        className,
      )}
      {...props}
    />
  )
}

export { Calendar, CalendarDayButton }
