const DAY_MS = 86_400_000;
const parse = (date: string) => new Date(`${date}T00:00:00Z`);
const format = (date: Date) => date.toISOString().slice(0, 10);

export const WEEKDAY_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** Monday to Sunday of the week that holds the given date. */
export function weekRange(date: string): { from: string; to: string } {
  const d = parse(date);
  const isoWeekday = d.getUTCDay() === 0 ? 7 : d.getUTCDay();
  const monday = new Date(d.getTime() - (isoWeekday - 1) * DAY_MS);
  return { from: format(monday), to: format(new Date(monday.getTime() + 6 * DAY_MS)) };
}

/** First to last day of a "YYYY-MM" month. */
export function monthRange(month: string): { from: string; to: string } {
  const [year, mon] = month.split('-').map(Number) as [number, number];
  const last = new Date(Date.UTC(year, mon, 0)).getUTCDate();
  return { from: `${month}-01`, to: `${month}-${String(last).padStart(2, '0')}` };
}

/** Name shown for one half of a day. */
export const nameOf = (shift: { consultantName: string | null } | undefined) => shift?.consultantName ?? 'Nobody';

/** Short label for a day, e.g. "Mon 21". */
export const dayLabel = (date: string, isoWeekday: number) => `${WEEKDAY_SHORT[isoWeekday - 1]} ${Number(date.slice(8, 10))}`;

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Full label for a day, e.g. "Mon 21 Dec 2026". */
export const dayTitle = (date: string, isoWeekday: number) =>
  `${WEEKDAY_SHORT[isoWeekday - 1]} ${Number(date.slice(8, 10))} ${MONTH_SHORT[Number(date.slice(5, 7)) - 1]} ${date.slice(0, 4)}`;

/** Short range label, e.g. "21 Dec – 27 Dec 2026". */
export const rangeLabel = (from: string, to: string) => {
  const part = (d: string) => `${Number(d.slice(8, 10))} ${MONTH_SHORT[Number(d.slice(5, 7)) - 1]}`;
  return `${part(from)} – ${part(to)} ${to.slice(0, 4)}`;
};

/** A month as "December 2026". */
export const monthLabel = (month: string) => {
  const names = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  return `${names[Number(month.slice(5, 7)) - 1]} ${month.slice(0, 4)}`;
};

/** The date a number of days after (or before, if negative) the given date. */
export const shiftDate = (date: string, days: number): string => format(new Date(parse(date).getTime() + days * DAY_MS));
