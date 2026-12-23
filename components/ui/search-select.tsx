'use client';

import { ChevronDown } from 'lucide-react';
import { type CSSProperties, type KeyboardEvent, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { type ComboOption, filterOptions } from '@/lib/combobox';
import { cn } from '@/lib/utils';

export interface SearchSelectProps {
  label?: string;
  /** Used instead of a visible label, e.g. in a table cell. */
  ariaLabel?: string;
  options: ComboOption[];
  value: string;
  onChange: (value: string) => void;
  /** Shown as the first choice with an empty value, e.g. "All stores". */
  placeholder?: string;
  disabled?: boolean;
  error?: string;
  hint?: string;
  title?: string;
  /** Extra classes for the input, e.g. to make it smaller in a table. */
  inputClassName?: string;
}

/** A dropdown the user can type in to find a choice quickly. */
export function SearchSelect({
  label, ariaLabel, options, value, onChange, placeholder, disabled, error, hint, title, inputClassName,
}: SearchSelectProps) {
  const uid = useId();
  const inputId = `${uid}-input`;
  const listId = `${uid}-list`;
  const notesId = `${uid}-notes`;
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  // Where the list is drawn. It is fixed to the screen, so a scrolling table or dialog cannot cut it off.
  const [box, setBox] = useState<CSSProperties | null>(null);

  const all = useMemo<ComboOption[]>(
    () => (placeholder !== undefined ? [{ value: '', label: placeholder }, ...options] : options),
    [options, placeholder],
  );
  const shown = useMemo(() => filterOptions(all, query), [all, query]);
  const selected = all.find((o) => o.value === value);
  const shownText = selected?.label ?? '';
  const activeOption = open ? shown[active] : undefined;

  const place = useCallback(() => {
    const r = inputRef.current?.getBoundingClientRect();
    if (!r) return;
    const width = Math.max(r.width, 224);
    const left = Math.max(8, Math.min(r.left, window.innerWidth - width - 8));
    const spaceBelow = window.innerHeight - r.bottom;
    // Open upwards when there is not enough room below.
    setBox(spaceBelow < 240 && r.top > spaceBelow ? { left, width, bottom: window.innerHeight - r.top + 4 } : { left, width, top: r.bottom + 4 });
  }, []);
  // Measure before paint, so the list never shows at a stale position.
  useLayoutEffect(() => {
    if (!open) return;
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [open, place]);

  // Keep the highlighted choice in view while the user moves through the list.
  useEffect(() => {
    if (open) document.getElementById(`${uid}-opt-${active}`)?.scrollIntoView({ block: 'nearest' });
  }, [open, active, uid]);

  const openList = () => {
    if (disabled) return;
    setQuery('');
    setActive(Math.max(0, all.findIndex((o) => o.value === value)));
    setOpen(true);
  };
  const choose = (option: ComboOption) => {
    onChange(option.value);
    setOpen(false);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) {
        openList();
        return;
      }
      const step = e.key === 'ArrowDown' ? 1 : -1;
      setActive((a) => Math.min(Math.max(a + step, 0), Math.max(shown.length - 1, 0)));
    } else if (e.key === 'Enter' && open) {
      e.preventDefault();
      if (activeOption) choose(activeOption);
    } else if (e.key === 'Escape' && open) {
      // Close only the list, not the dialog around it.
      e.preventDefault();
      setOpen(false);
    } else if (e.key === 'Tab') {
      setOpen(false);
    }
  };

  return (
    <div className="relative">
      {label ? (
        <label htmlFor={inputId} className="mb-1.5 block text-sm font-medium">
          {label}
        </label>
      ) : null}
      <div className="relative">
        <input
          ref={inputRef}
          id={inputId}
          type="text"
          role="combobox"
          autoComplete="off"
          aria-label={label ? undefined : ariaLabel}
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={activeOption ? `${uid}-opt-${shown.indexOf(activeOption)}` : undefined}
          aria-invalid={!!error}
          aria-describedby={notesId}
          title={title}
          disabled={disabled}
          data-value={value}
          value={open ? query : shownText}
          placeholder={placeholder}
          onClick={() => (open ? setOpen(false) : openList())}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
            setOpen(true);
          }}
          onKeyDown={onKeyDown}
          onBlur={() => setOpen(false)}
          className={cn(
            'h-11 w-full rounded-md border bg-surface py-0 pl-3 pr-9 text-base focus-visible:outline-2 focus-visible:outline-brand/40 disabled:bg-slate-100 disabled:text-slate-500',
            error ? 'border-red-600' : 'border-slate-300',
            inputClassName,
          )}
        />
        <ChevronDown aria-hidden className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
      </div>
      {open && box && typeof document !== 'undefined' && createPortal(
        <ul
          id={listId}
          role="listbox"
          aria-label={label ?? ariaLabel}
          style={{ ...box, position: 'fixed' }}
          className="z-50 max-h-64 overflow-auto rounded-md border border-slate-300 bg-surface py-1 text-sm shadow-lg"
        >
          {shown.length === 0 && <li className="px-3 py-2 text-slate-600">No match</li>}
          {shown.map((o, i) => (
            <li
              key={`${o.value}-${i}`}
              id={`${uid}-opt-${i}`}
              data-value={o.value}
              role="option"
              aria-selected={o.value === value}
              // mouseDown (not click) so the input does not lose focus first.
              onMouseDown={(e) => {
                e.preventDefault();
                choose(o);
              }}
              onMouseEnter={() => setActive(i)}
              className={cn(
                'cursor-pointer px-3 py-2 leading-snug',
                i === active && 'bg-brand/10',
                o.value === value && 'font-semibold',
                o.value === '' && 'text-slate-600',
              )}
            >
              {o.label}
            </li>
          ))}
        </ul>,
        document.body,
      )}
      <div id={notesId}>
        {hint && <p className="mt-1 text-sm text-slate-600">{hint}</p>}
        {error && <p className="mt-1 text-sm text-red-800">{error}</p>}
      </div>
    </div>
  );
}
