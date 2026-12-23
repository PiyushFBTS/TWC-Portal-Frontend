'use client';

import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import { useState } from 'react';
import { MatrixLegend, MonthlyMatrix } from '@/components/reports/monthly-matrix';
import { Alert } from '@/components/ui/alert';
import { LoadingPanel } from '@/components/ui/loading';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { PageHeader } from '@/components/ui/page-header';
import { Select } from '@/components/ui/inputs';
import { api, download } from '@/lib/api';
import { today as deviceToday } from '@/lib/format';
import { useOptions } from '@/lib/hooks';
import { useMe } from '@/lib/use-me';
import { monthLabel, queryOf } from '@/lib/reports';
import type { MatrixView } from '@/lib/shared';

const EMPTY = { regionId: '', storeId: '', consultantId: '', activityId: '' };

export default function MonthlyReportPage() {
  const [month, setMonth] = useState(() => deviceToday().slice(0, 7));
  const [filters, setFilters] = useState(EMPTY);
  const params = { month, ...filters };
  const query = queryOf(params);
  const matrix = useQuery({
    queryKey: ['monthly-matrix', query],
    queryFn: () => api<MatrixView>(`/reports/monthly-matrix${query}`),
    enabled: month !== '',
    placeholderData: keepPreviousData,
  });
  const canExport = useMe().data?.permissions.includes('reports:export') ?? false;
  const regions = useOptions('regions');
  const stores = useOptions('stores');
  const activities = useOptions('activities');
  const exporting = useMutation({
    mutationFn: (layout: 'classic' | 'flat') =>
      download(`/reports/monthly-matrix/export${queryOf({ ...params, layout })}`, `monthly-${month}-${layout}.xlsx`),
  });
  const set = (name: keyof typeof EMPTY) => (value: string) => setFilters((current) => ({ ...current, [name]: value }));
  const choices = (options: { data?: { id: number; label: string }[] }) => (options.data ?? []).map((o) => ({ id: o.id, name: o.label }));

  return (
    <>
      <PageHeader
        title="Monthly Matrix"
        description="Every store, day by day, for one month. Each day shows its activities. Use the filters to narrow it down."
        actions={
          canExport && (
            <>
              <Button variant="outline" disabled={!month || exporting.isPending} onClick={() => exporting.mutate('classic')}>
                <Download size={16} aria-hidden /> Excel, old layout
              </Button>
              <Button variant="outline" disabled={!month || exporting.isPending} onClick={() => exporting.mutate('flat')}>
                <Download size={16} aria-hidden /> Excel, one row per entry
              </Button>
            </>
          )
        }
      />
      {exporting.error && (
        <div className="mt-3">
          <Alert>{exporting.error.message}</Alert>
        </div>
      )}

      <div className="my-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <Field label="Month" type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
        <Select label="Region" placeholder="All regions" choices={choices(regions)} value={filters.regionId} onChange={(e) => set('regionId')(e.target.value)} />
        <Select label="Store" placeholder="All stores" choices={choices(stores)} value={filters.storeId} onChange={(e) => set('storeId')(e.target.value)} />
        <Select
          label="Consultant"
          placeholder="All consultants"
          hint="Stores this consultant was on during the month."
          choices={matrix.data?.consultants ?? []}
          value={filters.consultantId}
          onChange={(e) => set('consultantId')(e.target.value)}
        />
        <Select label="Activity" placeholder="All activities" choices={choices(activities)} value={filters.activityId} onChange={(e) => set('activityId')(e.target.value)} />
      </div>

      <div className="mb-4">
        <MatrixLegend />
      </div>
      {matrix.error && <Alert>{matrix.error.message}</Alert>}
      {matrix.isLoading && <LoadingPanel rows={8} label="Loading the monthly matrix" />}
      {matrix.data && (
        <>
          <p className="mb-2 text-sm text-slate-600">
            {monthLabel(matrix.data.month)}: {matrix.data.stores.length} {matrix.data.stores.length === 1 ? 'store' : 'stores'}. Days after today are left
            out. Scroll sideways for more days.
          </p>
          <MonthlyMatrix view={matrix.data} />
        </>
      )}
    </>
  );
}
