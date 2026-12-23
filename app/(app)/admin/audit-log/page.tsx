'use client';
import { SearchSelect } from '@/components/ui/search-select';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { ChangeList } from '@/components/change-list';
import { Alert } from '@/components/ui/alert';
import { PageHeader } from '@/components/ui/page-header';
import { Pager, Table } from '@/components/ui/table';
import { api } from '@/lib/api';
import { recordName } from '@/lib/audit';
import { formatDateTime, sentence } from '@/lib/format';
import type { AuditRow, Page } from '@/lib/shared';

const ENTITIES: Record<string, string> = {
  Store: 'Store', Region: 'Region', Consultant: 'Consultant', Activity: 'Activity', PendingReason: 'Pending reason',
  Assignment: 'Assignment', User: 'User', Entry: 'Entry', Setting: 'Setting', Period: 'Month',
};
const control = 'mt-1 block h-11 rounded-md border border-slate-300 bg-surface px-3 text-sm font-normal';

export default function AuditLogPage() {
  const [filters, setFilters] = useState({ entity: '', from: '', to: '' });
  const [page, setPage] = useState(1);
  const params = new URLSearchParams({ page: String(page), ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v)) });
  const query = `/audit-log?${params}`;
  const list = useQuery({ queryKey: ['audit-log', query], queryFn: () => api<Page<AuditRow>>(query), placeholderData: keepPreviousData });
  const set = (name: keyof typeof filters) => (event: { target: { value: string } }) => {
    setFilters({ ...filters, [name]: event.target.value });
    setPage(1);
  };

  return (
    <>
      <PageHeader title="Audit log" description="Every change made in the portal, who made it and what changed." />
      <div className="my-4 flex flex-wrap gap-3 text-sm font-medium">
        <div className="min-w-56">
          <SearchSelect
            label="Record type"
            placeholder="All"
            options={Object.entries(ENTITIES).map(([value, label]) => ({ value, label }))}
            value={filters.entity}
            onChange={(entity) => set('entity')({ target: { value: entity } })}
          />
        </div>
        <label>
          From
          <input type="date" value={filters.from} onChange={set('from')} className={control} />
        </label>
        <label>
          To
          <input type="date" value={filters.to} onChange={set('to')} className={control} />
        </label>
      </div>
      {list.error && <Alert>{list.error.message}</Alert>}
      {(list.isLoading || list.data) && (
        <>
          <Table
            caption="Audit log"
            rows={list.data?.data ?? []}
            loading={list.isLoading}
            empty="No entries found."
            columns={[
              { header: 'When', cell: (r) => <span className="whitespace-nowrap">{formatDateTime(r.createdAt)}</span> },
              { header: 'Who', cell: (r) => r.user?.name ?? '–' },
              { header: 'Action', cell: (r) => sentence(r.action) },
              { header: 'Record', cell: (r) => [ENTITIES[r.entity] ?? r.entity, recordName(r.newData), r.entityId && `#${r.entityId}`].filter(Boolean).join(' ') },
              { header: 'Changes', cell: (r) => <ChangeList oldData={r.oldData} newData={r.newData} /> },
            ]}
          />
          {list.data && <Pager page={page} pageSize={list.data.pageSize} total={list.data.total} onChange={setPage} />}
        </>
      )}
    </>
  );
}
