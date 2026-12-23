'use client';
import { SearchSelect } from '@/components/ui/search-select';

import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import { useState } from 'react';
import { Alert } from '@/components/ui/alert';
import { LoadingPanel } from '@/components/ui/loading';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { PageHeader } from '@/components/ui/page-header';
import { Select } from '@/components/ui/inputs';
import { Pager, Table, type TableColumn } from '@/components/ui/table';
import { api, download } from '@/lib/api';
import { formatDate } from '@/lib/format';
import { useOptions } from '@/lib/hooks';
import { queryOf } from '@/lib/reports';
import type { Page, PendingRow } from '@/lib/shared';
import { useMe } from '@/lib/use-me';

const control = 'h-11 w-full rounded-md border border-slate-300 bg-surface px-3 text-base';
const days = (n: number | null) => (n === null ? '' : ` (${n} ${n === 1 ? 'day' : 'days'})`);

const COLUMNS: TableColumn<PendingRow>[] = [
  { header: 'Store', cell: (r) => <span className="whitespace-nowrap">{r.storeCode} · {r.storeName}</span> },
  { header: 'Date', cell: (r) => <span className="whitespace-nowrap">{formatDate(r.businessDate)}</span> },
  { header: 'Activity', cell: (r) => r.activityName },
  { header: 'Consultant', cell: (r) => r.doneBy ?? '–' },
  {
    header: 'Reason and remarks',
    cell: (r) => (
      <span className="block max-w-xs">
        {r.reason ?? '–'}
        {r.remarks && <span className="block text-slate-600">{r.remarks}</span>}
      </span>
    ),
  },
  {
    header: 'Status',
    cell: (r) =>
      r.status === 'PENDING' ? (
        <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-900">Open{days(r.agingDays)}</span>
      ) : (
        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-900">
          Resolved {formatDate(r.resolvedOn)}
          {days(r.agingDays)}
        </span>
      ),
  },
];

export default function PendingReportPage() {
  const me = useMe();
  const canSeeConsultants = me.data?.permissions.includes('assignments:manage') ?? false;
  const canExport = me.data?.permissions.includes('reports:export') ?? false;
  const stores = useOptions('stores');
  const consultants = useOptions(canSeeConsultants ? 'consultants' : undefined);
  const [status, setStatus] = useState<'open' | 'resolved'>('open');
  const [range, setRange] = useState({ from: '', to: '' });
  const [storeId, setStoreId] = useState('');
  const [consultantId, setConsultantId] = useState('');
  const [page, setPage] = useState(1);
  const filters = { status, ...range, storeId, consultantId };
  const query = queryOf({ ...filters, page: String(page), pageSize: '50' });
  const list = useQuery({
    queryKey: ['pending-register', query],
    queryFn: () => api<Page<PendingRow>>(`/reports/pending-register${query}`),
    placeholderData: keepPreviousData,
  });
  const exporting = useMutation({
    mutationFn: () => download(`/reports/pending-register/export${queryOf(filters)}`, `pending-${status}.xlsx`),
  });
  const choices = (options: { data?: { id: number; label: string }[] }) => (options.data ?? []).map((o) => ({ id: o.id, name: o.label }));
  const changed = () => setPage(1);

  return (
    <>
      <PageHeader
        title="Pending Register"
        description={
          status === 'open'
            ? 'Pending items that are still open, oldest first. Days are counted up to today.'
            : 'Pending items that have been resolved. Days show how long each one took.'
        }
        actions={
          canExport && (
            <Button variant="outline" disabled={exporting.isPending} onClick={() => exporting.mutate()}>
              <Download size={16} aria-hidden /> Export Excel
            </Button>
          )
        }
      />

      <div className="my-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <SearchSelect
          label="Show"
          options={[
            { value: 'open', label: 'Open' },
            { value: 'resolved', label: 'Resolved' },
          ]}
          value={status}
          onChange={(next) => {
            setStatus(next as 'open' | 'resolved');
            changed();
          }}
        />
        <Field label="Business date from" type="date" value={range.from} onChange={(e) => (setRange({ ...range, from: e.target.value }), changed())} />
        <Field label="Business date to" type="date" value={range.to} onChange={(e) => (setRange({ ...range, to: e.target.value }), changed())} />
        <Select
          label="Store"
          placeholder="All stores"
          choices={choices(stores)}
          value={storeId}
          onChange={(e) => (setStoreId(e.target.value), changed())}
        />
        {canSeeConsultants && (
          <Select
            label="Consultant"
            placeholder="All consultants"
            choices={choices(consultants)}
            value={consultantId}
            onChange={(e) => (setConsultantId(e.target.value), changed())}
          />
        )}
      </div>

      {(list.error || exporting.error) && (
        <div className="mb-3">
          <Alert>{(list.error ?? exporting.error)?.message}</Alert>
        </div>
      )}
      {list.isLoading && <LoadingPanel rows={6} label="Loading the report" />}
      {list.data && (
        <>
          <Table caption="Pending items" columns={COLUMNS} rows={list.data.data} empty={status === 'open' ? 'Nothing is pending.' : 'Nothing has been resolved yet.'} />
          <Pager page={page} pageSize={list.data.pageSize} total={list.data.total} onChange={setPage} />
        </>
      )}
    </>
  );
}
