'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Loader2, Search, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { type KeyboardEvent as ReactKeyboardEvent, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '@/lib/api';
import { useDebounced } from '@/lib/hooks';
import { MIN_QUERY, pageResults } from '@/lib/search';
import type { Role, SearchGroup, SearchResponse } from '@/lib/shared';
import { cn } from '@/lib/utils';
import { queryOf } from '@/lib/reports';

interface Flat {
  key: string;
  title: string;
  detail: string | null;
  href: string;
  module: string;
}

/**
 * Header search. Pages match at once; records come from the server after a short pause in typing.
 * Keys: / or Ctrl+K to focus, arrows to move, Enter to open, Escape to close.
 */
export function GlobalSearch({ role, expanded, onDone }: { role: Role; expanded: boolean; onDone: () => void }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const term = text.trim();
  const settled = useDebounced(term, 250);

  const remote = useQuery({
    queryKey: ['search', settled],
    queryFn: () => api<SearchResponse>(`/search${queryOf({ q: settled })}`),
    enabled: settled.length >= MIN_QUERY,
    placeholderData: keepPreviousData,
  });

  const groups = useMemo<SearchGroup[]>(() => {
    const pages = pageResults(role, term);
    return [...(pages ? [pages] : []), ...(term.length >= MIN_QUERY && settled === term ? (remote.data?.groups ?? []) : [])];
  }, [role, term, settled, remote.data]);

  const flat = useMemo<Flat[]>(
    () => groups.flatMap((g) => g.items.map((i) => ({ key: `${g.module}-${i.id}`, title: i.title, detail: i.detail, href: i.href, module: g.module }))),
    [groups],
  );

  const showPanel = open && term.length > 0;
  const waiting = (term.length >= MIN_QUERY && settled !== term) || (remote.isFetching && !remote.data);

  // Keyboard shortcuts: / and Ctrl+K focus the search box, unless the user is already typing somewhere.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = document.activeElement as HTMLElement | null;
      const typing = !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable);
      if ((e.key === '/' && !typing) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) {
        e.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Clicking outside closes the results.
  useEffect(() => {
    if (!showPanel) return;
    const onDown = (e: MouseEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [showPanel]);

  const go = (href: string) => {
    router.push(href);
    setText('');
    setOpen(false);
    setActive(-1);
    inputRef.current?.blur();
    onDone();
  };

  const onKeyDown = (e: ReactKeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!showPanel) setOpen(true);
      if (flat.length === 0) return;
      const step = e.key === 'ArrowDown' ? 1 : -1;
      setActive((a) => (a + step + flat.length) % flat.length);
    } else if (e.key === 'Enter') {
      const pick = flat[active >= 0 ? active : 0];
      if (pick) {
        e.preventDefault();
        go(pick.href);
      }
    } else if (e.key === 'Escape') {
      if (showPanel) setOpen(false);
      else {
        setText('');
        inputRef.current?.blur();
        onDone();
      }
    }
  };

  return (
    <div
      ref={boxRef}
      role="search"
      className={cn(
        'relative w-full md:mx-4 md:max-w-xl md:flex-1',
        expanded ? 'order-last flex' : 'hidden md:flex',
      )}
    >
      <div className="relative w-full">
        <Search size={16} aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
        <input
          ref={inputRef}
          type="search"
          role="combobox"
          aria-label="Search pages and records"
          aria-expanded={showPanel}
          aria-controls="global-search-results"
          aria-autocomplete="list"
          aria-activedescendant={showPanel && active >= 0 ? `search-opt-${active}` : undefined}
          placeholder="Search pages, stores, consultants…"
          value={text}
          autoComplete="off"
          onChange={(e) => {
            setText(e.target.value);
            setActive(-1);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          className="h-10 w-full rounded-md border border-slate-300 bg-surface pl-9 pr-9 text-sm placeholder:text-slate-500 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30 [&::-webkit-search-cancel-button]:hidden"
        />
        {text && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              setText('');
              setActive(-1);
              inputRef.current?.focus();
            }}
            className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded text-slate-500 hover:bg-slate-100"
          >
            <X size={14} aria-hidden />
          </button>
        )}
      </div>

      {showPanel && (
        <div className="absolute left-0 right-0 top-full z-40 mt-2 max-h-[70vh] overflow-y-auto rounded-lg border border-slate-200 bg-surface p-1 shadow-lg">
          {term.length < MIN_QUERY ? (
            <p className="px-3 py-3 text-sm text-slate-600">Type at least {MIN_QUERY} characters.</p>
          ) : (
            <ul id="global-search-results" role="listbox" aria-label="Search results">
              {groups.map((group) => (
                <li key={group.module} role="presentation" className="pt-1 first:pt-0">
                  <p className="px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-slate-500">{group.module}</p>
                  <ul>
                    {group.items.map((item) => {
                      const index = flat.findIndex((f) => f.key === `${group.module}-${item.id}`);
                      const isActive = index === active;
                      return (
                        <li
                          key={`${group.module}-${item.id}`}
                          id={`search-opt-${index}`}
                          role="option"
                          aria-selected={isActive}
                          onMouseEnter={() => setActive(index)}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => go(item.href)}
                          className={cn(
                            'flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-md px-3 text-sm text-slate-800',
                            isActive && 'bg-brand-soft text-brand-ink',
                          )}
                        >
                          <span className="truncate font-medium">{item.title}</span>
                          {item.detail && <span className="hidden truncate text-xs text-slate-500 sm:block">{item.detail}</span>}
                        </li>
                      );
                    })}
                  </ul>
                </li>
              ))}
              {groups.length === 0 && !waiting && (
                <li role="presentation" className="px-3 py-3 text-sm text-slate-600">
                  No results for “{term}”. Try a code, name or page.
                </li>
              )}
              {waiting && groups.length === 0 && (
                <li role="presentation" className="flex items-center gap-2 px-3 py-3 text-sm text-slate-600">
                  <Loader2 size={16} aria-hidden className="animate-spin" /> Searching…
                </li>
              )}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
