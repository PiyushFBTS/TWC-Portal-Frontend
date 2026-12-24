import { z } from 'zod';
import { businessDateSchema } from './dates';
import { id, optional, optionalText, wholeNumber } from './masters';
import { pageQuerySchema } from './paging';

export const ENTRY_STATUSES = ['DONE', 'PENDING', 'NA'] as const;
export type EntryStatus = (typeof ENTRY_STATUSES)[number];
export const MIN_PENDING_REMARKS = 5;

/** What a person fills in when something is pending. */
export const pendingDetailsSchema = z.object({
  pendingReasonId: id('Choose a reason'),
  remarks: z
    .string({ error: 'Enter remarks' })
    .trim()
    .min(MIN_PENDING_REMARKS, `Enter remarks of at least ${MIN_PENDING_REMARKS} characters`)
    .max(1000, 'Use at most 1000 characters'),
});

export const entrySchema = z
  .object({
    storeId: id('Choose a store'),
    activityId: id('Choose an activity'),
    status: z.enum(ENTRY_STATUSES, 'Choose Done or Pending'),
    /** The consultant responsible. Consultants always report as themselves. */
    doneByConsultantId: optional(id('Choose a consultant')),
    pendingReasonId: optional(id('Choose a reason')),
    remarks: optionalText(1000),
    /** The version being changed; null when the activity has not been reported yet. */
    version: optional(z.number().int().positive()),
    /** Required when a saved entry is changed (reopened). Not stored on the entry itself, only in its history. */
    changeRemarks: optionalText(500),
  })
  .superRefine((v, ctx) => {
    if (v.status !== 'PENDING') return;
    const result = pendingDetailsSchema.safeParse(v);
    for (const issue of result.error?.issues ?? []) ctx.addIssue({ code: 'custom', path: issue.path, message: issue.message });
  })
  .transform((v) => ({
    ...v,
    pendingReasonId: v.status === 'PENDING' ? v.pendingReasonId : null,
    doneByConsultantId: v.status === 'NA' ? null : v.doneByConsultantId,
  }));
export type EntryInput = z.output<typeof entrySchema>;

export const saveEntriesSchema = z.object({
  businessDate: businessDateSchema,
  entries: z.array(entrySchema).min(1, 'Nothing to save').max(1000, 'Save at most 1000 at a time'),
});
export type SaveEntriesInput = z.output<typeof saveEntriesSchema>;

export const resolveSchema = z.object({
  version: z.number().int().positive(),
  resolvedByConsultantId: optional(id('Choose a consultant')),
  /** Defaults to today. */
  resolvedOn: optional(businessDateSchema),
  resolutionRemarks: optionalText(1000),
});
export type ResolveInput = z.output<typeof resolveSchema>;

export const pendingQuerySchema = pageQuerySchema.extend({
  search: z.string().trim().max(100).optional(),
  /** Only pending items for this business date. Leave out to see every open item. */
  date: businessDateSchema.optional(),
});
export type PendingQuery = z.output<typeof pendingQuerySchema>;

interface Named {
  id: number;
  name: string;
}

export interface EntryView {
  id: string;
  storeId: number;
  activityId: number;
  businessDate: string;
  status: EntryStatus;
  doneBy: Named | null;
  reason: Named | null;
  remarks: string | null;
  reportedBy: string;
  /** True when the posting feed created this entry, not a person. */
  fromFeed: boolean;
  reportedAt: string;
  resolvedOn: string | null;
  resolvedBy: Named | null;
  resolutionRemarks: string | null;
  /** Days open so far, or days it took to resolve. Null when it was never pending. */
  agingDays: number | null;
  version: number;
}

export interface AssignedConsultant extends Named {
  isPrimary: boolean;
}

export interface MyDay {
  date: string;
  today: string;
  /** Why nothing can be entered on this date; null when it can. */
  readOnly: string | null;
  /** Set when the user reports as a consultant; others pick one of the store's consultants. */
  reportsAs: Named | null;
  canMarkNa: boolean;
  activities: Named[];
  stores: { id: number; code: string; name: string; consultants: AssignedConsultant[] }[];
  /** Only what is expected on this date. */
  cells: { storeId: number; activityId: number; entry: EntryView | null; canEdit: boolean }[];
}

export type PendingView = EntryView & {
  storeCode: string;
  storeName: string;
  activityName: string;
  /** Who can be named as resolving it today. */
  consultants: AssignedConsultant[];
};
export interface MyPendingInfo {
  today: string;
  /** Earliest "resolved on" date this user may enter; null for no limit. */
  resolveFrom: string | null;
  reportsAs: Named | null;
}

/** What a history row stores about an entry: names rather than ids. */
export interface EntrySnapshot {
  store: string;
  activity: string;
  businessDate: string;
  status: EntryStatus;
  doneBy: string | null;
  reason: string | null;
  remarks: string | null;
  resolvedOn: string | null;
  resolvedBy: string | null;
  resolutionRemarks: string | null;
}

export interface HistoryRow {
  id: string;
  changedAt: string;
  changedBy: string;
  /** Why it was changed, when it was changed after being saved. */
  changeRemarks: string | null;
  oldData: unknown;
  newData: unknown;
}

export interface TimelineRow {
  id: string;
  entryId: string;
  changedAt: string;
  changedBy: string;
  activity: string;
  businessDate: string;
  /** Reported for the first time, resolved from pending, or changed. */
  action: 'Reported' | 'Resolved' | 'Changed';
  from: EntryStatus | null;
  to: EntryStatus;
  doneBy: string | null;
  reason: string | null;
  remarks: string | null;
  changeRemarks: string | null;
}

export const timelineQuerySchema = z.object({
  storeId: z.coerce.number().int().positive('Choose a store'),
  from: businessDateSchema.optional(),
  to: businessDateSchema.optional(),
});
export type TimelineQuery = z.output<typeof timelineQuerySchema>;

export const settingsSchema = z.object({
  /** Days back a consultant or manager may still report. 0 = today only. */
  BACKDATE_DAYS: wholeNumber(0, 365),
  ESCALATE_AFTER_DAYS: wholeNumber(1, 365),
  DIGEST_TIME: z.string({ error: 'Enter a time' }).regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Enter a time as HH:MM'),
});
export type Settings = z.output<typeof settingsSchema>;
export const DEFAULT_SETTINGS: Settings = { BACKDATE_DAYS: 3, ESCALATE_AFTER_DAYS: 3, DIGEST_TIME: '19:00' };

export const periodSchema = z.object({ year: z.coerce.number().int().min(2000).max(2100), month: z.coerce.number().int().min(1).max(12) });
export type Period = z.output<typeof periodSchema>;
export type PeriodView = Period & {
  hasEnded: boolean;
  openPending: number;
  notReported: number;
  closed: { by: string; at: string } | null;
};
