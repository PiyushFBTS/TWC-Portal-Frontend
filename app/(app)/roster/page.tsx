'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Copy, X } from 'lucide-react';
import { useState } from 'react';
import { CopyDayDialog, CopyWeekDialog, nextWeekOf } from '@/components/roster/copy-dialogs';
import { Alert } from '@/components/ui/alert';
import { LoadingPanel } from '@/components/ui/loading';
import { Button } from '@/components/ui/button';
import { SearchSelect } from '@/components/ui/search-select';
import { api } from '@/lib/api';
import { dayTitle, monthLabel, monthRange, nameOf, rangeLabel, shiftDate, weekRange } from '@/lib/roster';
import { HALF_LABELS, type RosterCopyResult, type RosterDay, type RosterHalf, ROSTER_HALVES, type RosterView } from '@/lib/shared';
import { useMe } from '@/lib/use-me';
import { cn } from '@/lib/utils';

/** Dropdown value that means nobody is rostered. */
const NOBODY = 'nobody';

const todayIso = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

/** Moves by weeks, or by whole calendar months. */
function stepped(anchor: string, view: 'week' | 'month', delta: number): string {
  if (view === 'week') return shiftDate(anchor, 7 * delta);
  const d = new Date(`${anchor.slice(0, 7)}-01T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + delta);
  return d.toISOString().slice(0, 10);
}

const segment = (on: boolean) =>
  cn('h-10 rounded-md px-4 text-sm font-medium transition-colors', on ? 'bg-brand text-white' : 'text-slate-700 hover:bg-slate-100');

export default function RosterPage() {
  const me = useMe();
  const canEdit = me.data?.permissions.includes('assignments:manage') ?? false;
  const queryClient = useQueryClient();
  const [view, setView] = useState<'week' | 'month'>('week');
  const [anchor, setAnchor] = useState(todayIso);
  const [copyDay, setCopyDay] = useState<RosterDay | null>(null);
  const [copyWeek, setCopyWeek] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const range = view === 'week' ? weekRange(anchor) : monthRange(anchor.slice(0, 7));
  const roster = useQuery({
    queryKey: ['roster', range.from, range.to],
    queryFn: () => api<RosterView>(`/roster?from=${range.from}&to=${range.to}`),
    placeholderData: keepPreviousData,
  });

  const change = useMutation({
    mutationFn: (v: { date: string; half: RosterHalf; value: string }) =>
      api('/roster/shift', {
        method: 'PUT',
        body: { businessDate: v.date, half: v.half, consultantId: v.value === NOBODY ? null : Number(v.value) },
      }),
    onSuccess: () => {
      setNotice(null);
      return queryClient.invalidateQueries({ queryKey: ['roster'] });
    },
  });

  const grid = roster.data;
  const today = todayIso();
  const weekMonday = weekRange(anchor).from;
  const weekSunday = weekRange(anchor).to;
  const sourceNames = (days: RosterDay[]) => days.reduce((sum, d) => sum + ROSTER_HALVES.filter((h) => d.shifts[h].consultantId !== null).length, 0);
  const copied = (result: RosterCopyResult, text: string) => {
    setCopyDay(null);
    setCopyWeek(false);
    setNotice(result.skipped > 0 ? `${text} ${result.skipped} inactive ${result.skipped === 1 ? 'person was' : 'people were'} left as nobody.` : text);
    void queryClient.invalidateQueries({ queryKey: ['roster'] });
  };

  const label = view === 'week' ? rangeLabel(range.from, range.to) : monthLabel(anchor.slice(0, 7));

  return (
    <div className="w-full">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Roster</h1>
          <p className="mt-1 text-sm text-slate-600">Who works the first and second half of each day.</p>
        </div>
        {canEdit && grid && (
          <Button variant="outline" onClick={() => setCopyWeek(true)} className="gap-2">
            <Copy size={16} aria-hidden /> Copy this week
          </Button>
        )}
      </header>

      <div className="mb-4 flex flex-col gap-3 rounded-lg border border-slate-200 bg-surface p-3 sm:flex-row sm:items-center sm:justify-between">
        <div role="group" aria-label="View" className="inline-flex w-fit rounded-lg bg-slate-100 p-1">
          <button type="button" aria-pressed={view === 'week'} className={segment(view === 'week')} onClick={() => setView('week')}>
            Week
          </button>
          <button type="button" aria-pressed={view === 'month'} className={segment(view === 'month')} onClick={() => setView('month')}>
            Month
          </button>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" className="h-10 w-10 px-0" aria-label={view === 'week' ? 'Previous week' : 'Previous month'} onClick={() => setAnchor(stepped(anchor, view, -1))}>
            <ChevronLeft size={18} aria-hidden />
          </Button>
          <p className="min-w-44 text-center text-sm font-medium" aria-live="polite">
            {label}
          </p>
          <Button variant="outline" className="h-10 w-10 px-0" aria-label={view === 'week' ? 'Next week' : 'Next month'} onClick={() => setAnchor(stepped(anchor, view, 1))}>
            <ChevronRight size={18} aria-hidden />
          </Button>
          <Button variant="ghost" className="h-10 px-3" onClick={() => setAnchor(today)}>
            Today
          </Button>
        </div>
      </div>

      {!canEdit && (
        <p className="mb-4 rounded-md bg-slate-100 px-3 py-2 text-sm text-slate-700">You can view the roster. Managers and admins change it.</p>
      )}
      {roster.error && <div className="mb-4"><Alert>{roster.error.message}</Alert></div>}
      {change.error && <div className="mb-4"><Alert>{change.error.message}</Alert></div>}
      {notice && (
        <div role="status" className="mb-4 flex items-start justify-between gap-3 rounded-md border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          <span>{notice}</span>
          <button type="button" aria-label="Dismiss" onClick={() => setNotice(null)} className="shrink-0 rounded p-1 hover:bg-emerald-100">
            <X size={16} aria-hidden />
          </button>
        </div>
      )}

      <section aria-label="Days" className="overflow-hidden rounded-lg border border-slate-200 bg-surface">
        <div className="hidden grid-cols-[9rem_1fr_1fr_auto] gap-4 border-b border-slate-200 bg-slate-50 px-4 py-2 text-xs font-medium uppercase tracking-wide text-slate-600 sm:grid">
          <span>Day</span>
          {ROSTER_HALVES.map((h) => (
            <span key={h}>{HALF_LABELS[h]}</span>
          ))}
          <span className="sr-only">Actions</span>
        </div>
        {roster.isLoading && <LoadingPanel rows={7} label="Loading the roster" />}
        <ul className="divide-y divide-slate-200">
          {grid?.days.map((day) => (
            <DayRow
              key={day.date}
              day={day}
              isToday={day.date === today}
              canEdit={canEdit}
              consultants={grid.consultants}
              saving={change.isPending}
              onChange={(half, value) => change.mutate({ date: day.date, half, value })}
              onCopy={() => setCopyDay(day)}
            />
          ))}
        </ul>
      </section>

      {copyDay && grid && (
        <CopyDayDialog
          source={copyDay}
          days={grid.days}
          onClose={() => setCopyDay(null)}
          onCopied={(result, targets) => copied(result, `Copied to ${targets} ${targets === 1 ? 'day' : 'days'}.`)}
        />
      )}
      {copyWeek && grid && (
        <CopyWeekDialog
          fromMonday={weekMonday}
          fromSunday={weekSunday}
          sourceNames={sourceNames(grid.days.filter((d) => d.date >= weekMonday && d.date <= weekSunday))}
          nextWeek={nextWeekOf(weekMonday)}
          onClose={() => setCopyWeek(false)}
          onCopied={(result, toLabel) => copied(result, `Copied the week to ${toLabel}.`)}
        />
      )}
    </div>
  );
}

function DayRow({
  day, isToday, canEdit, consultants, saving, onChange, onCopy,
}: {
  day: RosterDay;
  isToday: boolean;
  canEdit: boolean;
  consultants: RosterView['consultants'];
  saving: boolean;
  onChange: (half: RosterHalf, value: string) => void;
  onCopy: () => void;
}) {
  const weekend = day.isoWeekday >= 6;
  return (
    <li className={cn('grid gap-3 px-4 py-3 sm:grid-cols-[9rem_1fr_1fr_auto] sm:items-center sm:gap-4', isToday && 'bg-amber-50', weekend && !isToday && 'bg-slate-50/70')}>
      <div className="flex items-center justify-between sm:block">
        <p className="font-medium">{dayTitle(day.date, day.isoWeekday)}</p>
        {isToday && <span className="mt-0.5 inline-block rounded bg-amber-200 px-1.5 text-xs font-medium text-amber-950">Today</span>}
      </div>
      {ROSTER_HALVES.map((half) => {
        const shift = day.shifts[half];
        const value = shift.consultantId === null ? NOBODY : String(shift.consultantId);
        return (
          <div key={half} className="min-w-0">
            <p className="mb-1 text-xs font-medium uppercase tracking-wide text-slate-600 sm:hidden">{HALF_LABELS[half]}</p>
            {canEdit ? (
              <SearchSelect
                ariaLabel={`${HALF_LABELS[half]} on ${day.date}`}
                value={value}
                disabled={saving}
                onChange={(next) => onChange(half, next)}
                options={[{ value: NOBODY, label: 'Nobody' }, ...consultants.map((c) => ({ value: String(c.id), label: c.name }))]}
                inputClassName="h-11 px-3 text-sm"
              />
            ) : (
              <p className={cn('text-sm', shift.consultantId === null && 'text-slate-500')}>{nameOf(shift)}</p>
            )}
          </div>
        );
      })}
      {canEdit && (
        <div className="sm:justify-self-end">
          <Button variant="ghost" className="h-10 gap-1.5 px-3 text-sm" onClick={onCopy} aria-label={`Copy ${dayTitle(day.date, day.isoWeekday)}`}>
            <Copy size={15} aria-hidden /> Copy
          </Button>
        </div>
      )}
    </li>
  );
}
