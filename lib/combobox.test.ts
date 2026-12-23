import { describe, expect, it } from 'vitest';
import { filterOptions } from './combobox';

const options = [
  { value: '1', label: 'TWC-Koramangala' },
  { value: '2', label: 'TWC-HSR-1' },
  { value: '3', label: 'Lavelle Road' },
];

describe('filterOptions', () => {
  it('returns every option for a blank query', () => {
    expect(filterOptions(options, '   ')).toEqual(options);
  });

  it('matches part of a label, ignoring case', () => {
    expect(filterOptions(options, 'hsr').map((o) => o.value)).toEqual(['2']);
  });

  it('needs every typed word to be found', () => {
    expect(filterOptions(options, 'twc hsr').map((o) => o.value)).toEqual(['2']);
    expect(filterOptions(options, 'lavelle hsr')).toEqual([]);
  });
});
