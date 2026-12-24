'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Alert } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/loading';
import { Field } from '@/components/ui/field';
import { PageHeader } from '@/components/ui/page-header';
import { SearchSelect } from '@/components/ui/search-select';
import { Pager, Table, type TableColumn } from '@/components/ui/table';
import { api } from '@/lib/api';
import { formatDate, formatDateTime } from '@/lib/format';
import { useDebounced } from '@/lib/hooks';
import {
  type PostingCallPage, type PostingCallView, type PostingLogPage, type PostingLogView, type PostingOutcome, POSTING_OUTCOMES,
} from '@/lib/shared';

type View = 'documents' | 'calls';
type PostingKind = 'SALES_POST' | 'PHYSICAL';

const OUTCOME_LABEL: Record<PostingOutcome, string> = { saved: 'Saved', updated: 'Updated', rejected: 'Rejected' };
const OUTCOME_STYLE: Record<PostingOutcome, string> = {
  saved: 'bg-success-soft text-success',
  updated: 'bg-info-soft text-info',
  rejected: 'bg-danger-soft text-danger',
};
const KIND_LABEL: Record<PostingLogView['kind'], string> = { SALES_POST: 'Sales post', PHYSICAL: 'Physical' };
const ENDPOINT_LABEL: Record<PostingCallView['endpoint'], string> = { 'sales-postings': 'Sales postings', 'physical-postings': 'Physical postings' };

const DOCUMENT_COLUMNS: TableColumn<PostingLogView>[] = [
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

/** 2xx is accepted; other codes are shown with the code so a store system's failures are easy to spot. */
function statusBadge(code: number) {
  const style = code < 300 ? 'bg-success-soft text-success' : code < 500 ? 'bg-warning-soft text-warning' : 'bg-danger-soft text-danger';
  const label = code < 300 ? 'Accepted' : code < 500 ? 'Rejected' : 'Server error';
  return (
    <span className={`inline-flex whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${style}`}>
      {code} · {label}
    </span>
  );
}

const CALL_COLUMNS: TableColumn<PostingCallView>[] = [
  { header: 'Received', cell: (r) => <span className="whitespace-nowrap">{formatDateTime(r.receivedAt)}</span> },
  {
    header: 'Endpoint',
    cell: (r) => (
      <div>
        <p>{ENDPOINT_LABEL[r.endpoint]}</p>
        <p className="font-mono text-xs text-slate-500">/{r.endpoint}</p>
      </div>
    ),
  },
  { header: 'Status', cell: (r) => statusBadge(r.httpStatus) },
  { header: 'Documents', cell: (r) => <span className="tabular-nums">{r.batchSize}</span> },
  { header: 'Saved', cell: (r) => <span className="tabular-nums">{r.saved}</span> },
  { header: 'Updated', cell: (r) => <span className="tabular-nums">{r.updated}</span> },
  { header: 'Rejected', cell: (r) => <span className="tabular-nums">{r.rejected}</span> },
  { header: 'Time', cell: (r) => <span className="tabular-nums">{r.durationMs} ms</span> },
  { header: 'From', cell: (r) => <span title={r.userAgent ?? undefined} className="font-mono text-xs">{r.ip ?? '–'}</span> },
  { header: 'Error', cell: (r) => (r.errorMessage ? <span className="block max-w-xs text-xs text-slate-600">{r.errorMessage}</span> : '–') },
];

const tile = 'rounded-card border border-slate-200 bg-surface p-4 shadow-card';

function DocumentsView({ fixedKind }: { fixedKind?: PostingKind }) {
  const [search, setSearch] = useState('');
  const [outcome, setOutcome] = useState<'' | PostingOutcome>('');
  const [pickedKind, setKind] = useState('');
  const kind = fixedKind ?? pickedKind;
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const settledSearch = useDebounced(search.trim());

  const params = new URLSearchParams({ page: String(page) });
  if (from) params.set('from', from);
  if (to) params.set('to', to);
  if (outcome) params.set('outcome', outcome);
  if (kind) params.set('kind', kind);
  if (settledSearch) params.set('search', settledSearch);
  const query = `/posting-log?${params}`;
  const log = useQuery({ queryKey: ['posting-log', query], queryFn: () => api<PostingLogPage>(query), placeholderData: keepPreviousData });
  const counts = log.data?.counts;
  // A screen for one type does not need a Type column, and physical documents have no amount.
  const columns = fixedKind
    ? DOCUMENT_COLUMNS.filter((c) => c.header !== 'Type' && !(fixedKind === 'PHYSICAL' && c.header === 'Amount'))
    : DOCUMENT_COLUMNS;

  return (
    <>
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
            className={`${tile} text-left transition-colors hover:bg-slate-50 ${outcome === o ? 'border-brand' : ''}`}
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
        {!fixedKind && (
          <div className="w-full sm:w-48">
            <SearchSelect
              ariaLabel="Type"
              options={[
                { value: '', label: 'Sales and physical' },
                { value: 'SALES_POST', label: 'Sales post only' },
                { value: 'PHYSICAL', label: 'Physical only' },
              ]}
              value={kind}
              onChange={(next) => {
                setKind(next);
                setPage(1);
              }}
            />
          </div>
        )}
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
        <DateRange from={from} to={to} onFrom={(v) => { setFrom(v); setPage(1); }} onTo={(v) => { setTo(v); setPage(1); }} />
      </div>

      {log.error && (
        <div className="mb-3">
          <Alert>{log.error.message}</Alert>
        </div>
      )}
      {(log.isLoading || log.data) && (
        <>
          <Table caption="Posting log" columns={columns} rows={log.data?.data ?? []} loading={log.isLoading} empty="No documents match these filters." />
          {log.data && <Pager page={page} pageSize={log.data.pageSize} total={log.data.total} onChange={setPage} />}
        </>
      )}
    </>
  );
}

function CallsView({ fixedKind }: { fixedKind?: PostingKind }) {
  const [pickedKind, setKind] = useState('');
  const kind = fixedKind ?? pickedKind;
  const [status, setStatus] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);

  const params = new URLSearchParams({ page: String(page) });
  if (from) params.set('from', from);
  if (to) params.set('to', to);
  if (kind) params.set('kind', kind);
  if (status) params.set('status', status);
  const query = `/posting-log/calls?${params}`;
  const calls = useQuery({ queryKey: ['posting-calls', query], queryFn: () => api<PostingCallPage>(query), placeholderData: keepPreviousData });
  const counts = calls.data?.counts;
  const totals: [string, number | undefined][] = [
    ['Calls', counts?.calls],
    ['Failed calls', counts?.failed],
    ['Documents saved or updated', counts ? counts.saved + counts.updated : undefined],
    ['Documents rejected', counts?.rejected],
  ];

  return (
    <>
      <div className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {totals.map(([label, value]) => (
          <div key={label} className={tile}>
            <p className="text-sm text-slate-600">{label}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">{value ?? <Skeleton className="h-7 w-12" />}</p>
          </div>
        ))}
      </div>

      <div className="mb-4 flex flex-wrap items-end gap-3">
        {!fixedKind && (
          <div className="w-full sm:w-56">
            <SearchSelect
              ariaLabel="Endpoint"
              options={[
                { value: '', label: 'Sales and physical' },
                { value: 'SALES_POST', label: 'Sales postings' },
                { value: 'PHYSICAL', label: 'Physical postings' },
              ]}
              value={kind}
              onChange={(next) => {
                setKind(next);
                setPage(1);
              }}
            />
          </div>
        )}
        <div className="w-full sm:w-56">
          <SearchSelect
            ariaLabel="Status"
            options={[
              { value: '', label: 'All calls' },
              { value: 'ok', label: 'Accepted only' },
              { value: 'failed', label: 'Failed only' },
            ]}
            value={status}
            onChange={(next) => {
              setStatus(next);
              setPage(1);
            }}
          />
        </div>
        <DateRange from={from} to={to} onFrom={(v) => { setFrom(v); setPage(1); }} onTo={(v) => { setTo(v); setPage(1); }} />
      </div>

      {calls.error && (
        <div className="mb-3">
          <Alert>{calls.error.message}</Alert>
        </div>
      )}
      {(calls.isLoading || calls.data) && (
        <>
          <Table caption="Posting API calls" columns={CALL_COLUMNS} rows={calls.data?.data ?? []} loading={calls.isLoading} empty="No calls match these filters." />
          {calls.data && <Pager page={page} pageSize={calls.data.pageSize} total={calls.data.total} onChange={setPage} />}
        </>
      )}
    </>
  );
}

function DateRange({ from, to, onFrom, onTo }: { from: string; to: string; onFrom: (v: string) => void; onTo: (v: string) => void }) {
  return (
    <>
      <div className="w-40">
        <Field label="From" type="date" value={from} onChange={(e) => onFrom(e.target.value)} />
      </div>
      <div className="w-40">
        <Field label="To" type="date" value={to} onChange={(e) => onTo(e.target.value)} />
      </div>
    </>
  );
}

/**
 * The posting log: documents and API calls. Leave `kind` out to see both sales and physical postings,
 * or pass one to make the screen show only that kind.
 */
export function PostingLogScreen({ kind, title, documentsText, callsText }: { kind?: PostingKind; title: string; documentsText: string; callsText: string }) {
  const [view, setView] = useState<View>('documents');
  const tabs: { id: View; label: string }[] = [
    { id: 'documents', label: 'Documents' },
    { id: 'calls', label: 'API calls' },
  ];

  return (
    <>
      <PageHeader title={title} description={view === 'documents' ? documentsText : callsText} />

      <div role="group" aria-label="View" className="mb-4 inline-flex w-fit rounded-lg bg-slate-100 p-1">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            aria-pressed={view === tab.id}
            onClick={() => setView(tab.id)}
            className={`min-h-9 rounded-md px-4 text-sm font-medium transition-colors ${
              view === tab.id ? 'bg-surface text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {view === 'documents' ? <DocumentsView fixedKind={kind} /> : <CallsView fixedKind={kind} />}
    </>
  );
}
