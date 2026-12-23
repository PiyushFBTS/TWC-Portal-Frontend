import { expect, it } from 'vitest';
import { changedFields, recordName } from './audit';

it('lists only what changed, in readable words', () => {
  const before = { id: 1, name: 'A', city: null, regionId: 1, regionName: 'North', isActive: true };
  expect(changedFields(before, { ...before, city: 'Pune', regionId: 2, regionName: 'West', isActive: false })).toEqual([
    { field: 'City', before: '(empty)', after: 'Pune' },
    { field: 'Region name', before: 'North', after: 'West' },
    { field: 'Active', before: 'Yes', after: 'No' },
  ]);
});

it('lists the filled-in fields of a new record', () => {
  expect(changedFields(null, { id: 1, goLiveDate: '2026-12-01', city: null, activityIds: [], activityNames: ['A', 'B'] })).toEqual([
    { field: 'Go live date', before: undefined, after: '01 Dec 2026' },
    { field: 'Activity names', before: undefined, after: 'A, B' },
  ]);
  expect(changedFields(null, null)).toEqual([]);
});

it('names the record', () => {
  expect(recordName({ code: 'XYZ001' })).toBe('XYZ001');
  expect(recordName({ storeCode: 'XYZ001', consultantCode: 'C001' })).toBe('XYZ001 / C001');
  expect(recordName({ store: 'XYZ001', activity: 'Physical', businessDate: '2026-12-01', status: 'DONE' })).toBe('XYZ001 / Physical / 01 Dec 2026');
  expect(recordName(null)).toBe('');
});
