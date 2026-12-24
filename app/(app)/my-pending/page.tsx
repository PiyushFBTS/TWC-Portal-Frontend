'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { DetailsDialog } from '@/components/entries/details-dialog';
import { ResolveDialog } from '@/components/entries/resolve-dialog';
import { Alert } from '@/components/ui/alert';
import { LoadingPanel } from '@/components/ui/loading';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/ui/page-header';
import { Pager } from '@/components/ui/table';
import { api } from '@/lib/api';
import { formatDate, today as deviceToday } from '@/lib/format';
import { useDebounced } from '@/lib/hooks';
import { addDays, isBusinessDate, type MyPendingInfo, type Page, type PendingView } from '@/lib/shared';

function Aging({ days }: { days: number }) {
  const tone = days >= 4 ? 'bg-red-100 text-red-900' : days >= 2 ? 'bg-amber-100 text-amber-950' : 'bg-slate-200 text-slate-800';
  return (
    <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${tone}`}>
      {days === 0 ? 'Today' : `${days} ${days === 1 ? 'day' : 'days'}`}
    </span>
  );
}

export default function MyPendingPage() {
  const [search, setSearch] = useState('');
  // Empty means every open item, whatever its date.
  const [date, setDate] = useState('');
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<{ kind: 'resolve' | 'details'; item: PendingView } | null>(null);
  const settledSearch = useDebounced(search.trim());
  const query = `/entries/my-pending?page=${page}&search=${encodeURIComponent(settledSearch)}${date ? `&date=${date}` : ''}`;
  const list = useQuery({
    queryKey: ['my-pending', query],
    queryFn: () => api<Page<PendingView> & MyPendingInfo>(query),
    placeholderData: keepPreviousData,
  });
  const title = open ? `${open.item.activityName} – ${open.item.storeName}` : '';
  const latest = list.data?.today ?? deviceToday();
  const go = (next: string) => {
    if (isBusinessDate(next) && next <= latest) {
      setDate(next);
      setPage(1);
    }
  };

  return (
    <>
      <PageHeader
        title="My Pending"
        description="Everything still open in your stores, oldest first. Pick a date to see only that day’s items. Open an item to resolve it."
      />
      <div className="my-4 flex flex-wrap items-center gap-2">
        <input
          type="search"
          aria-label="Search stores"
          placeholder="Search stores"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          className="h-11 w-full rounded-md border border-slate-300 bg-surface px-3 sm:w-72"
        />
        <Button variant="outline" className="px-3" aria-label="Previous day" onClick={() => go(addDays(date || latest, -1))}>
          <ChevronLeft size={18} />
        </Button>
        <input
          type="date"
          aria-label="Date"
          value={date}
          max={latest}
          onChange={(e) => (e.target.value ? go(e.target.value) : (setDate(''), setPage(1)))}
          className="h-11 rounded-md border border-slate-300 bg-surface px-3 text-base"
        />
        <Button variant="outline" className="px-3" aria-label="Next day" disabled={!date || date >= latest} onClick={() => go(addDays(date, 1))}>
          <ChevronRight size={18} />
        </Button>
        {date && (
          <Button
            variant="ghost"
            onClick={() => {
              setDate('');
              setPage(1);
            }}
          >
            All dates
          </Button>
        )}
      </div>
      {list.error && <Alert>{list.error.message}</Alert>}
      {list.isLoading && <LoadingPanel rows={6} label="Loading pending items" />}
      {list.data && (
        <>
          {list.data.total === 0 && (
            <p className="rounded-lg border border-slate-200 bg-surface p-6 text-center text-sm text-slate-600">
              {search.trim()
                ? 'Nothing is pending in stores that match your search.'
                : date
                  ? `Nothing is pending for ${formatDate(date)}.`
                  : 'Nothing is pending.'}
            </p>
          )}
          <ul className="grid items-start gap-3 md:grid-cols-2 2xl:grid-cols-3">
            {list.data.data.map((item) => (
              <li key={item.id} className="rounded-lg border border-slate-200 bg-surface p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="truncate font-medium">{item.storeName}</h2>
                    <p className="text-xs text-slate-600">
                      {item.storeCode} · {formatDate(item.businessDate)}
                    </p>
                  </div>
                  <Aging days={item.agingDays ?? 0} />
                </div>
                <p className="mt-3 text-sm font-medium">{item.activityName}</p>
                <p className="mt-0.5 break-words text-sm">
                  {item.reason?.name}. <span className="text-slate-600">{item.remarks}</span>
                </p>
                <p className="mt-1 text-xs text-slate-600">Consultant: {item.doneBy?.name}</p>
                <div className="mt-3 flex gap-2">
                  <Button onClick={() => setOpen({ kind: 'resolve', item })}>Resolve</Button>
                  <Button variant="ghost" className="text-brand-ink" onClick={() => setOpen({ kind: 'details', item })}>
                    Details
                  </Button>
                </div>
              </li>
            ))}
          </ul>
          <Pager page={page} pageSize={list.data.pageSize} total={list.data.total} onChange={setPage} />
        </>
      )}
      {open?.kind === 'resolve' && list.data && (
        <ResolveDialog
          title={title}
          entry={open.item}
          today={list.data.today}
          resolveFrom={list.data.resolveFrom}
          reportsAs={list.data.reportsAs}
          consultants={open.item.consultants}
          onResolved={() => {
            // That was the only item on the last page.
            if (list.data.data.length === 1 && page > 1) setPage(page - 1);
          }}
          onClose={() => setOpen(null)}
        />
      )}
      {open?.kind === 'details' && <DetailsDialog title={title} entry={open.item} onClose={() => setOpen(null)} />}
    </>
  );
}
