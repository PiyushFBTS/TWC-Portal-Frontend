'use client';

import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { DayGrid } from '@/components/entries/day-grid';
import { useDrafts } from '@/components/entries/drafts';
import { Alert } from '@/components/ui/alert';
import { LoadingPanel } from '@/components/ui/loading';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/ui/page-header';
import { api } from '@/lib/api';
import { formatDate, today as deviceToday } from '@/lib/format';
import { addDays, isBusinessDate, type MyDay } from '@/lib/shared';

export default function MyDayPage() {
  const [date, setDate] = useState(deviceToday);
  const day = useQuery({ queryKey: ['my-day', date], queryFn: () => api<MyDay>(`/entries/my-day?date=${date}`) });
  const { byDate } = useDrafts();
  const latest = day.data?.today ?? deviceToday();
  const go = (next: string) => isBusinessDate(next) && next <= latest && setDate(next);
  const otherDates = Object.keys(byDate).filter((d) => d !== date).sort();

  return (
    <>
      <PageHeader title="My Day" description="Choose a date, then mark each store’s activities as Done or Pending." />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Button variant="outline" className="px-3" aria-label="Previous day" onClick={() => go(addDays(date, -1))}>
          <ChevronLeft size={18} />
        </Button>
        <input
          type="date"
          aria-label="Date"
          value={date}
          max={latest}
          onChange={(e) => go(e.target.value)}
          className="h-11 rounded-md border border-slate-300 bg-surface px-3 text-base"
        />
        <Button variant="outline" className="px-3" aria-label="Next day" disabled={date >= latest} onClick={() => go(addDays(date, 1))}>
          <ChevronRight size={18} />
        </Button>
        {date !== latest && (
          <Button variant="ghost" onClick={() => go(latest)}>
            Today
          </Button>
        )}
      </div>
      {otherDates.length > 0 && (
        <p className="mb-3 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-950">
          You have unsaved changes on{' '}
          {otherDates.map((d) => (
            <button key={d} type="button" className="mr-2 font-medium underline" onClick={() => setDate(d)}>
              {formatDate(d)}
            </button>
          ))}
        </p>
      )}
      {day.error && (
        <div className="space-y-3">
          <Alert>{day.error.message}</Alert>
          <Button variant="outline" onClick={() => day.refetch()}>
            Try again
          </Button>
        </div>
      )}
      {day.isLoading && <LoadingPanel rows={6} label="Loading the day" />}
      {day.data && <DayGrid key={date} day={day.data} />}
    </>
  );
}
