import { type ComponentProps, useId } from 'react';
import { cn } from '@/lib/utils';

/** Labelled input with its error message announced to screen readers. */
export function Field({ label, error, className, ...props }: ComponentProps<'input'> & { label: string; error?: string }) {
  const id = useId();
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : undefined}
        className={cn(
          'h-11 w-full rounded-md border border-slate-300 bg-surface px-3 text-base focus-visible:border-brand focus-visible:outline-2 focus-visible:outline-brand/40',
          error && 'border-red-600',
          className,
        )}
        {...props}
      />
      {error && (
        <p id={`${id}-error`} className="text-sm text-red-800">
          {error}
        </p>
      )}
    </div>
  );
}
