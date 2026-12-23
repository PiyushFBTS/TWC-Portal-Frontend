import type { ReactNode } from 'react';
import { Button } from './button';

export interface TableColumn<V> {
  header: string;
  cell: (row: V) => ReactNode;
}

const SKELETON_ROWS = 5;

/** Standard data table. `loading` shows placeholder rows instead of a blank table. */
export function Table<V extends { id: number | string }>({
  caption,
  columns,
  rows,
  empty,
  loading = false,
}: {
  caption: string;
  columns: TableColumn<V>[];
  rows: V[];
  empty: ReactNode;
  loading?: boolean;
}) {
  return (
    <div className="overflow-x-auto rounded-card border border-slate-200 bg-surface shadow-card" aria-busy={loading}>
      <table className="w-full text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="border-b border-slate-200 bg-slate-50">
          <tr>
            {columns.map((c) => (
              <th key={c.header} scope="col" className="whitespace-nowrap px-3 py-2.5 text-xs font-semibold uppercase tracking-wide text-slate-600">
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {loading &&
            Array.from({ length: SKELETON_ROWS }).map((_, i) => (
              <tr key={`skeleton-${i}`} aria-hidden>
                {columns.map((c) => (
                  <td key={c.header} className="px-3 py-3">
                    <div className="h-4 w-full max-w-[10rem] animate-pulse rounded bg-slate-200" />
                  </td>
                ))}
              </tr>
            ))}
          {!loading &&
            rows.map((row) => (
              <tr key={row.id} className="align-top transition-colors hover:bg-slate-50">
                {columns.map((c) => (
                  <td key={c.header} className="px-3 py-2.5">
                    {c.cell(row)}
                  </td>
                ))}
              </tr>
            ))}
        </tbody>
      </table>
      {!loading && rows.length === 0 && <div className="p-6 text-center text-sm text-slate-600">{empty}</div>}
    </div>
  );
}

export function Pager({ page, pageSize, total, onChange }: { page: number; pageSize: number; total: number; onChange: (page: number) => void }) {
  if (total === 0) return null;
  const last = Math.ceil(total / pageSize);
  return (
    <nav aria-label="Pagination" className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm text-slate-700">
      <span>
        {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} of {total}
      </span>
      {last > 1 && (
        <div className="flex gap-2">
          <Button variant="outline" disabled={page <= 1} onClick={() => onChange(page - 1)}>
            Previous
          </Button>
          <Button variant="outline" disabled={page >= last} onClick={() => onChange(page + 1)}>
            Next
          </Button>
        </div>
      )}
    </nav>
  );
}

export function StatusBadge({ active }: { active: boolean }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${active ? 'bg-success-soft text-success' : 'bg-slate-200 text-slate-700'}`}
    >
      {active ? 'Active' : 'Inactive'}
    </span>
  );
}
