import { cva, type VariantProps } from 'class-variance-authority';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

const button = cva(
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-4 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-60',
  {
    variants: {
      variant: {
        /** The main action on a screen. One per screen. */
        primary: 'bg-brand text-white shadow-sm hover:bg-brand-dark active:bg-brand-dark',
        /** Secondary actions: Export, Reset, Cancel. */
        outline: 'border border-slate-300 bg-surface text-slate-800 shadow-sm hover:bg-slate-100 active:bg-slate-200',
        /** Low emphasis: menu items, inline actions. */
        ghost: 'text-slate-800 hover:bg-slate-100 active:bg-slate-200',
        /** Destructive actions: delete, deactivate. Always confirmed first. */
        danger: 'bg-red-700 text-white shadow-sm hover:bg-red-800 active:bg-red-900',
      },
    },
    defaultVariants: { variant: 'primary' },
  },
);

export function Button({ className, variant, type = 'button', ...props }: ComponentProps<'button'> & VariantProps<typeof button>) {
  return <button type={type} className={cn(button({ variant }), className)} {...props} />;
}
