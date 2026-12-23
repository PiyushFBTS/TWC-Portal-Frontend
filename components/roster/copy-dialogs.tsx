'use client';

import { useMutation, useQuery } from '@tanstack/react-query';
import { type FormEvent, useState } from 'react';
import { Alert } from '@/components/ui/alert';
import { Spinner } from '@/components/ui/loading';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { api } from '@/lib/api';
import { dayTitle, nameOf, rangeLabel, shiftDate, weekRange } from '@/lib/roster';
import { HALF_LABELS, type RosterCopyResult, type RosterDay, type RosterHalf, type RosterView, ROSTER_HALVES } from '@/lib/shared';

const check = 'size-5 shrink-0 accent-brand';

/** Which halves a copy touches. Both by default. */
function HalfChoices({ value, onChange }: { value: RosterHalf[]; onChange: (next: RosterHalf[]) => void }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium">Halves to copy</legend>
      <div className="flex flex-wrap gap-4">
        {ROSTER_HALVES.map((h) => (
          <label key={h} className="flex min-h-11 items-center gap-2 text-sm">
            <input
              type="checkbox"
              className={check}
              checked={value.includes(h)}
              onChange={(e) => onChange(e.target.checked ? ROSTER_HALVES.filter((x) => x === h || value.includes(x)) : value.filter((x) => x !== h))}
            />
            {HALF_LABELS[h]}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Copies who works the chosen halves of one day onto other days in the view. */
export function CopyDayDialog({
  source, days, onClose, onCopied,
}: {
  source: RosterDay;
  days: RosterDay[];
  onClose: () => void;
  onCopied: (result: RosterCopyResult, targets: number) => void;
}) {
  const [halves, setHalves] = useState<RosterHalf[]>([...ROSTER_HALVES]);
  const [targets, setTargets] = useState<string[]>([]);
  const others = days.filter((d) => d.date !== source.date);
  const toggle = (date: string) => setTargets((cur) => (cur.includes(date) ? cur.filter((d) => d !== date) : [...cur, date]));

  const copy = useMutation({
    mutationFn: () => api<RosterCopyResult>('/roster/copy-days', { method: 'POST', body: { sourceDate: source.date, targetDates: targets, halves } }),
    onSuccess: (result) => onCopied(result, targets.length),
  });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (targets.length > 0 && halves.length > 0) copy.mutate();
  };
  const count = targets.length;

  return (
    <Dialog title={`Copy ${dayTitle(source.date, source.isoWeekday)}`} onClose={onClose}>
      <form className="space-y-5" onSubmit={submit}>
        <div className="rounded-md bg-slate-50 p-3 text-sm">
          <p className="font-medium">From this day</p>
          <p className="mt-1 text-slate-700">
            {HALF_LABELS.FIRST}: {nameOf(source.shifts.FIRST)} · {HALF_LABELS.SECOND}: {nameOf(source.shifts.SECOND)}
          </p>
        </div>

        <HalfChoices value={halves} onChange={setHalves} />

        <fieldset>
          <div className="mb-2 flex items-center justify-between gap-2">
            <legend className="text-sm font-medium">Copy to these days</legend>
            <div className="flex gap-1">
              <Button variant="ghost" className="h-9 px-2 text-sm" onClick={() => setTargets(others.map((d) => d.date))}>
                Select all
              </Button>
              <Button variant="ghost" className="h-9 px-2 text-sm" onClick={() => setTargets([])}>
                Clear
              </Button>
            </div>
          </div>
          {others.length === 0 ? (
            <p className="text-sm text-slate-600">There are no other days in this view.</p>
          ) : (
            <ul className="grid max-h-64 grid-cols-2 gap-1 overflow-y-auto rounded-md border border-slate-200 p-2 sm:grid-cols-3">
              {others.map((d) => (
                <li key={d.date}>
                  <label className="flex min-h-10 items-center gap-2 rounded px-2 text-sm hover:bg-slate-50">
                    <input type="checkbox" className={check} checked={targets.includes(d.date)} onChange={() => toggle(d.date)} />
                    {dayTitle(d.date, d.isoWeekday)}
                  </label>
                </li>
              ))}
            </ul>
          )}
        </fieldset>

        <p className="text-sm text-slate-600">
          The chosen halves on each selected day will be replaced. If this day has nobody for a half, that half will be cleared.
        </p>
        {copy.error && <Alert>{copy.error.message}</Alert>}

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={count === 0 || halves.length === 0 || copy.isPending}>
            {copy.isPending ? 'Copying…' : count === 0 ? 'Choose days' : `Copy to ${count} ${count === 1 ? 'day' : 'days'}`}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

/** Copies a whole week onto another week, weekday for weekday. */
export function CopyWeekDialog({
  fromMonday, fromSunday, sourceNames, nextWeek, onClose, onCopied,
}: {
  fromMonday: string;
  fromSunday: string;
  /** How many halves in the source week have someone on them. */
  sourceNames: number;
  nextWeek: string;
  onClose: () => void;
  onCopied: (result: RosterCopyResult, toLabel: string) => void;
}) {
  const [halves, setHalves] = useState<RosterHalf[]>([...ROSTER_HALVES]);
  const [toDate, setToDate] = useState(nextWeek);
  const to = weekRange(toDate);
  const same = to.from === fromMonday;

  // Names already in the target week are replaced, so show how many before copying.
  const target = useQuery({
    queryKey: ['roster', to.from, to.to],
    queryFn: () => api<RosterView>(`/roster?from=${to.from}&to=${to.to}`),
    enabled: !same,
  });
  const existing = target.data?.days.reduce(
    (sum, d) => sum + ROSTER_HALVES.filter((h) => d.shifts[h].consultantId !== null).length,
    0,
  ) ?? 0;

  const copy = useMutation({
    mutationFn: () => api<RosterCopyResult>('/roster/copy-week', { method: 'POST', body: { fromWeek: fromMonday, toWeek: to.from, halves } }),
    onSuccess: (result) => onCopied(result, rangeLabel(to.from, to.to)),
  });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!same && halves.length > 0) copy.mutate();
  };

  return (
    <Dialog title="Copy this week to another week" onClose={onClose}>
      <form className="space-y-5" onSubmit={submit}>
        <div className="rounded-md bg-slate-50 p-3 text-sm">
          <p className="font-medium">From</p>
          <p className="mt-1 text-slate-700">{rangeLabel(fromMonday, fromSunday)}</p>
        </div>

        <div>
          <label htmlFor="copy-week-to" className="mb-1.5 block text-sm font-medium">
            To the week of
          </label>
          <input
            id="copy-week-to"
            type="date"
            value={toDate}
            onChange={(e) => e.target.value && setToDate(e.target.value)}
            className="h-11 w-full rounded-md border border-slate-300 bg-surface px-3 text-base sm:w-64"
          />
          <p className="mt-1.5 text-sm text-slate-600">
            {same ? 'Choose a different week.' : `Copies to ${rangeLabel(to.from, to.to)}. Any date in the week works.`}
          </p>
        </div>

        <HalfChoices value={halves} onChange={setHalves} />

        <div className="space-y-2 text-sm">
          {!same && target.isLoading && <Spinner text="Checking the target week…" />}
          {!same && !target.isLoading && existing > 0 && (
            <p className="rounded-md border border-amber-300 bg-amber-50 p-3 text-amber-950">
              {existing} {existing === 1 ? 'half' : 'halves'} in that week already have names. They will be replaced.
            </p>
          )}
          {sourceNames === 0 && (
            <p className="rounded-md border border-amber-300 bg-amber-50 p-3 text-amber-950">
              Nobody is rostered in this week, so the target week will be cleared.
            </p>
          )}
        </div>
        {copy.error && <Alert>{copy.error.message}</Alert>}

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={same || halves.length === 0 || copy.isPending}>
            {copy.isPending ? 'Copying…' : 'Copy week'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

/** The Monday on or after the given Monday, a week later. Used as the default target. */
export const nextWeekOf = (monday: string) => shiftDate(monday, 7);
