import { describe, expect, it } from 'vitest';
import { chipOf, initials, monthLabel, percentText, queryOf } from './reports';

describe('report helpers', () => {
  it('makes initials from names', () => {
    expect(initials('Aziz Khan')).toBe('AK');
    expect(initials('  Raja  ')).toBe('R');
    expect(initials(null)).toBe('?');
  });

  it('describes each matrix cell', () => {
    expect(chipOf(undefined)).toBeNull();
    expect(chipOf({ s: 'D', by: 'Aziz Khan' })).toMatchObject({ text: 'AK', tone: 'done' });
    expect(chipOf({ s: 'R', by: 'Aziz', r: 'Server down', rm: 'Fixed', age: 6 })).toMatchObject({ text: 'R+6', tone: 'resolved' });
    expect(chipOf({ s: 'P', by: 'Aziz', r: 'Server down', age: 1 })).toMatchObject({ text: 'P', tone: 'pending' });
    expect(chipOf({ s: 'N' })).toMatchObject({ text: 'NA', tone: 'na' });
    expect(chipOf({ s: 'X' })).toMatchObject({ text: '', tone: 'missing', title: 'Not reported' });
  });

  it('formats months, percentages and queries', () => {
    expect(monthLabel('2026-12')).toBe('December 2026');
    expect(percentText(null)).toBe('–');
    expect(percentText(75)).toBe('75%');
    expect(queryOf({ month: '2026-12', storeId: '', consultantId: '7' })).toBe('?month=2026-12&consultantId=7');
    expect(queryOf({ storeId: '' })).toBe('');
  });
});
