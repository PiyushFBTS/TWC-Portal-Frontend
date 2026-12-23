import { describe, expect, it } from 'vitest';
import { pageResults } from './search';

describe('pageResults', () => {
  it('finds pages by name, case-insensitively', () => {
    const res = pageResults('ADMIN', 'MONTH');
    expect(res?.module).toBe('Pages');
    expect(res?.items.map((i) => i.href)).toEqual(['/reports/monthly']);
  });

  it('hides pages the role cannot open', () => {
    expect(pageResults('CONSULTANT', 'stores')).toBeNull();
    expect(pageResults('ADMIN', 'stores')?.items[0]?.href).toBe('/masters/stores');
  });

  it('needs at least two characters', () => {
    expect(pageResults('ADMIN', 'h')).toBeNull();
    expect(pageResults('ADMIN', '  ')).toBeNull();
  });

  it('returns null when nothing matches', () => {
    expect(pageResults('ADMIN', 'zzzz')).toBeNull();
  });
});
