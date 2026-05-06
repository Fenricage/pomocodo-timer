import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '@/lib/utils'

const buttonVariants = cva(
  'inline-flex cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-none border-0 bg-transparent font-mono text-sm font-medium shadow-none transition-colors disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*="size-"])]:size-4 [&_svg]:shrink-0 outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40',
  {
    variants: {
      variant: {
        default: 'text-primary hover:text-primary/75',
        destructive: 'text-destructive hover:text-destructive/75',
        outline: 'text-foreground hover:text-primary',
        secondary: 'text-muted-foreground hover:text-foreground',
        ghost: 'text-muted-foreground hover:text-foreground',
        link: '!h-auto min-h-0 px-0 py-0.5 text-primary underline-offset-4 hover:text-primary/75 hover:underline'
      },
      size: {
        default: 'h-9 px-3 py-2',
        sm: 'h-8 gap-0.5 px-2.5 text-xs has-[>svg]:px-2.5',
        lg: 'h-10 px-5 has-[>svg]:px-4',
        icon: 'size-9 p-0'
      }
    },
    defaultVariants: {
      variant: 'default',
      size: 'default'
    }
  }
)

const Button = React.forwardRef<
  HTMLButtonElement,
  React.ComponentProps<'button'> & VariantProps<typeof buttonVariants>
>(function Button({ className, variant, size, children, ...props }, ref) {
  const showBrackets = variant !== 'link'

  return (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    >
      {showBrackets ? (
        <>
          <span className="select-none text-muted-foreground" aria-hidden>
            [
          </span>
          {children}
          <span className="select-none text-muted-foreground" aria-hidden>
            ]
          </span>
        </>
      ) : (
        children
      )}
    </button>
  )
})

Button.displayName = 'Button'

export { Button }
