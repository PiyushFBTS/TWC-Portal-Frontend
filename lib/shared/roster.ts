import { z } from 'zod';
import { businessDateSchema } from './dates';
import { id, optional } from './masters';

export const ROSTER_HALVES = ['FIRST', 'SECOND'] as const;
export type RosterHalf = (typeof ROSTER_HALVES)[number];
export const HALF_LABELS: Record<RosterHalf, string> = { FIRST: 'First half', SECOND: 'Second half' };
/** Longest range the roster will show: about two months. */
export const ROSTER_MAX_DAYS = 62;

const half = z.enum(ROSTER_HALVES, { error: 'Choose a half: first or second' });

export const rosterQuerySchema = z
  .object({ from: businessDateSchema, to: businessDateSchema })
  .refine((q) => q.from <= q.to, { message: 'The end date must be on or after the start date', path: ['to'] })
  .refine((q) => daysInclusive(q.from, q.to) <= ROSTER_MAX_DAYS, {
    message: `Choose at most ${ROSTER_MAX_DAYS} days`,
    path: ['to'],
  });
export type RosterQuery = z.output<typeof rosterQuerySchema>;

/** Who works one half of one day. Null consultant means nobody is rostered for that half. */
export const rosterShiftSchema = z.object({
  businessDate: businessDateSchema,
  half,
  consultantId: optional(id('Choose a consultant')),
});
export type RosterShiftInput = z.output<typeof rosterShiftSchema>;

export interface RosterShift {
  consultantId: number | null;
  consultantName: string | null;
}

export interface RosterDay {
  date: string;
  /** 1 = Monday ... 7 = Sunday. */
  isoWeekday: number;
  shifts: Record<RosterHalf, RosterShift>;
}

export interface RosterView {
  from: string;
  to: string;
  days: RosterDay[];
  /** The people who can be picked for a half. */
  consultants: { id: number; name: string; code: string }[];
}

/** Which halves a copy touches. Both by default. */
const halvesSchema = z.array(half).min(1, 'Choose at least one half').max(2).default([...ROSTER_HALVES]);

/** Copies who works one day (the chosen halves) to other days. Targets are replaced. */
export const rosterCopyDaysSchema = z
  .object({
    sourceDate: businessDateSchema,
    targetDates: z.array(businessDateSchema).min(1, 'Choose at least one day').max(ROSTER_MAX_DAYS),
    halves: halvesSchema,
  })
  .refine((v) => !v.targetDates.includes(v.sourceDate), { message: 'Choose days other than the one you copy', path: ['targetDates'] })
  .refine((v) => new Set(v.targetDates).size === v.targetDates.length, { message: 'Each day can be chosen only once', path: ['targetDates'] });
export type RosterCopyDaysInput = z.output<typeof rosterCopyDaysSchema>;

/** Copies a whole week to another week, weekday for weekday. Any date in a week stands for that week. */
export const rosterCopyWeekSchema = z
  .object({
    fromWeek: businessDateSchema,
    toWeek: businessDateSchema,
    halves: halvesSchema,
  })
  .refine((v) => mondayOf(v.fromWeek) !== mondayOf(v.toWeek), { message: 'Choose a different week to copy to', path: ['toWeek'] });
export type RosterCopyWeekInput = z.output<typeof rosterCopyWeekSchema>;

/** What a copy did: days that changed, and halves left as nobody because the consultant is no longer active. */
export interface RosterCopyResult {
  copied: number;
  skipped: number;
}

/** The Monday of the week that holds the date. */
export function mondayOf(date: string): string {
  const d = new Date(`${date}T00:00:00Z`);
  const isoWeekday = d.getUTCDay() === 0 ? 7 : d.getUTCDay();
  return new Date(d.getTime() - (isoWeekday - 1) * 86_400_000).toISOString().slice(0, 10);
}

export function isoWeekdayOf(date: string): number {
  const day = new Date(`${date}T00:00:00Z`).getUTCDay();
  return day === 0 ? 7 : day;
}

export function daysInclusive(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000) + 1;
}
