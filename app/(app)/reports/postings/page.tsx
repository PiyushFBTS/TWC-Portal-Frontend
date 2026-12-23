'use client';

import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import { Download, X } from 'lucide-react';
import { useState } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { PageHeader } from '@/components/ui/page-header';
import { Select } from '@/components/ui/inputs';
import { Pager, Table, type TableColumn } from '@/components/ui/table';
import { api, download } from '@/lib/api';
import { formatDate, formatDateTime, today as deviceToday } from '@/lib/format';
import { useOptions } from '@/lib/hooks';
import { queryOf } from '@/lib/reports';
import type { Page, PostingDetailRow, PostingsSummaryView, PostingUserRow } from '@/lib/shared';
import { useMe } from '@/lib/use-me';

const money = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const nameOf = (user: string | null) => user ?? '(no user sent)';

const ACTIVITIES = [
  { value: 'all', label: 'Sales Post and Physical' },
  { value: 'SALES_POST', label: 'Sales Post' },
  { value: 'PHYSICAL', label: 'Physical' },
];

type UserRow = PostingUserRow & { id: string };

/** Who posted Sales Post and Physical documents, how many stores each covered, and the sales amount. */
export default function PostingsByUserPage() {
  const me = useMe();
  const canExport = me.data?.permissions.includes('reports:export') ?? false;
  const stores = useOptions('stores');
  const today = deviceToday();
  const [range, setRange] = useState({ from: `${today.slice(0, 8)}01`, to: today });
  const [storeId, setStoreId] = useState('');
  const [activity, setActivity] = useState('all');
  const [selected, setSelected] = useState<{ user: string | null } | null>(null);
  const [detailPage, setDetailPage] = useState(1);
  const filters = { ...range, storeId, activity };

  const summary = useQuery({
    queryKey: ['postings-summary', filters],
    queryFn: () => api<PostingsSummaryView>(`/reports/postings${queryOf(filters)}`),
    placeholderData: keepPreviousData,
  });

  // An empty user means "postings with no user sent", so it is added by hand; queryOf would drop it.
  const detailQuery = selected
    ? `${queryOf({ ...filters, page: String(detailPage), pageSize: '25' })}&user=${encodeURIComponent(selected.user ?? '')}`
    : '';
  const details = useQuery({
    enabled: selected !== null,
    queryKey: ['postings-details', filters, selected, detailPage],
    queryFn: () => api<Page<PostingDetailRow>>(`/reports/postings/details${detailQuery}`),
    placeholderData: keepPreviousData,
  });

  const exporting = useMutation({
    mutationFn: () => download(`/reports/postings/export${queryOf(filters)}`, 'postings-by-user.xlsx'),
  });

  const choose = (user: string | null) => {
    setSelected({ user });
    setDetailPage(1);
  };
  const changed = () => {
    setDetailPage(1);
  };

  const rows: UserRow[] = (summary.data?.rows ?? []).map((r) => ({ ...r, id: r.user ?? '__none__' }));
  const totals = summary.data?.totals;

  const USER_COLUMNS: TableColumn<UserRow>[] = [
    {
      header: 'User',
      cell: (r) => (
        <button
          type="button"
          onClick={() => choose(r.user)}
          aria-pressed={selected?.user === r.user && selected !== null}
          className="whitespace-nowrap rounded font-medium text-brand-ink underline-offset-2 hover:underline"
        >
          {nameOf(r.user)}
        </button>
      ),
    },
    { header: 'Stores', cell: (r) => r.stores },
    { header: 'Sales documents', cell: (r) => r.salesDocs },
    { header: 'Sales stores', cell: (r) => r.salesStores },
    { header: 'Sales amount', cell: (r) => <span className="tabular-nums">{money.format(Number(r.salesAmount))}</span> },
    { header: 'Physical documents', cell: (r) => r.physicalDocs },
    { header: 'Physical stores', cell: (r) => r.physicalStores },
    { header: 'Last posted', cell: (r) => <span className="whitespace-nowrap">{formatDateTime(r.lastPostedAt)}</span> },
  ];

  const DETAIL_COLUMNS: TableColumn<PostingDetailRow>[] = [
    { header: 'Business date', cell: (r) => <span className="whitespace-nowrap">{formatDate(r.businessDate)}</span> },
    { header: 'Store', cell: (r) => <span className="whitespace-nowrap">{r.storeCode} · {r.storeName}</span> },
    { header: 'Activity', cell: (r) => r.activityName },
    { header: 'Document no.', cell: (r) => <span className="font-mono text-xs">{r.docNo}</span> },
    { header: 'Amount', cell: (r) => (r.amount === null ? <span className="text-slate-500">–</span> : <span className="tabular-nums">{money.format(Number(r.amount))}</span>) },
    { header: 'Posted at', cell: (r) => <span className="whitespace-nowrap">{formatDateTime(r.postedAt)}</span> },
  ];

  const error = summary.error ?? exporting.error;

  return (
    <>
      <PageHeader
        title="Postings by User"
        description="Who posted Sales Post and Physical documents from the store system, how many stores each one covered, and the sales amount. Select a user to see their documents."
        actions={
          canExport && (
            <Button variant="outline" disabled={exporting.isPending} onClick={() => exporting.mutate()}>
              <Download size={16} aria-hidden /> Export Excel
            </Button>
          )
        }
      />

      <div className="my-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <Field label="Business date from" type="date" value={range.from} max={today} onChange={(e) => (setRange({ ...range, from: e.target.value }), changed())} />
        <Field label="Business date to" type="date" value={range.to} max={today} onChange={(e) => (setRange({ ...range, to: e.target.value }), changed())} />
        <Select label="Store" placeholder="All stores" choices={(stores.data ?? []).map((o) => ({ id: o.id, name: o.label }))} value={storeId} onChange={(e) => (setStoreId(e.target.value), changed())} />
        <label className="grid gap-1.5 text-sm font-medium">
          Activity
          <select
            value={activity}
            onChange={(e) => (setActivity(e.target.value), changed())}
            className="min-h-11 w-full rounded-md border border-slate-300 bg-surface px-3 text-base font-normal focus-visible:outline-2 focus-visible:outline-brand/40"
          >
            {ACTIVITIES.map((a) => (
              <option key={a.value} value={a.value}>
                {a.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {error && (
        <div className="mb-3">
          <Alert>{error.message}</Alert>
        </div>
      )}

      {totals && (
        <dl className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Stat label="Documents" value={String(totals.salesDocs + totals.physicalDocs)} hint={`${totals.salesDocs} sales · ${totals.physicalDocs} physical`} />
          <Stat label="Stores covered" value={String(totals.stores)} hint="Stores with at least one posting" />
          <Stat label="Sales amount" value={money.format(Number(totals.salesAmount))} hint={`${totals.salesStores} stores with sales`} />
          <Stat label="Users" value={String(rows.length)} hint="Includes postings with no user sent" />
        </dl>
      )}

      {summary.isLoading && (
        <p role="status" className="text-sm text-slate-600">
          Loading…
        </p>
      )}
      {summary.data && (
        <Table caption="Postings by user" columns={USER_COLUMNS} rows={rows} empty="No postings in this range for the stores you can see." />
      )}

      {selected !== null && (
        <section aria-labelledby="postings-detail-title" className="mt-8">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h2 id="postings-detail-title" className="text-lg font-semibold text-slate-900">
              Documents posted by {nameOf(selected.user)}
            </h2>
            <Button variant="ghost" onClick={() => setSelected(null)}>
              <X size={16} aria-hidden /> Close
            </Button>
          </div>
          {details.error && (
            <div className="mb-3">
              <Alert>{details.error.message}</Alert>
            </div>
          )}
          {details.isLoading && (
            <p role="status" className="text-sm text-slate-600">
              Loading…
            </p>
          )}
          {details.data && (
            <>
              <Table caption={`Documents posted by ${nameOf(selected.user)}`} columns={DETAIL_COLUMNS} rows={details.data.data} empty="No documents for this user in this range." />
              <Pager page={detailPage} pageSize={details.data.pageSize} total={details.data.total} onChange={setDetailPage} />
            </>
          )}
        </section>
      )}
    </>
  );
}

function Stat({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-surface p-4 shadow-sm">
      <dt className="text-sm text-slate-600">{label}</dt>
      <dd className="mt-1 text-2xl font-semibold tabular-nums text-slate-900">{value}</dd>
      <dd className="mt-1 text-xs text-slate-500">{hint}</dd>
    </div>
  );
}
