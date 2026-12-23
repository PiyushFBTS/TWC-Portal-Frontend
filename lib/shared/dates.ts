import { z } from 'zod';

/** A calendar date with no time or timezone, e.g. "2026-12-01". */
export type BusinessDate = string;

const DAY_MS = 86_400_000;

export function isBusinessDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

export const businessDateSchema = z.string({ error: 'Enter a date' }).refine(isBusinessDate, 'Enter a valid date');

/** Today's calendar date in the given timezone, whatever timezone the server runs in. */
export function todayIn(timeZone: string, now: Date = new Date()): BusinessDate {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

/** Prisma represents a DATE column as a JS Date at UTC midnight. */
export function toDbDate(date: BusinessDate): Date {
  if (!isBusinessDate(date)) throw new RangeError(`Invalid business date: ${date}`);
  return new Date(`${date}T00:00:00.000Z`);
}

export function fromDbDate(date: Date): BusinessDate {
  return date.toISOString().slice(0, 10);
}

export function addDays(date: BusinessDate, days: number): BusinessDate {
  return fromDbDate(new Date(toDbDate(date).getTime() + days * DAY_MS));
}

export function daysBetween(from: BusinessDate, to: BusinessDate): number {
  return Math.round((toDbDate(to).getTime() - toDbDate(from).getTime()) / DAY_MS);
}

/** First and last day of a "YYYY-MM" month, and how many days it has. */
export function monthBounds(month: string) {
  const [year, mon] = month.split('-').map(Number) as [number, number];
  const days = new Date(Date.UTC(year, mon, 0)).getUTCDate();
  return { start: `${month}-01`, end: `${month}-${String(days).padStart(2, '0')}`, days };
}

/** "2026-01" shifted by n months, e.g. -1 gives "2025-12". */
export function shiftMonth(month: string, n: number): string {
  const [year, mon] = month.split('-').map(Number) as [number, number];
  const shifted = new Date(Date.UTC(year, mon - 1 + n, 1));
  return `${shifted.getUTCFullYear()}-${String(shifted.getUTCMonth() + 1).padStart(2, '0')}`;
}
