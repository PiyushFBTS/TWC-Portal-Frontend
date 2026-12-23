import type { EntryInput, EntryStatus, EntryView, MyDay } from './shared';

/** A change made on screen but not saved yet. */
export type Draft = Omit<EntryInput, 'storeId' | 'activityId' | 'changeRemarks'> & { changeRemarks?: string | null };
export type Drafts = Record<string, Draft>;
export type Cell = MyDay['cells'][number];

export const keyOf = (c: { storeId: number; activityId: number }) => `${c.storeId}|${c.activityId}`;

export const statusOf = (cell: Cell, drafts: Drafts): EntryStatus | null => drafts[keyOf(cell)]?.status ?? cell.entry?.status ?? null;

export function countStatuses(cells: Cell[], drafts: Drafts) {
  const counts = { done: 0, pending: 0, notReported: 0 };
  for (const cell of cells) {
    const status = statusOf(cell, drafts);
    if (status === 'DONE') counts.done++;
    else if (status === 'PENDING') counts.pending++;
    else if (status === null) counts.notReported++;
  }
  return counts;
}

/** Marks everything not reported yet as Done. Never touches what someone already entered. */
export function markDone(cells: Cell[], drafts: Drafts, reporter: (storeId: number) => number | null): Drafts {
  const next = { ...drafts };
  for (const cell of cells) {
    const doneByConsultantId = reporter(cell.storeId);
    if (!cell.canEdit || statusOf(cell, drafts) !== null || doneByConsultantId === null) continue;
    next[keyOf(cell)] = { status: 'DONE', doneByConsultantId, pendingReasonId: null, remarks: null, version: null };
  }
  return next;
}

/** True when a draft would change an entry already saved, which needs remarks. Same rule as the server. */
export function changesSaved(draft: Draft, saved: EntryView | null): boolean {
  if (!saved) return false;
  return (
    draft.status !== saved.status ||
    (draft.doneByConsultantId ?? null) !== (saved.doneBy?.id ?? null) ||
    (draft.pendingReasonId ?? null) !== (saved.reason?.id ?? null) ||
    (draft.remarks ?? null) !== (saved.remarks ?? null)
  );
}

export function toEntries(drafts: Drafts): EntryInput[] {
  return Object.entries(drafts).map(([key, draft]) => {
    const [storeId, activityId] = key.split('|').map(Number) as [number, number];
    return { ...draft, storeId, activityId, changeRemarks: draft.changeRemarks ?? null };
  });
}
