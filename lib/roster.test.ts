import { describe, expect, it } from 'vitest';
import { dayLabel, monthRange, nameOf, shiftDate, weekRange } from './roster';

describe('roster dates', () => {
  it('finds the Monday to Sunday week of any day', () => {
    expect(weekRange('2026-12-23')).toEqual({ from: '2026-12-21', to: '2026-12-27' });
    expect(weekRange('2026-12-27')).toEqual({ from: '2026-12-21', to: '2026-12-27' });
    // Sunday belongs to the week that started the Monday before, not the next one.
    expect(weekRange('2026-12-20')).toEqual({ from: '2026-12-14', to: '2026-12-20' });
  });

  it('covers the whole month, leap years included', () => {
    expect(monthRange('2026-02')).toEqual({ from: '2026-02-01', to: '2026-02-28' });
    expect(monthRange('2028-02')).toEqual({ from: '2028-02-01', to: '2028-02-29' });
    expect(monthRange('2026-12')).toEqual({ from: '2026-12-01', to: '2026-12-31' });
  });

  it('labels days with weekday and number', () => {
    expect(dayLabel('2026-12-21', 1)).toBe('Mon 21');
  });

  it('shows Nobody for an empty half', () => {
    expect(nameOf(undefined)).toBe('Nobody');
    expect(nameOf({ consultantName: null })).toBe('Nobody');
    expect(nameOf({ consultantName: 'Aziz' })).toBe('Aziz');
  });
});

describe('shiftDate', () => {
  it('moves whole days across month and year ends', () => {
    expect(shiftDate('2026-12-28', 7)).toBe('2027-01-04');
    expect(shiftDate('2026-03-01', -1)).toBe('2026-02-28');
  });
});
