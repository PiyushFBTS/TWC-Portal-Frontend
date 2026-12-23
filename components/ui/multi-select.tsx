'use client';

import { Check, ChevronDown } from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { Skeleton } from './loading';

export interface MultiSelectOption {
  id: number;
  label: string;
}

interface Props {
  label: string;
  options: MultiSelectOption[];
  value: number[];
  onChange: (ids: number[]) => void;
  placeholder?: string;
  hint?: string;
  error?: string;
  loading?: boolean;
}

/** A dropdown with checkboxes, a search box, and Select all / Clear for the choices it shows. */
export function MultiSelect({ label, options, value, onChange, placeholder = 'Choose…', hint, error, loading }: Props) {
  const uid = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const rootRef = useRef<HTMLDivElement>(null);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? options.filter((o) => o.label.toLowerCase().includes(q)) : options;
  }, [options, query]);
  const shownIds = shown.map((o) => o.id);
  const allShownPicked = shownIds.length > 0 && shownIds.every((id) => value.includes(id));
  const selectedLabels = options.filter((o) => value.includes(o.id)).map((o) => o.label);

  // Close on a click outside, or on Escape.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const toggle = (id: number) => onChange(value.includes(id) ? value.filter((v) => v !== id) : [...value, id]);
  // Select all adds every choice that is showing (all of them when the search box is empty).
  // If they are all already picked, it removes them instead.
  const toggleAllShown = () =>
    onChange(allShownPicked ? value.filter((id) => !shownIds.includes(id)) : [...new Set([...value, ...shownIds])]);

  const summary =
    value.length === 0
      ? placeholder
      : value.length <= 2
        ? selectedLabels.join(', ')
        : `${value.length} selected`;

  return (
    <div ref={rootRef} className="relative">
      <span id={`${uid}-label`} className="mb-1.5 block text-sm font-medium">
        {label}
      </span>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-labelledby={`${uid}-label ${uid}-button`}
        aria-invalid={!!error}
        disabled={loading}
        onClick={() => setOpen(!open)}
        id={`${uid}-button`}
        className={cn(
          'flex h-11 w-full items-center justify-between gap-2 rounded-md border bg-surface px-3 text-left text-base',
          error ? 'border-red-600' : 'border-slate-300',
          value.length === 0 && 'text-slate-500',
        )}
      >
        <span className="truncate">{loading ? <Skeleton className="h-4 w-32" /> : summary}</span>
        <ChevronDown aria-hidden className="size-4 flex-none text-slate-500" />
      </button>

      {open && (
        <div className="absolute z-50 mt-1 w-full rounded-md border border-slate-300 bg-surface shadow-lg">
          <div className="space-y-2 border-b border-slate-200 p-2">
            <input
              type="search"
              aria-label={`Search ${label.toLowerCase()}`}
              placeholder="Type to find…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="h-10 w-full rounded-md border border-slate-300 px-3 text-base"
            />
            <div className="flex items-center justify-between text-sm">
              <button
                type="button"
                onClick={toggleAllShown}
                disabled={shownIds.length === 0}
                className="rounded px-2 py-1 font-medium text-brand-ink hover:bg-brand-soft disabled:text-slate-400"
              >
                {allShownPicked ? 'Clear shown' : `Select all${query.trim() ? ' shown' : ''} (${shownIds.length})`}
              </button>
              {value.length > 0 && (
                <button type="button" onClick={() => onChange([])} className="rounded px-2 py-1 text-slate-700 hover:bg-slate-100">
                  Clear all ({value.length})
                </button>
              )}
            </div>
          </div>
          <ul role="listbox" aria-multiselectable="true" aria-label={label} className="max-h-64 overflow-y-auto py-1">
            {shown.length === 0 && <li className="px-3 py-2 text-sm text-slate-600">{options.length === 0 ? 'Nothing to choose from yet.' : 'No match.'}</li>}
            {shown.map((o) => {
              const picked = value.includes(o.id);
              return (
                <li key={o.id} role="option" aria-selected={picked}>
                  <button
                    type="button"
                    onClick={() => toggle(o.id)}
                    className="flex min-h-10 w-full items-center gap-3 px-3 text-left text-sm hover:bg-slate-100"
                  >
                    <span
                      aria-hidden
                      className={cn(
                        'flex size-5 flex-none items-center justify-center rounded border',
                        picked ? 'border-brand bg-brand text-white' : 'border-slate-400 bg-surface',
                      )}
                    >
                      {picked && <Check size={14} />}
                    </span>
                    {o.label}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {hint && <p className="mt-1 text-sm text-slate-600">{hint}</p>}
      {error && <p className="mt-1 text-sm text-red-800">{error}</p>}
    </div>
  );
}
