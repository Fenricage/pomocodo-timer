import * as React from 'react'

import { cn } from '@/lib/utils'

function Card({ className, children, ...props }: React.ComponentProps<'div'>): React.JSX.Element {
  return (
    <div
      data-slot="card"
      className={cn(
        'relative flex flex-col gap-6 rounded-none bg-transparent py-6 text-card-foreground',
        className
      )}
      {...props}
    >
      <span data-corner-plus className="pointer-events-none absolute -top-3 -left-1 text-muted-foreground">
        +
      </span>
      <span
        data-corner-plus
        className="pointer-events-none absolute -top-3 -right-1 text-muted-foreground"
      >
        +
      </span>
      <span
        data-corner-plus
        className="pointer-events-none absolute -bottom-3 -left-1 text-muted-foreground"
      >
        +
      </span>
      <span
        data-corner-plus
        className="pointer-events-none absolute -right-1 -bottom-3 text-muted-foreground"
      >
        +
      </span>
      {children}
    </div>
  )
}

function CardHeader({ className, ...props }: React.ComponentProps<'div'>): React.JSX.Element {
  return (
    <div
      data-slot="card-header"
      className={cn(
        '@container/card-header grid auto-rows-min grid-rows-[auto_auto] items-start gap-2 px-6 has-data-[slot=card-action]:grid-cols-[1fr_auto] [.border-b]:pb-6',
        className
      )}
      {...props}
    />
  )
}

function CardTitle({ className, ...props }: React.ComponentProps<'div'>): React.JSX.Element {
  return (
    <div
      data-slot="card-title"
      className={cn('leading-none font-semibold', className)}
      {...props}
    />
  )
}

function CardDescription({ className, ...props }: React.ComponentProps<'div'>): React.JSX.Element {
  return (
    <div
      data-slot="card-description"
      className={cn('text-sm text-muted-foreground', className)}
      {...props}
    />
  )
}

function CardContent({ className, ...props }: React.ComponentProps<'div'>): React.JSX.Element {
  return <div data-slot="card-content" className={cn('px-6', className)} {...props} />
}

function CardFooter({ className, ...props }: React.ComponentProps<'div'>): React.JSX.Element {
  return (
    <div
      data-slot="card-footer"
      className={cn('flex items-center px-6 [.border-t]:pt-6', className)}
      {...props}
    />
  )
}

export { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle }
