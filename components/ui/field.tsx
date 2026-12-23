import { Eye, EyeOff } from 'lucide-react';
import { type ComponentProps, useId, useState } from 'react';
import { cn } from '@/lib/utils';

const labelClass = 'flex items-center gap-1 text-sm font-medium text-slate-800';
const inputClass = 'h-11 w-full rounded-md border border-slate-300 bg-surface px-3 text-base shadow-sm focus-visible:border-brand focus-visible:outline-2 focus-visible:outline-brand/40';

/** Asterisk for required fields. Screen readers get "required" from the input itself. */
function RequiredMark({ required }: { required?: boolean }) {
  return required ? (
    <span aria-hidden className="text-danger">
      *
    </span>
  ) : null;
}

/** Labelled input with its error message announced to screen readers. */
export function Field({ label, error, className, ...props }: ComponentProps<'input'> & { label: string; error?: string }) {
  const id = useId();
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className={labelClass}>
        {label}
        <RequiredMark required={props.required} />
      </label>
      <input
        id={id}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : undefined}
        className={cn(inputClass, error && 'border-danger', className)}
        {...props}
      />
      {error && (
        <p id={`${id}-error`} className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

/** Password input with a show/hide control. The control is a button, so it works with the keyboard. */
export function PasswordField({ label, error, className, ...props }: ComponentProps<'input'> & { label: string; error?: string }) {
  const id = useId();
  const [shown, setShown] = useState(false);
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className={labelClass}>
        {label}
        <RequiredMark required={props.required} />
      </label>
      <div className="relative">
        <input
          id={id}
          type={shown ? 'text' : 'password'}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
          className={cn(inputClass, 'pr-11', error && 'border-danger', className)}
          {...props}
        />
        <button
          type="button"
          onClick={() => setShown((s) => !s)}
          aria-label={shown ? 'Hide password' : 'Show password'}
          aria-pressed={shown}
          className="absolute right-1 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-md text-slate-600 hover:bg-slate-100 hover:text-slate-900"
        >
          {shown ? <EyeOff size={18} aria-hidden /> : <Eye size={18} aria-hidden />}
        </button>
      </div>
      {error && (
        <p id={`${id}-error`} className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
