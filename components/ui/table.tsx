import type { ReactNode } from 'react';
import { Button } from './button';

export interface TableColumn<V> {
  header: string;
  cell: (row: V) => ReactNode;
}

export function Table<V extends { id: number | string }>({ caption, columns, rows, empty }: { caption: string; columns: TableColumn<V>[]; rows: V[]; empty: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-slate-200 bg-surface">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="border-b border-slate-200 bg-slate-50">
          <tr>
            {columns.map((c) => (
              <th key={c.header} scope="col" className="whitespace-nowrap px-3 py-2.5 font-medium text-slate-700">
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((row) => (
            <tr key={row.id} className="align-top hover:bg-slate-50">
              {columns.map((c) => (
                <td key={c.header} className="px-3 py-2.5">
                  {c.cell(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length === 0 && <div className="p-6 text-center text-sm text-slate-600">{empty}</div>}
    </div>
  );
}

export function Pager({ page, pageSize, total, onChange }: { page: number; pageSize: number; total: number; onChange: (page: number) => void }) {
  if (total === 0) return null;
  const last = Math.ceil(total / pageSize);
  return (
    <div className="mt-3 flex items-center justify-between text-sm text-slate-700">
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
    </div>
  );
}

export function StatusBadge({ active }: { active: boolean }) {
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${active ? 'bg-emerald-100 text-emerald-900' : 'bg-slate-200 text-slate-700'}`}>
      {active ? 'Active' : 'Inactive'}
    </span>
  );
}
