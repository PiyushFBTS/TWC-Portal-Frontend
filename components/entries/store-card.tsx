import { Check, Clock, Pause, Radio } from 'lucide-react';
import { Fragment } from 'react';
import { SearchSelect } from '@/components/ui/search-select';
import { Button } from '@/components/ui/button';
import { RemarksEditor } from '@/components/entries/remarks-editor';
import { type Cell, type Drafts, keyOf, statusOf } from '@/lib/my-day';
import type { MyDay } from '@/lib/shared';
import { cn } from '@/lib/utils';

type Activity = MyDay['activities'][number];

interface HeadProps {
  activities: Activity[];
  /** Managers and admins choose who entered the work, so the column is shown. */
  pickReporter: boolean;
}

/** Two header rows: the store columns, then Status and Remarks under each activity. */
export function StoreTableHead({ activities, pickReporter }: HeadProps) {
  const head = 'bg-slate-50 px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-slate-600 whitespace-nowrap';
  return (
    <thead>
      <tr>
        <th rowSpan={2} className={cn(head, 'sticky left-0 z-30 w-24 min-w-24 max-w-24 border-b border-slate-200')}>Store ID</th>
        <th rowSpan={2} className={cn(head, 'sticky left-24 z-30 min-w-56 border-b border-slate-200')}>Store</th>
        {pickReporter && <th rowSpan={2} className={cn(head, 'min-w-44 border-b border-slate-200')}>Entered by</th>}
        {activities.map((a) => (
          <th key={a.id} colSpan={2} className={cn(head, 'border-b border-l border-slate-200 text-slate-800')}>
            {a.name}
          </th>
        ))}
        <th rowSpan={2} className={cn(head, 'border-b border-l border-slate-200')}>Timeline</th>
      </tr>
      <tr>
        {activities.map((a) => (
          <Fragment key={a.id}>
            <th className={cn(head, 'border-b border-l border-slate-200 font-medium normal-case tracking-normal')}>Status</th>
            <th className={cn(head, 'border-b border-slate-200 font-medium normal-case tracking-normal')}>Remarks</th>
          </Fragment>
        ))}
      </tr>
    </thead>
  );
}

interface Props {
  store: MyDay['stores'][number];
  activities: Activity[];
  cells: Cell[];
  drafts: Drafts;
  errors: Record<string, string>;
  readOnly: boolean;
  /** Who the work is entered for. Null when the user reports for themselves. */
  reporter: { value: number | null; onChange: (id: number) => void } | null;
  canMarkNa: boolean;
  onStatus: (cell: Cell, status: 'DONE' | 'PENDING' | 'NA') => void;
  onRemarks: (cell: Cell, remarks: string | null) => void;
  onMarkAll: () => void;
  onTimeline: () => void;
}

/** Badge text is not needed in the table: the status buttons show the choice, the line below gives the detail. */
const LABEL = { DONE: 'Done', PENDING: 'Pending', NA: 'Not applicable' } as const;

function detailOf({ entry }: Cell, unsaved: boolean, draftStatus?: keyof typeof LABEL): string {
  if (unsaved) return draftStatus ? `${LABEL[draftStatus]} · not saved yet` : 'Changed · not saved yet';
  if (!entry) return 'Not reported';
  if (entry.status === 'NA') return 'Not applicable';
  if (entry.status === 'DONE') return entry.resolvedOn ? `Resolved by ${entry.resolvedBy?.name}` : `Done by ${entry.doneBy?.name}`;
  const days = entry.agingDays ? ` · ${entry.agingDays} ${entry.agingDays === 1 ? 'day' : 'days'}` : '';
  return `Pending: ${entry.reason?.name ?? 'no reason'}${days}`;
}

const seg =
  'inline-flex h-9 items-center justify-center gap-1 border-l border-slate-300 px-2.5 text-xs font-medium first:border-l-0 focus-visible:relative focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:text-slate-400';
const segIdle = 'bg-surface text-slate-700 enabled:hover:bg-slate-100';
/** Chosen colours, written out in full for Tailwind. */
const CHOSEN = {
  DONE: 'bg-emerald-700 text-white',
  PENDING: 'bg-red-700 text-white',
  NA: 'bg-slate-700 text-white',
} as const;

/** One store as one table row. Each activity gets a Status and a Remarks cell. */
export function StoreRow({
  store, activities, cells, drafts, errors, readOnly, reporter, canMarkNa, onStatus, onRemarks, onMarkAll, onTimeline,
}: Props) {
  const nobody = reporter !== null && store.consultants.length === 0;
  const open = cells.filter((c) => c.canEdit && statusOf(c, drafts) === null);
  const doneCount = cells.filter((c) => statusOf(c, drafts) === 'DONE').length;
  const pendingCount = cells.filter((c) => statusOf(c, drafts) === 'PENDING').length;
  const td = 'border-b border-slate-200 px-3 py-2 align-middle';
  const sticky = 'sticky z-10 bg-surface group-hover:bg-slate-50';
  const span = activities.length * 2 + 1 + (reporter ? 1 : 0);
  const ownCells = activities.map((a) => ({ activity: a, cell: cells.find((c) => c.activityId === a.id) }));
  const rowErrors = cells.map((c) => errors[keyOf(c)]).filter(Boolean);

  return (
    <>
      <tr className="group">
        <td className={cn(td, sticky, 'left-0 w-24 min-w-24 max-w-24 font-mono text-xs text-slate-700')}>{store.code}</td>
        <td className={cn(td, sticky, 'left-24 min-w-56 border-r border-slate-200')}>
          <p className="font-medium text-slate-900">{store.name}</p>
          <p className="mt-0.5 text-xs text-slate-600">
            Done {doneCount} · Pending {pendingCount}
          </p>
          {!readOnly && open.length > 1 && !nobody && (
            <button type="button" onClick={onMarkAll} className="mt-1 inline-flex min-h-7 items-center gap-1 text-xs font-medium text-brand-ink underline-offset-2 hover:underline">
              <Check size={14} aria-hidden /> Mark all done
            </button>
          )}
        </td>

        {reporter && (
          <td className={cn(td, 'min-w-44')}>
            {readOnly ? null : nobody ? (
              <p className="text-xs text-amber-900">No consultant assigned on this date.</p>
            ) : (
              <SearchSelect
                ariaLabel={`Enter for ${store.name}`}
                value={String(reporter.value ?? '')}
                onChange={(next) => reporter.onChange(Number(next))}
                options={store.consultants.map((c) => ({ value: String(c.id), label: c.name }))}
                inputClassName="h-9 px-2 text-sm"
              />
            )}
          </td>
        )}

        {cells.length === 0 ? (
          <td colSpan={span - (reporter ? 1 : 0)} className={cn(td, 'text-slate-600')}>
            Nothing is due at this store on this date.
          </td>
        ) : (
          ownCells.map(({ activity, cell }) => {
            if (!cell) {
              return (
                <td key={activity.id} colSpan={2} className={cn(td, 'border-l text-center text-xs text-slate-400')}>
                  Not due
                </td>
              );
            }
            const key = keyOf(cell);
            const status = statusOf(cell, drafts);
            const isDraft = key in drafts;
            // Anyone on the store may close a pending item, even when the entry itself is locked.
            const canResolve = cell.entry?.status === 'PENDING';
            const canStart = cell.canEdit && !(nobody && !cell.entry);
            const remarks = isDraft ? drafts[key]?.remarks : cell.entry?.remarks;
            return (
              <Fragment key={activity.id}>
                <td className={cn(td, 'border-l', isDraft && 'bg-amber-50')}>
                  <div role="group" aria-label={`${activity.name} for ${store.name}`} className="inline-flex overflow-hidden rounded-md border border-slate-300 shadow-sm">
                    <button
                      type="button"
                      aria-pressed={status === 'DONE'}
                      disabled={!canStart && !canResolve}
                      onClick={() => onStatus(cell, 'DONE')}
                      className={cn(seg, status === 'DONE' ? CHOSEN.DONE : segIdle)}
                    >
                      <Check size={14} aria-hidden /> Done
                    </button>
                    <button
                      type="button"
                      aria-pressed={status === 'PENDING'}
                      disabled={!canStart}
                      onClick={() => onStatus(cell, 'PENDING')}
                      className={cn(seg, status === 'PENDING' ? CHOSEN.PENDING : segIdle)}
                    >
                      <Pause size={14} aria-hidden /> Pending
                    </button>
                    {canMarkNa && (
                      <button
                        type="button"
                        aria-pressed={status === 'NA'}
                        aria-label="Not applicable"
                        disabled={!cell.canEdit}
                        onClick={() => onStatus(cell, 'NA')}
                        className={cn(seg, status === 'NA' ? CHOSEN.NA : segIdle)}
                      >
                        N/A
                      </button>
                    )}
                  </div>
                  <p className="mt-1 max-w-64 truncate text-xs text-slate-600" title={detailOf(cell, isDraft, drafts[key]?.status)}>
                    {detailOf(cell, isDraft, drafts[key]?.status)}
                  </p>
                  {cell.entry?.fromFeed && cell.entry.status === 'DONE' && !isDraft && (
                    <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-sky-50 px-2 py-0.5 text-xs font-medium text-sky-800 ring-1 ring-inset ring-sky-600/20">
                      <Radio size={12} aria-hidden /> From posting feed
                    </span>
                  )}
                </td>
                <td className={cn(td, 'min-w-64 max-w-88', isDraft && 'bg-amber-50')}>
                  <RemarksEditor
                    activity={activity.name}
                    value={remarks ?? null}
                    disabled={!status || !cell.canEdit}
                    onSave={(next) => onRemarks(cell, next)}
                  />
                </td>
              </Fragment>
            );
          })
        )}

        <td className={cn(td, 'border-l')}>
          <Button variant="ghost" className="h-9 px-2 text-sm text-brand-ink" onClick={onTimeline}>
            <Clock size={16} aria-hidden /> Timeline
          </Button>
        </td>
      </tr>
      {rowErrors.length > 0 && (
        <tr>
          <td colSpan={span + 2} className="border-b border-slate-200 bg-red-50 px-3 py-2 text-sm text-red-800">
            {rowErrors.join(' · ')}
          </td>
        </tr>
      )}
    </>
  );
}
