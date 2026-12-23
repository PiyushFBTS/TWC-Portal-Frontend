'use client';

import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

export const PAGE_SIZES = [20, 50, 100] as const;

interface Props {
  page: number;
  pageSize: number;
  total: number;
  onPage: (page: number) => void;
  onPageSize: (size: number) => void;
}

/** Page controls under the store table: size choice, first, previous, next, last. */
export function Pager({ page, pageSize, total, onPage, onPageSize }: Props) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const first = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const last = Math.min(page * pageSize, total);
  const nav = 'h-10 min-w-10 px-2';

  return (
    <nav
      aria-label="Store pages"
      className="mt-3 mb-28 flex flex-col gap-3 rounded-xl border border-slate-200 bg-surface px-4 py-3 text-sm shadow-sm sm:flex-row sm:items-center sm:justify-between"
    >
      <p aria-live="polite" className="text-slate-700">
        Showing <b>{first}</b>–<b>{last}</b> of <b>{total}</b> stores
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-2 text-slate-700">
          Per page
          <select
            value={pageSize}
            onChange={(e) => onPageSize(Number(e.target.value))}
            className="h-10 rounded-md border border-slate-300 bg-surface px-2 text-sm"
          >
            {PAGE_SIZES.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </label>
        <Button variant="outline" className={nav} aria-label="First page" disabled={page <= 1} onClick={() => onPage(1)}>
          <ChevronsLeft size={18} aria-hidden />
        </Button>
        <Button variant="outline" className={nav} aria-label="Previous page" disabled={page <= 1} onClick={() => onPage(page - 1)}>
          <ChevronLeft size={18} aria-hidden />
        </Button>
        <span className="px-2 text-slate-700">
          Page <b>{page}</b> of <b>{pageCount}</b>
        </span>
        <Button variant="outline" className={nav} aria-label="Next page" disabled={page >= pageCount} onClick={() => onPage(page + 1)}>
          <ChevronRight size={18} aria-hidden />
        </Button>
        <Button variant="outline" className={nav} aria-label="Last page" disabled={page >= pageCount} onClick={() => onPage(pageCount)}>
          <ChevronsRight size={18} aria-hidden />
        </Button>
      </div>
    </nav>
  );
}
