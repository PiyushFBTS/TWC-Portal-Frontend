import { z } from 'zod';
import { id, optional } from './masters';

export const dashboardQuerySchema = z.object({
  month: z.string({ error: 'Choose a month' }).regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Enter a month as YYYY-MM'),
  regionId: optional(id('Choose a region')),
});
export type DashboardQuery = z.output<typeof dashboardQuerySchema>;

export interface DashboardView {
  month: string;
  today: string;
  kpis: {
    /** Done ÷ expected for the month, up to today. Not applicable is left out. */
    donePct: number | null;
    /** Same measure for today alone; null when today is not in the month. */
    doneTodayPct: number | null;
    /** Done on the first report ÷ expected. */
    firstTimeRightPct: number | null;
    expected: number;
    done: number;
    notReported: number;
    /** Open pendings across the stores in scope, from any month. */
    openPending: number;
    avgPendingDays: number | null;
  };
  /** Each day of the month, this month and the same day last month. */
  trend: { day: number; current: number | null; previous: number | null }[];
  /** Pending reasons this month, most common first. */
  reasons: { reason: string; count: number; cumulativePct: number }[];
  /** Open pendings by how long they have been open. */
  aging: { label: string; count: number }[];
  heatmap: { days: number; stores: { id: number; code: string; name: string; cells: (number | null)[] }[] };
  consultants: {
    id: number;
    name: string;
    stores: number;
    expected: number;
    done: number;
    pending: number;
    notReported: number;
    avgResolutionDays: number | null;
  }[];
}

export const AGING_BUCKETS = ['0–1 days', '2–3 days', '4–7 days', '8+ days'] as const;

export function agingBucket(days: number): (typeof AGING_BUCKETS)[number] {
  if (days <= 1) return '0–1 days';
  if (days <= 3) return '2–3 days';
  if (days <= 7) return '4–7 days';
  return '8+ days';
}

export const digestPreviewQuerySchema = z.object({
  consultantId: id('Choose a consultant'),
});
export type DigestPreviewQuery = z.output<typeof digestPreviewQuerySchema>;
