'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { DetailsDialog } from '@/components/entries/details-dialog';
import { useDrafts } from '@/components/entries/drafts';
import { PendingDialog } from '@/components/entries/pending-dialog';
import { RemarksDialog } from '@/components/entries/remarks-dialog';
import { ResolveDialog } from '@/components/entries/resolve-dialog';
import { Pager, PAGE_SIZES } from '@/components/entries/pager';
import { StoreRow, StoreTableHead } from '@/components/entries/store-card';
import { TimelineDialog } from '@/components/entries/timeline-dialog';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/inputs';
import { api, ApiError } from '@/lib/api';
import { formatDate } from '@/lib/format';
import { type Cell, changesSaved, countStatuses, type Draft, type Drafts, keyOf, markDone, toEntries } from '@/lib/my-day';
import type { MyDay } from '@/lib/shared';

type Open = { kind: 'pending' | 'resolve' | 'details'; cell: Cell } | null;
const NONE: Drafts = {};
/** Show the store search only when there are enough stores to need it. */
const SEARCH_FROM = 6;

const without = (drafts: Drafts, keys: string[]): Drafts => Object.fromEntries(Object.entries(drafts).filter(([key]) => !keys.includes(key)));

export function DayGrid({ day }: { day: MyDay }) {
  const queryClient = useQueryClient();
  const { byDate, update } = useDrafts();
  const drafts = byDate[day.date] ?? NONE;
  const [open, setOpen] = useState<Open>(null);
  /** A change to a saved entry, waiting for its remarks. Nothing changes until they are given. */
  const [asking, setAsking] = useState<{ cell: Cell; draft: Draft } | null>(null);
  const [timeline, setTimeline] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(PAGE_SIZES[0]);
  const tableRef = useRef<HTMLDivElement>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  /** Managers and admins choose who did the work, per store. */
  const [chosen, setChosen] = useState<Record<number, number>>({});

  const storeById = new Map(day.stores.map((s) => [s.id, s]));
  const activityName = new Map(day.activities.map((a) => [a.id, a.name]));
  const reporter = (storeId: number) => day.reportsAs?.id ?? chosen[storeId] ?? storeById.get(storeId)?.consultants[0]?.id ?? null;
  const titleOf = (cell: Cell) => `${activityName.get(cell.activityId)} – ${storeById.get(cell.storeId)?.name}`;

  const save = useMutation({
    mutationFn: (sent: Drafts) => api('/entries', { method: 'PUT', body: { businessDate: day.date, entries: toEntries(sent) } }),
    onSuccess: async (_, sent) => {
      setErrors({});
      await queryClient.invalidateQueries();
      update(day.date, (now) => without(now, Object.keys(sent)));
    },
    onError: async (error, sent) => {
      if (!(error instanceof ApiError)) return;
      const keys = Object.keys(sent);
      const found = error.details.flatMap(({ path, message }) => {
        const [index, field] = path.replace(/^entries\./, '').split('.');
        const key = keys[Number(index)];
        return key ? [{ key, field, message }] : [];
      });
      setErrors(Object.fromEntries(found.map(({ key, message }) => [key, message])));
      // Someone else got there first: drop our change so the latest status shows.
      const outdated = found.filter((f) => f.field === 'version').map((f) => f.key);
      if (outdated.length > 0) {
        await queryClient.invalidateQueries({ queryKey: ['my-day'] });
        update(day.date, (now) => without(now, outdated));
      }
    },
  });

  const change = (cell: Cell, draft: Draft | null) => {
    const key = keyOf(cell);
    save.reset();
    setErrors(({ [key]: _, ...rest }) => rest);
    update(day.date, (now) => (draft ? { ...now, [key]: draft } : without(now, [key])));
  };
  const base = (cell: Cell) => ({
    doneByConsultantId: drafts[keyOf(cell)]?.doneByConsultantId ?? cell.entry?.doneBy?.id ?? reporter(cell.storeId),
    pendingReasonId: null,
    remarks: null,
    version: cell.entry?.version ?? null,
  });
  /** Changing a saved entry asks for remarks first, so the history says why. */
  const request = (cell: Cell, draft: Draft) => {
    if (changesSaved(draft, cell.entry)) setAsking({ cell, draft });
    else change(cell, draft);
  };
  const onStatus = (cell: Cell, status: 'DONE' | 'PENDING' | 'NA') => {
    const saved = cell.entry?.status;
    if (status === 'PENDING') setOpen({ kind: 'pending', cell });
    else if (status === 'DONE' && saved === 'PENDING') setOpen({ kind: 'resolve', cell });
    // Pressing the current choice again undoes an unsaved change.
    else if (drafts[keyOf(cell)]?.status === status || saved === status) change(cell, null);
    else request(cell, { ...base(cell), status, ...(status === 'NA' && { doneByConsultantId: null }) });
  };
  /** Remarks are added or changed on their own, so a saved entry asks why it changed. */
  const onRemarks = (cell: Cell, remarks: string | null) => {
    const draft = drafts[keyOf(cell)];
    if (draft) return change(cell, { ...draft, remarks });
    const saved = cell.entry;
    if (!saved) return;
    request(cell, {
      status: saved.status,
      doneByConsultantId: saved.status === 'NA' ? null : (saved.doneBy?.id ?? reporter(cell.storeId)),
      pendingReasonId: saved.reason?.id ?? null,
      remarks,
      version: saved.version,
    });
  };
  const markAll = (cells: Cell[]) => {
    save.reset();
    update(day.date, (now) => markDone(cells, now, reporter));
  };

  if (day.stores.length === 0) {
    return (
      <p className="rounded-lg border border-slate-200 bg-surface p-6 text-center text-sm text-slate-600">
        Nothing is due on {formatDate(day.date)}
        {day.reportsAs ? ', or no store is assigned to you on this date.' : ' in the stores you can see.'}
      </p>
    );
  }

  const text = search.trim().toLowerCase();
  const stores = day.stores.filter((s) => `${s.code} ${s.name}`.toLowerCase().includes(text));
  const pageCount = Math.max(1, Math.ceil(stores.length / pageSize));
  const current = Math.min(page, pageCount);
  const visible = stores.slice((current - 1) * pageSize, current * pageSize);
  const goTo = (next: number) => {
    setPage(next);
    tableRef.current?.scrollIntoView({ block: 'start' });
  };
  const shown = new Set(stores.map((s) => s.id));
  const cells = day.cells.filter((c) => shown.has(c.storeId));
  const counts = countStatuses(day.cells, drafts);
  const unsaved = Object.keys(drafts).length;

  return (
    <>
      {day.readOnly && <p className="mb-4 rounded-md border border-slate-300 bg-slate-100 px-3 py-2 text-sm">{day.readOnly}</p>}
      <div className="mb-4 flex flex-wrap items-center gap-2" inert={save.isPending}>
        {day.stores.length >= SEARCH_FROM && (
          <input
            type="search"
            aria-label="Search stores"
            placeholder="Search stores"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="h-11 w-full rounded-md border border-slate-300 bg-surface px-3 sm:w-64"
          />
        )}
        {!day.readOnly && stores.length > 1 && (
          <>
            <span className="text-sm text-slate-700">{text ? 'Mark all matching stores done:' : 'Mark all stores done:'}</span>
            {day.activities.map((a) => (
              <Button key={a.id} variant="outline" onClick={() => markAll(cells.filter((c) => c.activityId === a.id))}>
                {a.name}
              </Button>
            ))}
          </>
        )}
      </div>

      {/* Locked while saving, so nothing can change underneath the save. */}
      <div
        ref={tableRef}
        className="w-full overflow-x-auto rounded-xl border border-slate-200 bg-surface text-sm shadow-sm [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        inert={save.isPending}
      >
        <table className="min-w-full border-separate border-spacing-0">
          <StoreTableHead activities={day.activities} pickReporter={!day.reportsAs} />
          <tbody>
            {visible.map((store) => {
              const own = day.activities.flatMap((a) => cells.filter((c) => c.storeId === store.id && c.activityId === a.id));
              return (
                <StoreRow
                  key={store.id}
                  store={store}
                  activities={day.activities}
                  cells={own}
                  drafts={drafts}
                  errors={errors}
                  readOnly={!!day.readOnly}
                  reporter={day.reportsAs ? null : { value: reporter(store.id), onChange: (id) => setChosen({ ...chosen, [store.id]: id }) }}
                  canMarkNa={day.canMarkNa}
                  onStatus={onStatus}
                  onRemarks={onRemarks}
                  onMarkAll={() => markAll(own)}
                  onTimeline={() => setTimeline(store.id)}
                />
              );
            })}
          </tbody>
        </table>
        {stores.length === 0 && <p className="p-4 text-sm text-slate-600">No store matches your search.</p>}
      </div>
      {stores.length > 0 && (
        <Pager
          page={current}
          pageSize={pageSize}
          total={stores.length}
          onPage={goTo}
          onPageSize={(size) => {
            setPageSize(size);
            goTo(1);
          }}
        />
      )}

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-surface px-4 py-3 shadow-[0_-2px_8px_rgb(0_0_0/0.06)] lg:left-64 lg:px-8">
        {save.error && (
          <div className="mb-2">
            <Alert>{save.error.message}</Alert>
          </div>
        )}
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm" data-testid="summary">
            <b>{counts.done}</b> Done · <b>{counts.pending}</b> Pending · <b>{counts.notReported}</b> Not reported
          </p>
          <div className="flex shrink-0 gap-2">
            {unsaved > 0 && !save.isPending && (
              <Button
                variant="ghost"
                className="px-3"
                onClick={() => {
                  save.reset();
                  setErrors({});
                  update(day.date, () => ({}));
                }}
              >
                Undo
              </Button>
            )}
            <Button disabled={unsaved === 0 || save.isPending} onClick={() => save.mutate(drafts)}>
              {save.isPending ? 'Saving…' : unsaved > 0 ? `Save ${unsaved}` : save.isSuccess ? 'Saved' : 'Save'}
            </Button>
          </div>
        </div>
      </div>

      {open?.kind === 'pending' && (
        <PendingDialog
          title={titleOf(open.cell)}
          activityId={open.cell.activityId}
          initial={{
            reasonId: drafts[keyOf(open.cell)]?.pendingReasonId ?? open.cell.entry?.reason?.id ?? null,
            remarks: drafts[keyOf(open.cell)]?.remarks ?? open.cell.entry?.remarks ?? null,
          }}
          onClose={() => setOpen(null)}
          onConfirm={(details) => {
            request(open.cell, { ...base(open.cell), status: 'PENDING', ...details });
            setOpen(null);
          }}
        />
      )}
      {asking && (
        <RemarksDialog
          title={titleOf(asking.cell)}
          onClose={() => setAsking(null)}
          onConfirm={(remarks) => {
            change(asking.cell, { ...asking.draft, changeRemarks: remarks });
            setAsking(null);
          }}
        />
      )}
      {timeline !== null && (
        <TimelineDialog title={storeById.get(timeline)?.name ?? ''} storeId={timeline} onClose={() => setTimeline(null)} />
      )}
      {open?.kind === 'resolve' && open.cell.entry && (
        <ResolveDialog
          title={titleOf(open.cell)}
          entry={open.cell.entry}
          today={day.today}
          reportsAs={day.reportsAs}
          consultants={storeById.get(open.cell.storeId)?.consultants ?? []}
          onResolved={() => change(open.cell, null)}
          onClose={() => setOpen(null)}
        />
      )}
      {open?.kind === 'details' && open.cell.entry && (
        <DetailsDialog title={titleOf(open.cell)} entry={open.cell.entry} onClose={() => setOpen(null)}>
          {!day.reportsAs && open.cell.canEdit && open.cell.entry.doneBy && (
            <ChangeConsultant
              current={open.cell.entry.doneBy}
              consultants={storeById.get(open.cell.storeId)?.consultants ?? []}
              onChange={(doneByConsultantId) => {
                const { status, reason, remarks, version } = open.cell.entry!;
                request(open.cell, { status, pendingReasonId: reason?.id ?? null, remarks, version, doneByConsultantId });
                setOpen(null);
              }}
            />
          )}
        </DetailsDialog>
      )}
    </>
  );
}

type Person = { id: number; name: string };

function ChangeConsultant({ current, consultants, onChange }: { current: Person; consultants: Person[]; onChange: (id: number) => void }) {
  return (
    <Select
      label="Change consultant"
      choices={consultants.some((c) => c.id === current.id) ? consultants : [current, ...consultants]}
      value={current.id}
      onChange={(e) => onChange(Number(e.target.value))}
      hint="Press Save on the page afterwards."
    />
  );
}
