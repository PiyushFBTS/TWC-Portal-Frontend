'use client';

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
import { formatDate, today as deviceToday } from '@/lib/format';
import { useOptions } from '@/lib/hooks';
import { queryOf } from '@/lib/reports';
import type { NotReportedRow, Page } from '@/lib/shared';
import { useMe } from '@/lib/use-me';

const COLUMNS: TableColumn<NotReportedRow>[] = [
  { header: 'Date', cell: (r) => <span className="whitespace-nowrap">{formatDate(r.businessDate)}</span> },
  { header: 'Store', cell: (r) => <span className="whitespace-nowrap">{r.storeCode} · {r.storeName}</span> },
  { header: 'Activity', cell: (r) => r.activityName },
  {
    header: 'Assigned consultant',
    cell: (r) => (r.consultants ? r.consultants : <span className="text-amber-900">None assigned that day</span>),
  },
];

/** Due activities with no entry at all. Not applicable counts as reported. */
export default function NotReportedPage() {
  const me = useMe();
  const canSeeConsultants = me.data?.permissions.includes('assignments:manage') ?? false;
  const canExport = me.data?.permissions.includes('reports:export') ?? false;
  const stores = useOptions('stores');
  const consultants = useOptions(canSeeConsultants ? 'consultants' : undefined);
  const today = deviceToday();
  const [range, setRange] = useState({ from: `${today.slice(0, 8)}01`, to: today });
  const [storeId, setStoreId] = useState('');
  const [consultantId, setConsultantId] = useState('');
  const [page, setPage] = useState(1);
  const filters = { ...range, storeId, consultantId };
  const query = queryOf({ ...filters, page: String(page), pageSize: '50' });
  const list = useQuery({
    queryKey: ['not-reported', query],
    queryFn: () => api<Page<NotReportedRow>>(`/reports/not-reported${query}`),
    placeholderData: keepPreviousData,
  });
  const exporting = useMutation({
    mutationFn: () => download(`/reports/not-reported/export${queryOf(filters)}`, 'not-reported.xlsx'),
  });
  const choices = (options: { data?: { id: number; label: string }[] }) => (options.data ?? []).map((o) => ({ id: o.id, name: o.label }));
  const changed = () => setPage(1);

  return (
    <>
      <PageHeader
        title="Not Reported"
        description="Activities that were due but have no entry. Use this list to follow up with the assigned consultants."
        actions={
          canExport && (
            <Button variant="outline" disabled={exporting.isPending} onClick={() => exporting.mutate()}>
              <Download size={16} aria-hidden /> Export Excel
            </Button>
          )
        }
      />

      <div className="my-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Field label="Business date from" type="date" value={range.from} max={today} onChange={(e) => (setRange({ ...range, from: e.target.value }), changed())} />
        <Field label="Business date to" type="date" value={range.to} max={today} onChange={(e) => (setRange({ ...range, to: e.target.value }), changed())} />
        <Select label="Store" placeholder="All stores" choices={choices(stores)} value={storeId} onChange={(e) => (setStoreId(e.target.value), changed())} />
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
          <Table caption="Not reported" columns={COLUMNS} rows={list.data.data} empty="Everything due in this range has been reported." />
          <Pager page={page} pageSize={list.data.pageSize} total={list.data.total} onChange={setPage} />
        </>
      )}
    </>
  );
}
