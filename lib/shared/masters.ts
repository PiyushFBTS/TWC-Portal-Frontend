import { z } from 'zod';
import { emailSchema } from './auth';
import { businessDateSchema } from './dates';
import { pageQuerySchema } from './paging';
import { ROLES } from './permissions';

export const FREQUENCIES = ['DAILY', 'WEEKLY', 'MONTHLY'] as const;
export const REASON_CATEGORIES = ['SYSTEM', 'STORE', 'CONSULTANT', 'NETWORK', 'OTHER'] as const;

/** Forms and Excel send blanks as '' or leave the value out; both are stored as null. */
export const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((v) => (v === undefined || (typeof v === 'string' && v.trim() === '') ? null : v), schema.nullable());

const text = (label: string, max: number) =>
  z
    .string({ error: `Enter ${label}` })
    .trim()
    .min(1, `Enter ${label}`)
    .max(max, `Use at most ${max} characters`);
export const optionalText = (max: number) => optional(z.string().trim().max(max, `Use at most ${max} characters`));
export const id = (message: string) => z.coerce.number({ error: message }).int(message).positive(message);
export const wholeNumber = (min: number, max: number) => {
  const message = `Enter a whole number from ${min} to ${max}`;
  return z.coerce.number({ error: message }).int(message).min(min, message).max(max, message);
};

export const codeSchema = z
  .string({ error: 'Enter a code' })
  .trim()
  .toUpperCase()
  .min(1, 'Enter a code')
  .max(20, 'Use at most 20 characters')
  .regex(/^[A-Z0-9][A-Z0-9_./-]*$/, 'Use only letters, numbers and _ . / -');

const mobileSchema = optional(
  z
    .string()
    .trim()
    .regex(/^\+?[0-9][0-9 -]{6,18}$/, 'Enter a valid mobile number'),
);

const notBefore = (start: string | null, end: string | null) => start === null || end === null || end >= start;

export const regionSchema = z.object({ code: codeSchema, name: text('a name', 50) });
export type RegionInput = z.output<typeof regionSchema>;

export const storeSchema = z
  .object({
    code: codeSchema,
    name: text('a name', 150),
    regionId: optional(id('Choose a region')),
    city: optionalText(100),
    state: optionalText(100),
    brand: optionalText(50),
    openingTime: optional(z.string().trim().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use 24-hour time like 09:30')),
    closingTime: optional(z.string().trim().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use 24-hour time like 21:00')),
    goLiveDate: optional(businessDateSchema),
    closedDate: optional(businessDateSchema),
  })
  .refine((v) => notBefore(v.goLiveDate, v.closedDate), {
    path: ['closedDate'],
    message: 'Must be on or after the go-live date',
  });
export type StoreInput = z.output<typeof storeSchema>;

export const consultantSchema = z.object({
  code: codeSchema,
  name: text('a name', 100),
  email: optional(emailSchema),
  mobile: mobileSchema,
});
export type ConsultantInput = z.output<typeof consultantSchema>;

export const activitySchema = z
  .object({
    code: codeSchema,
    name: text('a name', 100),
    description: optionalText(500),
    frequency: z.enum(FREQUENCIES, 'Choose DAILY, WEEKLY or MONTHLY'),
    weeklyDay: optional(wholeNumber(1, 7)),
    monthlyDay: optional(wholeNumber(-1, 31)),
    dueTime: optional(z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Enter a time as HH:MM')),
    sequence: wholeNumber(0, 999),
    startDate: businessDateSchema,
    endDate: optional(businessDateSchema),
    /** Ticked: due at every store and shown per store on My Day. */
    storeWise: z.boolean().default(true),
  })
  .superRefine((v, ctx) => {
    const issue = (path: string, message: string) => ctx.addIssue({ code: 'custom', path: [path], message });
    if (v.frequency === 'WEEKLY' && v.weeklyDay === null) issue('weeklyDay', 'Choose the day of the week');
    if (v.frequency === 'MONTHLY' && v.monthlyDay === null) issue('monthlyDay', 'Enter the day of the month');
    if (v.monthlyDay === 0) issue('monthlyDay', 'Enter 1 to 31, or -1 for the last day');
    if (!notBefore(v.startDate, v.endDate)) issue('endDate', 'Must be on or after the start date');
  })
  // A day that doesn't belong to the frequency is dropped, not stored.
  .transform((v) => ({
    ...v,
    weeklyDay: v.frequency === 'WEEKLY' ? v.weeklyDay : null,
    monthlyDay: v.frequency === 'MONTHLY' ? v.monthlyDay : null,
  }));
export type ActivityInput = z.output<typeof activitySchema>;

export const pendingReasonSchema = z.object({
  code: codeSchema,
  description: text('a description', 200),
  category: z.enum(REASON_CATEGORIES, `Choose one of ${REASON_CATEGORIES.join(', ')}`),
  /** Empty = applies to every activity. */
  activityIds: z.array(id('Choose an activity')).default([]).transform(uniqueSorted),
});
export type PendingReasonInput = z.output<typeof pendingReasonSchema>;

export const assignmentSchema = z
  .object({
    storeId: id('Choose a store'),
    consultantId: id('Choose a consultant'),
    fromDate: businessDateSchema,
    toDate: optional(businessDateSchema),
    isPrimary: z.boolean().default(false),
  })
  .refine((v) => notBefore(v.fromDate, v.toDate), { path: ['toDate'], message: 'Must be on or after the from date' });
export type AssignmentInput = z.output<typeof assignmentSchema>;

/** One consultant on many stores from the same dates. */
export const assignmentBulkSchema = z
  .object({
    consultantId: id('Choose a consultant'),
    storeIds: z
      .array(id('Choose a store'))
      .min(1, 'Choose at least one store')
      .max(500, 'Choose at most 500 stores at a time')
      .transform(uniqueSorted),
    fromDate: businessDateSchema,
    toDate: optional(businessDateSchema),
  })
  .refine((v) => notBefore(v.fromDate, v.toDate), { path: ['toDate'], message: 'Must be on or after the from date' });
export type AssignmentBulkInput = z.output<typeof assignmentBulkSchema>;

/** What a bulk assignment did. Stores that were skipped are listed with the reason. */
export interface AssignmentBulkResult {
  created: number;
  skipped: { storeId: number; storeCode: string; storeName: string; reason: string }[];
}

/** Several consultants on several stores, from the same dates, in one go. */
export const assignmentBatchSchema = z
  .object({
    storeIds: z
      .array(id('Choose a store'))
      .min(1, 'Choose at least one store')
      .max(500, 'Choose at most 500 stores at a time')
      .transform(uniqueSorted),
    consultantIds: z
      .array(id('Choose a consultant'))
      .min(1, 'Choose at least one consultant')
      .max(50, 'Choose at most 50 consultants at a time')
      .transform(uniqueSorted),
    fromDate: businessDateSchema,
    toDate: optional(businessDateSchema),
    isPrimary: z.boolean().default(false),
  })
  .refine((v) => notBefore(v.fromDate, v.toDate), { path: ['toDate'], message: 'Must be on or after the from date' })
  .refine((v) => !v.isPrimary || v.consultantIds.length === 1, {
    path: ['isPrimary'],
    message: 'Primary can be set only when one consultant is ticked',
  });
export type AssignmentBatchInput = z.output<typeof assignmentBatchSchema>;

/** What a batch did. Every store and consultant pair that was not added is listed with the reason. */
export interface AssignmentBatchResult {
  created: number;
  skipped: {
    storeId: number;
    storeCode: string;
    storeName: string;
    consultantId: number;
    consultantCode: string;
    reason: string;
  }[];
}

export const userSchema = z
  .object({
    name: text('a name', 100),
    email: emailSchema,
    mobile: mobileSchema,
    role: z.enum(ROLES, 'Choose a role'),
    /** Manager and Viewer: the regions they can see. */
    regionIds: z.array(id('Choose a region')).default([]).transform(uniqueSorted),
    /** Consultant: the consultant record this login belongs to. */
    consultantId: optional(id('Choose a consultant')),
  })
  .superRefine((v, ctx) => {
    if (v.role === 'CONSULTANT' && v.consultantId === null) {
      ctx.addIssue({ code: 'custom', path: ['consultantId'], message: 'Choose which consultant this login is for' });
    }
  })
  .transform((v) => ({
    ...v,
    regionIds: v.role === 'MANAGER' || v.role === 'VIEWER' ? v.regionIds : [],
    consultantId: v.role === 'CONSULTANT' ? v.consultantId : null,
  }));
export type UserInput = z.output<typeof userSchema>;

function uniqueSorted(ids: number[]) {
  return [...new Set(ids)].sort((a, b) => a - b);
}

export const statusSchema = z.object({ isActive: z.boolean() });

const flag = z.enum(['true', 'false']).transform((v) => v === 'true');
export const masterQuerySchema = pageQuerySchema.extend({
  search: z.string().trim().max(100).optional(),
  isActive: flag.optional(),
  regionId: z.coerce.number().int().positive().optional(),
});
export type MasterQuery = z.output<typeof masterQuerySchema>;

export const assignmentQuerySchema = pageQuerySchema.extend({
  search: z.string().trim().max(100).optional(),
  storeId: z.coerce.number().int().positive().optional(),
  consultantId: z.coerce.number().int().positive().optional(),
  /** Only assignments valid on this date. */
  asOf: businessDateSchema.optional(),
});
export type AssignmentQuery = z.output<typeof assignmentQuerySchema>;

/** What the API returns for each master: the editable fields plus read-only extras. */
interface Stored {
  id: number;
  isActive: boolean;
}
export type RegionView = RegionInput & Stored & { storeCount: number };
export type StoreView = StoreInput & Stored & { regionName: string | null };
export type ConsultantView = ConsultantInput & Stored & { loginEmail: string | null };
export type ActivityView = ActivityInput & Stored;
export type PendingReasonView = PendingReasonInput & Stored & { activityNames: string[] };
export type UserView = UserInput & Stored & { regionNames: string[]; consultantName: string | null; lastLoginAt: string | null };
export type AssignmentView = AssignmentInput & {
  id: number;
  storeCode: string;
  storeName: string;
  consultantCode: string;
  consultantName: string;
};

/** For dropdowns. */
export interface Option {
  id: number;
  label: string;
  isActive: boolean;
  /** Used to group choices, e.g. a store's region. */
  group?: string;
}

export interface ImportResult {
  /** False for a preview, or when any row has a problem: then nothing was saved. */
  saved: boolean;
  created: number;
  updated: number;
  unchanged: number;
  errors: { row: number; column?: string; message: string }[];
}

export interface AuditRow {
  id: string;
  user: { id: number; name: string } | null;
  action: string;
  entity: string;
  entityId: string | null;
  oldData: unknown;
  newData: unknown;
  ip: string | null;
  createdAt: string;
}
