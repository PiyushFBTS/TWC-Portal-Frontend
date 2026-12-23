import { type ChangeEvent, type ComponentProps, useId } from 'react';
import { SearchSelect } from './search-select';
import { cn } from '@/lib/utils';

type Labelled = { label: string; error?: string; hint?: string };
const box = (error?: string) =>
  cn('w-full rounded-md border bg-surface px-3 text-base focus-visible:outline-2 focus-visible:outline-brand/40', error ? 'border-red-600' : 'border-slate-300');

function Notes({ id, hint, error }: { id: string; hint?: string; error?: string }) {
  return (
    <div id={id}>
      {hint && <p className="mt-1 text-sm text-slate-600">{hint}</p>}
      {error && <p className="mt-1 text-sm text-red-800">{error}</p>}
    </div>
  );
}

export function TextArea({ label, error, hint, ...props }: ComponentProps<'textarea'> & Labelled) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      <textarea id={id} rows={3} aria-invalid={!!error} aria-describedby={`${id}-notes`} className={cn(box(error), 'py-2')} {...props} />
      <Notes id={`${id}-notes`} hint={hint} error={error} />
    </div>
  );
}

/** A searchable dropdown. Its onChange gets an event-like object, so `e.target.value` still works. */
export function Select({
  label, error, hint, choices, placeholder, value, onChange, disabled, name, title,
}: Labelled & {
  choices: { id: number; name: string }[];
  placeholder?: string;
  value?: string | number | null;
  onChange?: (e: ChangeEvent<HTMLSelectElement>) => void;
  disabled?: boolean;
  name?: string;
  title?: string;
}) {
  return (
    <SearchSelect
      label={label}
      error={error}
      hint={hint}
      placeholder={placeholder}
      disabled={disabled}
      title={title}
      value={value == null ? '' : String(value)}
      options={choices.map((c) => ({ value: String(c.id), label: c.name }))}
      onChange={(next) => onChange?.({ target: { name, value: next } } as unknown as ChangeEvent<HTMLSelectElement>)}
    />
  );
}
