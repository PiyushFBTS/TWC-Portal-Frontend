'use client';

import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { ChangeList } from '@/components/change-list';
import { Alert } from '@/components/ui/alert';
import { Spinner } from '@/components/ui/loading';
import { Dialog } from '@/components/ui/dialog';
import { api } from '@/lib/api';
import { formatDate, formatDateTime } from '@/lib/format';
import type { EntryView, HistoryRow } from '@/lib/shared';

const STATUS = { DONE: 'Done', PENDING: 'Pending', NA: 'Not applicable' } as const;
const days = (n: number | null) => `${n} ${n === 1 ? 'day' : 'days'}`;

/** Everything known about one entry, and how it changed. `children` holds extra actions. */
export function DetailsDialog({ title, entry, onClose, children }: { title: string; entry: EntryView; onClose: () => void; children?: ReactNode }) {
  const history = useQuery({ queryKey: ['entry-history', entry.id, entry.version], queryFn: () => api<HistoryRow[]>(`/entries/${entry.id}/history`) });
  const facts: [string, string | null | undefined][] = [
    ['Date', formatDate(entry.businessDate)],
    ['Status', entry.status === 'PENDING' ? `Pending for ${days(entry.agingDays)}` : STATUS[entry.status]],
    ['Consultant', entry.doneBy?.name],
    ['Reason', entry.reason?.name],
    ['Remarks', entry.remarks],
    ['Entered', `${entry.reportedBy}, ${formatDateTime(entry.reportedAt)}`],
    ['Resolved', entry.resolvedOn && `${entry.resolvedBy?.name}, ${formatDate(entry.resolvedOn)} (after ${days(entry.agingDays)})`],
    ['Resolution', entry.resolutionRemarks],
  ];
  return (
    <Dialog title={title} onClose={onClose}>
      <div className="space-y-5 text-sm">
        <dl className="grid grid-cols-[7rem_1fr] gap-y-1.5">
          {facts.map(([label, value]) =>
            value ? (
              <div key={label} className="contents">
                <dt className="text-slate-600">{label}</dt>
                <dd className="break-words">{value}</dd>
              </div>
            ) : null,
          )}
        </dl>
        {children}
        <section>
          <h3 className="font-medium">History</h3>
          {history.error && <Alert>{history.error.message}</Alert>}
          {history.isLoading && <Spinner label="Loading history" className="mt-1" />}
          {history.data?.length === 0 && <p className="mt-1 text-slate-600">No changes recorded.</p>}
          <ol className="mt-2 space-y-3">
            {history.data?.map((row) => (
              <li key={row.id} className="border-l-2 border-slate-200 pl-3">
                <p className="font-medium">
                  {row.changedBy}, {formatDateTime(row.changedAt)}
                </p>
                {row.changeRemarks && <p className="text-slate-700">Why it changed: {row.changeRemarks}</p>}
                <ChangeList oldData={row.oldData} newData={row.newData} />
              </li>
            ))}
          </ol>
        </section>
      </div>
    </Dialog>
  );
}
