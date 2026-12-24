import { z } from 'zod';
import { businessDateSchema } from './dates';
import { pageQuerySchema } from './paging';

/**
 * Accepts DD/MM/YY (the store system's format), DD/MM/YYYY or YYYY-MM-DD.
 * Returns YYYY-MM-DD, or null when the text is not a real date.
 */
export function toIsoDate(value: string): string | null {
  let year: number;
  let month: number;
  let day: number;
  const dmy = /^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/.exec(value);
  if (dmy) {
    day = Number(dmy[1]);
    month = Number(dmy[2]);
    year = dmy[3]!.length === 2 ? 2000 + Number(dmy[3]) : Number(dmy[3]);
  } else {
    const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (!iso) return null;
    year = Number(iso[1]);
    month = Number(iso[2]);
    day = Number(iso[3]);
  }
  const check = new Date(Date.UTC(year, month - 1, day));
  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) return null;
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/** The account postings are recorded under. It can never sign in. */
export const POSTING_FEED_EMAIL = 'posting-feed@system.local';

/** Bodies are accepted one at a time or as a list. The most one call can carry. */
export const POSTING_BATCH_MAX = 500;

const date = z
  .string()
  .trim()
  .transform((value, ctx) => {
    const iso = toIsoDate(value);
    if (!iso) {
      ctx.addIssue({ code: 'custom', message: 'Use the date as DD/MM/YY, for example 21/12/26' });
      return z.NEVER;
    }
    return iso;
  });
const docNo = z.string().trim().min(1, 'Enter the document number').max(50, 'Use at most 50 characters');
const storeNo = z.string().trim().min(1, 'Enter the store number').max(20, 'Use at most 20 characters');
/** Who posted the document, as the store system names them. Optional. */
const user = z.string().trim().max(100, 'Use at most 100 characters').optional();

/** Amounts may come as 10000 or "10,000". */
const amount = z.preprocess(
  (value) => (typeof value === 'string' ? Number(value.replace(/[,\s]/g, '')) : value),
  z
    .number('Enter the amount as a number')
    .min(0, 'The amount cannot be negative')
    .max(999_999_999_999.99, 'The amount is too large')
    .refine((n) => Math.abs(n * 100 - Math.round(n * 100)) < 1e-6, 'Use at most 2 decimal places'),
);

export const salesPostingSchema = z.strictObject({ date, docNo, StoreNo: storeNo, Amount: amount, user });
export const physicalPostingSchema = z.strictObject({ date, docNo, StoreNo: storeNo, user });

export interface PostingResult {
  index: number;
  date: string;
  docNo: string;
  StoreNo: string;
  /** "saved" for a new document, "updated" when the same date and document number came again. */
  action: 'saved' | 'updated';
  /** True when the activity is now Done for the store on that date. */
  marked: boolean;
  /** Why the activity was left alone, when it was not marked Done. */
  note: string | null;
}

export interface PostingResponse {
  results: PostingResult[];
}

export const POSTING_OUTCOMES = ['saved', 'updated', 'rejected'] as const;
export type PostingOutcome = (typeof POSTING_OUTCOMES)[number];

/** Filters for the posting log. Dates are the days the request was received. */
export const postingLogQuerySchema = pageQuerySchema.extend({
  from: businessDateSchema.optional(),
  to: businessDateSchema.optional(),
  outcome: z.enum(POSTING_OUTCOMES).optional(),
  /** Only sales or only physical documents. */
  kind: z.enum(['SALES_POST', 'PHYSICAL']).optional(),
  /** Matches part of a document number or a store number. */
  search: z.string().trim().max(50).optional(),
});
export type PostingLogQuery = z.output<typeof postingLogQuerySchema>;

/** One document from a posting request, as shown in the posting log. */
export interface PostingLogView {
  id: string;
  receivedAt: string;
  kind: 'SALES_POST' | 'PHYSICAL';
  outcome: PostingOutcome;
  docNo: string | null;
  storeCode: string | null;
  /** YYYY-MM-DD */
  businessDate: string | null;
  /** Decimal text, for example 10000.00. Null for physical postings. */
  amount: string | null;
  postedBy: string | null;
  reason: string | null;
  ip: string | null;
  userAgent: string | null;
}

/** Filters for the list of API calls. Dates are the days the call was received. */
export const postingCallQuerySchema = pageQuerySchema.extend({
  from: businessDateSchema.optional(),
  to: businessDateSchema.optional(),
  kind: z.enum(['SALES_POST', 'PHYSICAL']).optional(),
  status: z.enum(['ok', 'failed']).optional(),
});
export type PostingCallQuery = z.output<typeof postingCallQuerySchema>;

/** One call to a posting endpoint, as shown in the call log. */
export interface PostingCallView {
  id: string;
  receivedAt: string;
  endpoint: 'sales-postings' | 'physical-postings';
  kind: 'SALES_POST' | 'PHYSICAL';
  /** Documents sent in the call. */
  batchSize: number;
  /** 200 when the call was accepted, otherwise the error status (400, 500 and so on). */
  httpStatus: number;
  durationMs: number;
  saved: number;
  updated: number;
  rejected: number;
  errorMessage: string | null;
  ip: string | null;
  userAgent: string | null;
}

export interface PostingCallPage {
  data: PostingCallView[];
  page: number;
  pageSize: number;
  total: number;
  /** Totals for the same dates, ignoring the status and kind filters. */
  counts: { calls: number; failed: number; saved: number; updated: number; rejected: number };
}

export interface PostingLogPage {
  data: PostingLogView[];
  page: number;
  pageSize: number;
  total: number;
  /** Counts for the same dates and search, ignoring the outcome filter. */
  counts: Record<PostingOutcome, number>;
}
