import type { MatrixCell } from './shared';

export interface Chip {
  text: string;
  tone: 'done' | 'resolved' | 'pending' | 'na' | 'missing';
  title: string;
}

const days = (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`;

/** "Aziz Khan" -> "AK" */
export function initials(name: string | null | undefined): string {
  if (!name) return '?';
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

/** What one matrix cell shows. Null when the day was not expected. */
export function chipOf(cell: MatrixCell | undefined): Chip | null {
  if (!cell) return null;
  const why = [cell.r, cell.rm].filter(Boolean).join('. ');
  switch (cell.s) {
    case 'D':
      return { text: initials(cell.by), tone: 'done', title: `Done by ${cell.by ?? 'unknown'}` };
    case 'R':
      return {
        text: `R+${cell.age ?? 0}`,
        tone: 'resolved',
        title: `Was pending: ${why}. Resolved after ${days(cell.age ?? 0)}. Done by ${cell.by ?? 'unknown'}`,
      };
    case 'P':
      return { text: 'P', tone: 'pending', title: `Pending for ${days(cell.age ?? 0)}: ${why}` };
    case 'N':
      return { text: 'NA', tone: 'na', title: 'Not applicable' };
    case 'X':
      return { text: '', tone: 'missing', title: 'Not reported' };
    default:
      return null;
  }
}

/** "2026-12" -> "December 2026" */
export function monthLabel(month: string): string {
  return new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${month}-01T00:00:00Z`));
}

export const percentText = (value: number | null | undefined) => (value === null || value === undefined ? '–' : `${value}%`);

/** Query string from the filters that have a value. Empty filters are left out. */
export function queryOf(params: Record<string, string>): string {
  const kept = Object.entries(params).filter(([, value]) => value !== '');
  return kept.length ? `?${new URLSearchParams(kept)}` : '';
}
