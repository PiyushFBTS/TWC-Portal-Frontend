import { expect, it } from 'vitest';
import type { EntryView } from './shared';
import { type Cell, changesSaved, countStatuses, type Drafts, keyOf, markDone, toEntries } from './my-day';

it('asks for remarks only when a saved entry would change', () => {
  const saved = { status: 'DONE', doneBy: { id: 7, name: 'Aziz' }, reason: null, remarks: null, version: 1 } as EntryView;
  const draft = { status: 'DONE', doneByConsultantId: 7, pendingReasonId: null, remarks: null, version: 1 } as const;
  expect(changesSaved({ ...draft }, saved)).toBe(false);
  expect(changesSaved({ ...draft, doneByConsultantId: 8 }, saved)).toBe(true);
  expect(changesSaved({ ...draft, status: 'PENDING', pendingReasonId: 3, remarks: 'No replication' }, saved)).toBe(true);
  expect(changesSaved({ ...draft, status: 'PENDING', pendingReasonId: 3, remarks: 'No replication' }, null)).toBe(false);
});

const cell = (storeId: number, activityId: number, status?: 'DONE' | 'PENDING' | 'NA', canEdit = true) =>
  ({ storeId, activityId, canEdit, entry: status ? { status, version: 1 } : null }) as Cell;
const pending: Drafts = { '1|2': { status: 'PENDING', doneByConsultantId: 7, pendingReasonId: 3, remarks: 'No replication', version: null } };

it('counts saved entries together with unsaved changes', () => {
  const cells = [cell(1, 1, 'DONE'), cell(1, 2), cell(2, 1, 'NA'), cell(2, 2)];
  expect(countStatuses(cells, pending)).toEqual({ done: 1, pending: 1, notReported: 1 });
});

it('marks only what is still open, and leaves stores without a consultant alone', () => {
  const cells = [cell(1, 1), cell(1, 2), cell(2, 1, 'PENDING'), cell(2, 2, undefined, false), cell(3, 1)];
  const next = markDone(cells, pending, (storeId) => (storeId === 3 ? null : 7));
  expect(Object.keys(next)).toEqual(['1|2', keyOf(cells[0]!)]);
  expect(next['1|2']).toBe(pending['1|2']);
  expect(toEntries(next)[1]).toEqual({ storeId: 1, activityId: 1, status: 'DONE', doneByConsultantId: 7, pendingReasonId: null, remarks: null, version: null, changeRemarks: null });
});
