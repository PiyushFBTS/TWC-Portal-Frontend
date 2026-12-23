'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Alert } from '@/components/ui/alert';
import { Field } from '@/components/ui/field';
import { PageHeader } from '@/components/ui/page-header';
import { SearchSelect } from '@/components/ui/search-select';
import { Skeleton } from '@/components/ui/loading';
import { Pager, Table, type TableColumn } from '@/components/ui/table';
import { api } from '@/lib/api';
import { formatDate, formatDateTime } from '@/lib/format';
import { useDebounced } from '@/lib/hooks';
import { type PostingLogPage, type PostingLogView, type PostingOutcome, POSTING_OUTCOMES } from '@/lib/shared';

const OUTCOME_LABEL: Record<PostingOutcome, string> = { saved: 'Saved', updated: 'Updated', rejected: 'Rejected' };
const OUTCOME_STYLE: Record<PostingOutcome, string> = {
  saved: 'bg-success-soft text-success',
  updated: 'bg-info-soft text-info',
  rejected: 'bg-danger-soft text-danger',
};
const KIND_LABEL: Record<PostingLogView['kind'], string> = { SALES_POST: 'Sales post', PHYSICAL: 'Physical' };

const COLUMNS: TableColumn<PostingLogView>[] = [
  { header: 'Received', cell: (r) => <span className="whitespace-nowrap">{formatDateTime(r.receivedAt)}</span> },
  { header: 'Store', cell: (r) => r.storeCode ?? '–' },
  { header: 'Business date', cell: (r) => <span className="whitespace-nowrap">{formatDate(r.businessDate)}</span> },
  { header: 'Document no.', cell: (r) => <span className="font-mono text-sm">{r.docNo ?? '–'}</span> },
  { header: 'Type', cell: (r) => KIND_LABEL[r.kind] },
  { header: 'Amount', cell: (r) => <span className="tabular-nums">{r.amount ?? '–'}</span> },
  { header: 'Posted by', cell: (r) => r.postedBy ?? '–' },
  { header: 'From', cell: (r) => <span title={r.userAgent ?? undefined} className="font-mono text-xs">{r.ip ?? '–'}</span> },
  {
    header: 'Result',
    cell: (r) => (
      <div>
        <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${OUTCOME_STYLE[r.outcome]}`}>{OUTCOME_LABEL[r.outcome]}</span>
        {r.reason && <p className="mt-1 max-w-xs text-xs text-slate-600">{r.reason}</p>}
      </div>
    ),
  },
];

export default function PostingLogPage() {
  const [search, setSearch] = useState('');
  const [outcome, setOutcome] = useState<'' | PostingOutcome>('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const settledSearch = useDebounced(search.trim());

  const params = new URLSearchParams({ page: String(page) });
  if (from) params.set('from', from);
  if (to) params.set('to', to);
  if (outcome) params.set('outcome', outcome);
  if (settledSearch) params.set('search', settledSearch);
  const query = `/posting-log?${params}`;
  const log = useQuery({ queryKey: ['posting-log', query], queryFn: () => api<PostingLogPage>(query), placeholderData: keepPreviousData });
  const counts = log.data?.counts;

  return (
    <>
      <PageHeader
        title="Posting log"
        description="Every document the store systems sent, with its store, date and result. A rejected document shows why it was not saved."
      />

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        {POSTING_OUTCOMES.map((o) => (
          <button
            key={o}
            type="button"
            aria-pressed={outcome === o}
            onClick={() => {
              setOutcome(outcome === o ? '' : o);
              setPage(1);
            }}
            className={`rounded-card border bg-surface p-4 text-left shadow-card transition-colors hover:bg-slate-50 ${
              outcome === o ? 'border-brand' : 'border-slate-200'
            }`}
          >
            <p className="text-sm text-slate-600">{OUTCOME_LABEL[o]}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">{counts ? counts[o] : <Skeleton className="h-7 w-12" />}</p>
          </button>
        ))}
      </div>

      <div className="mb-4 flex flex-wrap items-end gap-3">
        <input
          type="search"
          aria-label="Search document or store number"
          placeholder="Document or store number"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          className="h-11 w-full rounded-md border border-slate-300 bg-surface px-3 sm:w-72"
        />
        <div className="w-full sm:w-56">
          <SearchSelect
            ariaLabel="Result"
            options={[{ value: '', label: 'All results' }, ...POSTING_OUTCOMES.map((o) => ({ value: o, label: OUTCOME_LABEL[o] }))]}
            value={outcome}
            onChange={(next) => {
              setOutcome(next as '' | PostingOutcome);
              setPage(1);
            }}
          />
        </div>
        <div className="w-40">
          <Field
            label="From"
            type="date"
            value={from}
            onChange={(e) => {
              setFrom(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <div className="w-40">
          <Field
            label="To"
            type="date"
            value={to}
            onChange={(e) => {
              setTo(e.target.value);
              setPage(1);
            }}
          />
        </div>
      </div>

      {log.error && (
        <div className="mb-3">
          <Alert>{log.error.message}</Alert>
        </div>
      )}
      {(log.isLoading || log.data) && (
        <>
          <Table
            caption="Posting log"
            columns={COLUMNS}
            rows={log.data?.data ?? []}
            loading={log.isLoading}
            empty="No documents match these filters."
          />
          {log.data && <Pager page={page} pageSize={log.data.pageSize} total={log.data.total} onChange={setPage} />}
        </>
      )}
    </>
  );
}
