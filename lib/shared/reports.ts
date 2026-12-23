import { z } from 'zod';
import { businessDateSchema } from './dates';
import { id, optional } from './masters';
import { pageQuerySchema } from './paging';

const filters = {
  storeId: optional(id('Choose a store')),
  consultantId: optional(id('Choose a consultant')),
};
const dates = {
  /** Empty = no limit on that side. */
  from: optional(businessDateSchema),
  to: optional(businessDateSchema),
};
const inOrder = (value: { from: string | null; to: string | null }, ctx: z.RefinementCtx) => {
  if (value.from && value.to && value.to < value.from) {
    ctx.addIssue({ code: 'custom', path: ['to'], message: 'Must be on or after the from date' });
  }
};

export const matrixQuerySchema = z.object({
  month: z.string({ error: 'Choose a month' }).regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Enter a month as YYYY-MM'),
  regionId: optional(id('Choose a region')),
  storeId: filters.storeId,
  consultantId: filters.consultantId,
  activityId: optional(id('Choose an activity')),
});
export type MatrixQuery = z.output<typeof matrixQuerySchema>;

export const matrixExportSchema = matrixQuerySchema.extend({
  layout: z.enum(['classic', 'flat'], 'Choose classic or flat').default('classic'),
});
export type MatrixExportQuery = z.output<typeof matrixExportSchema>;

export const pendingRegisterQuerySchema = z
  .object({
    status: z.enum(['open', 'resolved'], 'Choose open or resolved').default('open'),
    ...dates,
    ...filters,
    ...pageQuerySchema.shape,
  })
  .superRefine(inOrder);
export type PendingRegisterQuery = z.output<typeof pendingRegisterQuerySchema>;

export const pendingRegisterExportSchema = z
  .object({ status: z.enum(['open', 'resolved'], 'Choose open or resolved').default('open'), ...dates, ...filters })
  .superRefine(inOrder);
export type PendingRegisterExportQuery = z.output<typeof pendingRegisterExportSchema>;

export const notReportedQuerySchema = z.object({ ...dates, ...filters, ...pageQuerySchema.shape }).superRefine(inOrder);
export type NotReportedQuery = z.output<typeof notReportedQuerySchema>;

export const notReportedExportSchema = z.object({ ...dates, ...filters }).superRefine(inOrder);
export type NotReportedExportQuery = z.output<typeof notReportedExportSchema>;

/**
 * One cell of the monthly matrix. Short keys keep the payload small.
 * D done, P pending, R resolved, N not applicable, X expected but not reported.
 */
export interface MatrixCell {
  s: 'D' | 'P' | 'R' | 'N' | 'X';
  by?: string | null;
  r?: string | null;
  rm?: string | null;
  /** Days pending so far, or days it took to resolve. */
  age?: number | null;
}

export interface MatrixStore {
  id: number;
  code: string;
  name: string;
  summary: { expected: number; done: number; pending: number; resolved: number; notReported: number; donePct: number | null };
  /** Keyed "day|activityId", day = day of month. Missing = not expected on that day. */
  cells: Record<string, MatrixCell>;
}

export interface MatrixView {
  month: string;
  days: number;
  today: string;
  activities: { id: number; code: string; name: string }[];
  stores: MatrixStore[];
  /** Day of month, then activity id: share done, or null when nothing was expected. */
  daySummary: Record<string, Record<string, number | null>>;
  /** Consultants on the stores that match the region and store filters. */
  consultants: { id: number; name: string }[];
}

export interface PendingRow {
  id: string;
  businessDate: string;
  storeCode: string;
  storeName: string;
  activityName: string;
  /** PENDING while open; DONE once resolved. */
  status: 'PENDING' | 'DONE';
  doneBy: string | null;
  reason: string | null;
  remarks: string | null;
  agingDays: number | null;
  resolvedOn: string | null;
  resolvedBy: string | null;
  resolutionRemarks: string | null;
}

export interface NotReportedRow {
  id: string;
  businessDate: string;
  storeCode: string;
  storeName: string;
  activityName: string;
  /** Consultants assigned to the store that day. Empty when none is assigned. */
  consultants: string;
}

/** Postings report: who posted Sales Post and Physical documents, and how much. */
const postingFilters = {
  ...dates,
  storeId: filters.storeId,
  activity: z.enum(['all', 'SALES_POST', 'PHYSICAL'], 'Choose an activity').default('all'),
};

export const postingsSummaryQuerySchema = z.object(postingFilters).superRefine(inOrder);
export type PostingsSummaryQuery = z.output<typeof postingsSummaryQuerySchema>;

export const postingsDetailQuerySchema = z
  .object({
    ...postingFilters,
    /** Omitted = every user. Empty = postings with no user sent. Otherwise that user's name. */
    user: z.string().trim().max(100, 'Use at most 100 characters').optional(),
    ...pageQuerySchema.shape,
  })
  .superRefine(inOrder);
export type PostingsDetailQuery = z.output<typeof postingsDetailQuerySchema>;

export const postingsExportSchema = z.object(postingFilters).superRefine(inOrder);
export type PostingsExportQuery = z.output<typeof postingsExportSchema>;

/** One user's postings. `user` is null for postings where no user was sent. Amounts are text to keep the cents exact. */
export interface PostingUserRow {
  user: string | null;
  stores: number;
  salesDocs: number;
  salesStores: number;
  salesAmount: string;
  physicalDocs: number;
  physicalStores: number;
  lastPostedAt: string;
}

export interface PostingTotals {
  stores: number;
  salesDocs: number;
  salesStores: number;
  salesAmount: string;
  physicalDocs: number;
  physicalStores: number;
}

export interface PostingsSummaryView {
  rows: PostingUserRow[];
  totals: PostingTotals;
}

export interface PostingDetailRow {
  id: string;
  businessDate: string;
  storeCode: string;
  storeName: string;
  activityName: string;
  docNo: string;
  amount: string | null;
  user: string | null;
  postedAt: string;
}
