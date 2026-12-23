'use client';

import { useQuery } from '@tanstack/react-query';
import { Alert } from '@/components/ui/alert';
import { Spinner } from '@/components/ui/loading';
import { Dialog } from '@/components/ui/dialog';
import { api } from '@/lib/api';
import { formatDate, formatDateTime } from '@/lib/format';
import type { EntryStatus, TimelineRow } from '@/lib/shared';

const STATUS: Record<EntryStatus, string> = { DONE: 'Done', PENDING: 'Pending', NA: 'Not applicable' };

/** Every recent change at one store, newest first. */
export function TimelineDialog({ title, storeId, onClose }: { title: string; storeId: number; onClose: () => void }) {
  const rows = useQuery({
    queryKey: ['entry-timeline', storeId],
    queryFn: () => api<TimelineRow[]>(`/entries/timeline?storeId=${storeId}`),
  });
  return (
    <Dialog title={`Timeline – ${title}`} onClose={onClose}>
      <div className="space-y-3 text-sm">
        <p className="text-slate-600">The latest 200 changes at this store, newest first.</p>
        {rows.error && <Alert>{rows.error.message}</Alert>}
        {rows.isLoading && <Spinner label="Loading changes" />}
        {rows.data?.length === 0 && <p className="text-slate-600">No changes yet.</p>}
        <ol className="space-y-3">
          {rows.data?.map((row) => (
            <li key={row.id} className="border-l-2 border-slate-200 pl-3">
              <p className="font-medium">
                {row.activity} · {formatDate(row.businessDate)}
              </p>
              <p>
                {row.action}: {row.from ? `${STATUS[row.from]} → ` : ''}
                {STATUS[row.to]}
                {row.doneBy && `, ${row.doneBy}`}
                {row.reason && ` (${row.reason})`}
              </p>
              {row.remarks && <p className="text-slate-700">Remarks: {row.remarks}</p>}
              {row.changeRemarks && <p className="text-slate-700">Why it changed: {row.changeRemarks}</p>}
              <p className="text-xs text-slate-600">
                {row.changedBy}, {formatDateTime(row.changedAt)}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </Dialog>
  );
}
