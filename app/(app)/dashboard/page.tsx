'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { type ReactNode, useState } from 'react';
import { Alert } from '@/components/ui/alert';
import { LoadingPanel, Skeleton } from '@/components/ui/loading';
import { Field } from '@/components/ui/field';
import { Select } from '@/components/ui/inputs';
import { Table, type TableColumn } from '@/components/ui/table';
import { api } from '@/lib/api';
import { useOptions } from '@/lib/hooks';
import { monthLabel, percentText, queryOf } from '@/lib/reports';
import type { DashboardView } from '@/lib/shared';

const thisMonth = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
};

/** Colour for a heatmap cell: how far the store was on that day. */
const heatClass = (pct: number | null) => {
  if (pct === null) return 'bg-slate-100';
  if (pct < 50) return 'bg-red-200';
  if (pct < 90) return 'bg-amber-200';
  return 'bg-emerald-300';
};

function Tile({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-surface p-4">
      <p className="text-sm text-slate-600">{label}</p>
      <p className="mt-1 text-2xl font-semibold">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-lg border border-slate-200 bg-surface p-4">
      <h2 className="mb-3 text-base font-semibold">{title}</h2>
      {children}
    </section>
  );
}

/** Done % by day for this month (solid) against last month (dashed). */
function TrendChart({ data }: { data: DashboardView['trend'] }) {
  const W = 640;
  const H = 200;
  const P = 16;
  const PL = 44; // room for the "100%" labels on the left
  const x = (day: number) => PL + ((day - 1) / Math.max(data.length - 1, 1)) * (W - PL - P);
  const y = (v: number) => H - P - (v / 100) * (H - 2 * P);
  const points = (key: 'current' | 'previous') =>
    data
      .filter((d) => d[key] !== null)
      .map((d) => `${x(d.day)},${y(d[key] as number)}`)
      .join(' ');
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Done percentage by day, this month and last month" className="h-auto w-full">
        {[0, 50, 100].map((v) => (
          <g key={v}>
            <line x1={PL} x2={W - P} y1={y(v)} y2={y(v)} stroke="#e2e8f0" />
            <text x={PL - 6} y={y(v) + 4} textAnchor="end" fontSize="11" fill="#475569">
              {v}%
            </text>
          </g>
        ))}
        <polyline fill="none" stroke="#94a3b8" strokeWidth="2" strokeDasharray="4 4" points={points('previous')} />
        <polyline fill="none" stroke="#0f766e" strokeWidth="2.5" points={points('current')} />
      </svg>
      <figcaption className="mt-2 flex flex-wrap gap-4 text-xs text-slate-600">
        <span>
          <span className="mr-1 inline-block h-0.5 w-4 bg-teal-700 align-middle" aria-hidden /> This month
        </span>
        <span>
          <span className="mr-1 inline-block h-0.5 w-4 border-t-2 border-dashed border-slate-400 align-middle" aria-hidden /> Last month
        </span>
      </figcaption>
    </figure>
  );
}

const CONSULTANT_COLUMNS: TableColumn<DashboardView['consultants'][number]>[] = [
  { header: 'Consultant', cell: (c) => c.name },
  { header: 'Stores', cell: (c) => c.stores },
  { header: 'Expected', cell: (c) => c.expected },
  { header: 'Done', cell: (c) => c.done },
  { header: 'Pending', cell: (c) => c.pending },
  { header: 'Not reported', cell: (c) => c.notReported },
  { header: 'Avg days to resolve', cell: (c) => (c.avgResolutionDays === null ? '–' : c.avgResolutionDays) },
];

export default function DashboardPage() {
  const regions = useOptions('regions');
  const [month, setMonth] = useState(thisMonth);
  const [regionId, setRegionId] = useState('');
  const query = queryOf({ month, regionId });
  const dash = useQuery({
    queryKey: ['dashboard', query],
    queryFn: () => api<DashboardView>(`/reports/dashboard${query}`),
    placeholderData: keepPreviousData,
  });
  const view = dash.data;
  const k = view?.kpis;
  const max = Math.max(1, ...(view?.reasons.map((r) => r.count) ?? [1]));
  const agingMax = Math.max(1, ...(view?.aging.map((b) => b.count) ?? [1]));

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Dashboard</h1>
          <p className="mt-1 text-sm text-slate-600">
            {monthLabel(month)} · done is counted up to today. Not applicable cells are left out.
          </p>
        </div>
        <div className="grid w-full gap-3 sm:w-auto sm:grid-cols-2">
          <Field label="Month" type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
          <Select
            label="Region"
            placeholder="All regions"
            choices={(regions.data ?? []).map((o) => ({ id: o.id, name: o.label }))}
            value={regionId}
            onChange={(e) => setRegionId(e.target.value)}
          />
        </div>
      </div>

      {dash.error && (
        <div className="my-3">
          <Alert>{dash.error.message}</Alert>
        </div>
      )}
      {dash.isLoading && (
        <div className="mt-4 space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-24 rounded-card" />
            ))}
          </div>
          <LoadingPanel rows={4} label="Loading the dashboard" />
        </div>
      )}

      {view && k && (
        <div className="mt-4 space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Tile label="Done this month" value={percentText(k.donePct)} hint={`${k.done} of ${k.expected} expected`} />
            <Tile label="Done today" value={percentText(k.doneTodayPct)} hint={view.today} />
            <Tile label="First time right" value={percentText(k.firstTimeRightPct)} hint="Done on the first report" />
            <Tile label="Not reported" value={String(k.notReported)} hint="Expected, no entry yet" />
            <Tile label="Open pendings" value={String(k.openPending)} hint="All dates, in scope" />
            <Tile label="Average pending age" value={k.avgPendingDays === null ? '–' : `${k.avgPendingDays} days`} />
          </div>

          <Panel title="Done % by day">
            <TrendChart data={view.trend} />
          </Panel>

          <div className="grid gap-4 lg:grid-cols-2">
            <Panel title="Pending reasons (most common first)">
              {view.reasons.length === 0 ? (
                <p className="text-sm text-slate-600">No pendings this month.</p>
              ) : (
                <ul className="space-y-2">
                  {view.reasons.map((r) => (
                    <li key={r.reason} className="text-sm">
                      <div className="flex justify-between gap-2">
                        <span>{r.reason}</span>
                        <span className="whitespace-nowrap text-slate-600">
                          {r.count} · {percentText(r.cumulativePct)}
                        </span>
                      </div>
                      <div className="mt-1 h-2 rounded bg-slate-100" aria-hidden>
                        <div className="h-2 rounded bg-teal-700" style={{ width: `${(r.count / max) * 100}%` }} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>

            <Panel title="Open pendings by age">
              <ul className="space-y-2">
                {view.aging.map((b) => (
                  <li key={b.label} className="text-sm">
                    <div className="flex justify-between">
                      <span>{b.label}</span>
                      <span className="text-slate-600">{b.count}</span>
                    </div>
                    <div className="mt-1 h-2 rounded bg-slate-100" aria-hidden>
                      <div className="h-2 rounded bg-amber-500" style={{ width: `${(b.count / agingMax) * 100}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            </Panel>
          </div>

          <Panel title="Store by day">
            {view.heatmap.stores.length === 0 ? (
              <p className="text-sm text-slate-600">No stores in scope.</p>
            ) : (
              <div className="overflow-x-auto">
                <div
                  role="table"
                  aria-label="Done percentage for each store and day"
                  className="grid gap-0.5 text-xs"
                  style={{ gridTemplateColumns: `96px repeat(${view.heatmap.days}, minmax(20px, 1fr))` }}
                >
                  <div role="row" className="contents">
                    <div role="columnheader" className="font-medium text-slate-600">
                      Store
                    </div>
                    {Array.from({ length: view.heatmap.days }, (_, i) => (
                      <div role="columnheader" key={i} className="text-center text-slate-500">
                        {i + 1}
                      </div>
                    ))}
                  </div>
                  {view.heatmap.stores.map((s) => (
                    <div role="row" key={s.id} className="contents">
                      <div role="rowheader" className="truncate pr-2 font-medium">
                        {s.code}
                      </div>
                      {s.cells.map((pct, i) => (
                        <div
                          role="cell"
                          key={i}
                          title={`${s.code}, day ${i + 1}: ${percentText(pct)}`}
                          className={`h-6 rounded-sm ${heatClass(pct)}`}
                        />
                      ))}
                    </div>
                  ))}
                </div>
                <p className="mt-2 flex flex-wrap gap-4 text-xs text-slate-600">
                  <span>Below 50%</span>
                  <span>50–89%</span>
                  <span>90% and up</span>
                  <span>Nothing expected</span>
                </p>
              </div>
            )}
          </Panel>

          <Panel title="Consultant scorecard">
            <Table caption="Consultant scorecard" columns={CONSULTANT_COLUMNS} rows={view.consultants} empty="No consultants in scope." />
          </Panel>
        </div>
      )}
    </>
  );
}
