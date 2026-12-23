'use client';

import { useState } from 'react';
import { chipOf, percentText } from '@/lib/reports';
import type { MatrixView } from '@/lib/shared';
import { cn } from '@/lib/utils';

/** Height of one store row in pixels. The table rows use it to skip what is off screen. */
const ROW = 52;
const VIEWPORT = 560;
/** Extra rows drawn above and below the visible part, so scrolling never shows a gap. */
const OVERSCAN = 6;
/** Widths of the two sticky columns on the left, in pixels. Set inline so table layout cannot shrink them. */
const CODE_W = 96;
const NAME_W = 192;
const codeCell = { width: CODE_W, minWidth: CODE_W, maxWidth: CODE_W, left: 0 } as const;
const nameCell = { width: NAME_W, minWidth: NAME_W, maxWidth: NAME_W, left: CODE_W } as const;

const HEAD = 'bg-slate-50 px-1 py-1.5 text-center font-medium text-slate-700';
const TONE = {
  done: 'bg-emerald-600 text-white',
  resolved: 'bg-amber-200 text-amber-950',
  pending: 'bg-red-600 text-white',
  na: 'bg-slate-400 text-white',
  missing: 'border-2 border-red-600 bg-surface',
} as const;

function Chip({ cell }: { cell: MatrixView['stores'][number]['cells'][string] | undefined }) {
  const chip = chipOf(cell);
  if (!chip) return null;
  return (
    <span
      title={chip.title}
      aria-label={chip.title}
      className={cn('inline-flex h-7 min-w-9 items-center justify-center rounded px-1 text-[11px] font-semibold', TONE[chip.tone])}
    >
      {chip.text}
    </span>
  );
}

/** Stores down the side, days across the top, one column per activity under each day. */
export function MonthlyMatrix({ view }: { view: MatrixView }) {
  const [top, setTop] = useState(0);
  if (view.stores.length === 0) {
    return <p className="rounded-lg border border-slate-200 bg-surface p-6 text-center text-sm text-slate-600">No stores match these filters.</p>;
  }

  const acts = view.activities;
  const dayNumbers = Array.from({ length: view.days }, (_, i) => i + 1);
  const columns = acts.length * view.days + 5;
  const first = Math.max(0, Math.floor(top / ROW) - OVERSCAN);
  const last = Math.min(view.stores.length, Math.ceil((top + VIEWPORT) / ROW) + OVERSCAN);

  return (
    <div className="rounded-lg border border-slate-200 bg-surface">
      <div className="overflow-auto" style={{ maxHeight: VIEWPORT }} onScroll={(e) => setTop(e.currentTarget.scrollTop)}>
        <table className="border-separate border-spacing-0 text-xs">
          <caption className="sr-only">Monthly matrix of activities by store and day</caption>
          <thead className="sticky top-0 z-20">
            <tr>
              <th scope="col" rowSpan={2} style={codeCell} className={cn(HEAD, 'sticky z-30 text-left')}>
                Code
              </th>
              <th scope="col" rowSpan={2} style={nameCell} className={cn(HEAD, 'sticky z-30 text-left')}>
                Store
              </th>
              {dayNumbers.map((d) => (
                <th key={d} scope="colgroup" colSpan={acts.length} className={cn(HEAD, 'border-l-2 border-slate-300')}>
                  {String(d).padStart(2, '0')}
                </th>
              ))}
              <th scope="col" rowSpan={2} className={cn(HEAD, 'border-l-2 border-slate-300')}>
                Done
              </th>
              <th scope="col" rowSpan={2} className={HEAD}>
                Pending
              </th>
              <th scope="col" rowSpan={2} className={HEAD}>
                Not reported
              </th>
            </tr>
            <tr>
              {dayNumbers.flatMap((d) =>
                acts.map((a, i) => (
                  <th
                    key={`${d}-${a.id}`}
                    scope="col"
                    title={a.name}
                    className={cn(HEAD, 'w-16 font-normal', i === 0 && 'border-l-2 border-slate-300')}
                  >
                    <div className="w-16 truncate">{a.name}</div>
                  </th>
                )),
              )}
            </tr>
          </thead>
          <tbody>
            {first > 0 && (
              <tr style={{ height: first * ROW }}>
                <td colSpan={columns} />
              </tr>
            )}
            {view.stores.slice(first, last).map((store) => (
              <tr key={store.id} style={{ height: ROW }} className="hover:bg-slate-50">
                <td style={codeCell} className="sticky z-10 truncate bg-surface px-2 font-medium">{store.code}</td>
                <td style={nameCell} className="sticky z-10 truncate bg-surface px-2" title={store.name}>
                  {store.name}
                </td>
                {dayNumbers.flatMap((d) =>
                  acts.map((a, i) => (
                    <td key={`${d}-${a.id}`} className={cn('px-0.5 text-center', i === 0 && 'border-l-2 border-slate-200')}>
                      <Chip cell={store.cells[`${d}|${a.id}`]} />
                    </td>
                  )),
                )}
                <td className="border-l-2 border-slate-300 px-2 text-right tabular-nums">{percentText(store.summary.donePct)}</td>
                <td className="px-2 text-right tabular-nums">{store.summary.pending}</td>
                <td className="px-2 text-right tabular-nums">{store.summary.notReported}</td>
              </tr>
            ))}
            {last < view.stores.length && (
              <tr style={{ height: (view.stores.length - last) * ROW }}>
                <td colSpan={columns} />
              </tr>
            )}
          </tbody>
          <tfoot className="sticky bottom-0 z-20 bg-slate-50 font-medium">
            <tr>
              <th scope="row" colSpan={2} className="sticky left-0 z-30 bg-slate-50 px-2 py-1.5 text-left">
                All stores, % done
              </th>
              {dayNumbers.flatMap((d) =>
                acts.map((a, i) => (
                  <td key={`${d}-${a.id}`} className={cn('px-0.5 py-1.5 text-center tabular-nums', i === 0 && 'border-l-2 border-slate-300')}>
                    {percentText(view.daySummary[String(d)]?.[a.id] ?? null)}
                  </td>
                )),
              )}
              <td colSpan={3} />
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}

/** Explains the colours. Shown above the matrix. */
export function MatrixLegend() {
  const items: { label: string; chip: { text: string; tone: keyof typeof TONE } }[] = [
    { label: 'Done (initials of who did it)', chip: { text: 'AK', tone: 'done' } },
    { label: 'Resolved, with days taken', chip: { text: 'R+3', tone: 'resolved' } },
    { label: 'Still pending', chip: { text: 'P', tone: 'pending' } },
    { label: 'Not applicable', chip: { text: 'NA', tone: 'na' } },
    { label: 'Due but not reported', chip: { text: '', tone: 'missing' } },
  ];
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-700" aria-label="Legend">
      {items.map(({ label, chip }) => (
        <li key={label} className="flex items-center gap-2">
          <span className={cn('inline-flex h-6 min-w-8 items-center justify-center rounded px-1 text-[11px] font-semibold', TONE[chip.tone])}>
            {chip.text}
          </span>
          {label}
        </li>
      ))}
      <li className="flex items-center gap-2">
        <span className="inline-flex h-6 min-w-8 items-center justify-center text-slate-300">–</span>
        Not due that day
      </li>
    </ul>
  );
}
