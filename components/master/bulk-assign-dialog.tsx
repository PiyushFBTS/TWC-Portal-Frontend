'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { Alert } from '@/components/ui/alert';
import { Spinner } from '@/components/ui/loading';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { SearchSelect } from '@/components/ui/search-select';
import { api } from '@/lib/api';
import { useOptions } from '@/lib/hooks';
import type { AssignmentBulkResult } from '@/lib/shared';
import { cn } from '@/lib/utils';

/** Gives one consultant many stores from the same dates, in one go. */
export function BulkAssignDialog({ today, onClose }: { today: string; onClose: () => void }) {
  const queryClient = useQueryClient();
  const consultants = useOptions('consultants');
  const stores = useOptions('stores');
  const [consultantId, setConsultantId] = useState('');
  const [fromDate, setFromDate] = useState(today);
  const [toDate, setToDate] = useState('');
  const [search, setSearch] = useState('');
  const [picked, setPicked] = useState<number[]>([]);
  const [result, setResult] = useState<AssignmentBulkResult | null>(null);

  const consultantChoices = (consultants.data ?? [])
    .filter((c) => c.isActive)
    .map((c) => ({ value: String(c.id), label: c.label }));
  const activeStores = useMemo(() => (stores.data ?? []).filter((s) => s.isActive), [stores.data]);

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return activeStores;
    return activeStores.filter((s) => s.label.toLowerCase().includes(q) || (s.group ?? '').toLowerCase().includes(q));
  }, [activeStores, search]);

  // Stores grouped by region, so a long list is easy to scan.
  const groups = useMemo(() => {
    const byRegion = new Map<string, typeof shown>();
    for (const s of shown) {
      const region = s.group ?? 'No region';
      byRegion.set(region, [...(byRegion.get(region) ?? []), s]);
    }
    return [...byRegion.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [shown]);

  const datesOk = !!fromDate && (!toDate || toDate >= fromDate);
  const canSave = !!consultantId && picked.length > 0 && datesOk;
  const consultantName = consultantChoices.find((c) => c.value === consultantId)?.label;

  const save = useMutation({
    mutationFn: () =>
      api<AssignmentBulkResult>('/assignments/bulk', {
        method: 'POST',
        body: { consultantId: Number(consultantId), storeIds: picked, fromDate, toDate: toDate || null },
      }),
    onSuccess: async (r) => {
      setResult(r);
      await queryClient.invalidateQueries();
    },
  });

  const toggle = (id: number) => setPicked((current) => (current.includes(id) ? current.filter((x) => x !== id) : [...current, id]));
  const selectShown = () => setPicked((current) => [...new Set([...current, ...shown.map((s) => s.id)])]);

  return (
    <Dialog title="Assign a consultant to many stores" onClose={onClose}>
      {result ? (
        <div className="space-y-4">
          <p role="status" className="text-sm">
            Added {consultantName ?? 'the consultant'} to <span className="font-semibold">{result.created}</span>{' '}
            {result.created === 1 ? 'store' : 'stores'}.
            {result.skipped.length > 0 && ` ${result.skipped.length} ${result.skipped.length === 1 ? 'store was' : 'stores were'} not added:`}
          </p>
          {result.skipped.length > 0 && (
            <ul className="max-h-56 space-y-1 overflow-auto text-sm">
              {result.skipped.map((s) => (
                <li key={s.storeId} className="flex flex-wrap justify-between gap-2 rounded bg-amber-50 px-3 py-1.5">
                  <span>
                    {s.storeCode}
                    {s.storeName ? ` – ${s.storeName}` : ''}
                  </span>
                  <span className="text-slate-600">{s.reason}</span>
                </li>
              ))}
            </ul>
          )}
          <div className="flex justify-end pt-2">
            <Button onClick={onClose}>Done</Button>
          </div>
        </div>
      ) : (
        <form
          className="space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            if (canSave) save.mutate();
          }}
        >
          <SearchSelect
            label="Consultant"
            placeholder="– Choose –"
            options={consultantChoices}
            value={consultantId}
            onChange={setConsultantId}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="From date" type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
            <Field
              label="To date (optional)"
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              error={datesOk ? undefined : 'Must be on or after the from date'}
            />
          </div>
          <p className="-mt-3 text-sm text-slate-600">Leave the end date empty for no end date.</p>

          <fieldset>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <legend className="text-sm font-medium">
                Stores <span className="font-normal text-slate-600">· {picked.length} selected</span>
              </legend>
              <div className="flex gap-3 text-sm">
                <button type="button" onClick={selectShown} disabled={shown.length === 0} className="font-medium text-brand-ink hover:underline disabled:text-slate-400">
                  Select all shown
                </button>
                <button type="button" onClick={() => setPicked([])} disabled={picked.length === 0} className="font-medium text-slate-700 hover:underline disabled:text-slate-400">
                  Clear
                </button>
              </div>
            </div>
            <input
              type="search"
              aria-label="Search stores"
              placeholder="Search by store or region"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="mb-2 h-11 w-full rounded-md border border-slate-300 bg-surface px-3 text-base"
            />
            <div className="max-h-72 overflow-auto rounded-md border border-slate-300">
              {stores.isLoading && (
                <div className="p-3">
                  <Spinner label="Loading stores" />
                </div>
              )}
              {stores.data && groups.length === 0 && <p className="p-3 text-sm text-slate-600">No store matches.</p>}
              {groups.map(([region, list]) => (
                <div key={region}>
                  <p className="sticky top-0 bg-slate-50 px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-slate-600">{region}</p>
                  {list.map((s) => (
                    <label
                      key={s.id}
                      className={cn('flex min-h-11 cursor-pointer items-center gap-3 border-t border-slate-100 px-3 text-sm', picked.includes(s.id) && 'bg-brand/5')}
                    >
                      <input type="checkbox" checked={picked.includes(s.id)} onChange={() => toggle(s.id)} className="size-4 accent-brand" />
                      {s.label}
                    </label>
                  ))}
                </div>
              ))}
            </div>
          </fieldset>

          {save.error && <Alert>{save.error.message}</Alert>}
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={!canSave || save.isPending}>
              {save.isPending ? 'Assigning…' : `Assign to ${picked.length} ${picked.length === 1 ? 'store' : 'stores'}`}
            </Button>
          </div>
        </form>
      )}
    </Dialog>
  );
}
