'use client';
import { SearchSelect } from '@/components/ui/search-select';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, Plus, Upload } from 'lucide-react';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import type { z } from 'zod';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { PageHeader } from '@/components/ui/page-header';
import { Pager, StatusBadge, Table, type TableColumn } from '@/components/ui/table';
import { api, download } from '@/lib/api';
import { useDebounced } from '@/lib/hooks';
import type { Page } from '@/lib/shared';
import { ImportDialog } from './import-dialog';
import { type FieldSpec, MasterForm } from './master-form';

interface Row {
  id: number;
  isActive?: boolean;
}

interface Props<V extends Row, R> {
  title: string;
  /** One sentence on what this list is for. Shown under the title. */
  description?: string;
  /** Singular, lower case: "store". */
  noun: string;
  /** API path, also used as the export file name. */
  endpoint: string;
  columns: TableColumn<V>[];
  schema: z.ZodType;
  fields: FieldSpec[];
  defaults?: Record<string, unknown>;
  /** The filter beside the search box. The first choice is the default. */
  filter: { label: string; choices: { label: string; query: string }[] };
  /** Excel import and export; says what identifies a row. */
  excel?: { keyLabel: string };
  /** Shown before deactivating. */
  deactivateNote?: string;
  canEdit?: (row: V) => boolean;
  canDeactivate?: (row: V) => boolean;
  rowActions?: (row: V) => ReactNode;
  /** Extra buttons shown before Add, e.g. a bulk action. */
  headerActions?: ReactNode;
  /** Called with the API's answer after adding a record. */
  onAdded?: (result: R) => void;
  /** Used only when adding, instead of fields, schema and endpoint. For forms that create several records at once. */
  add?: { fields: FieldSpec[]; schema: z.ZodType; endpoint: string };
}

export const STATUS_FILTER = {
  label: 'Status',
  choices: [
    { label: 'Active', query: 'isActive=true' },
    { label: 'Inactive', query: 'isActive=false' },
    { label: 'All', query: '' },
  ],
};

type Open<V> = { kind: 'form'; row?: V } | { kind: 'import' } | { kind: 'deactivate'; row: V } | null;

export function MasterPage<V extends Row, R = V>(props: Props<V, R>) {
  const { title, noun, endpoint, columns, schema, fields, defaults, filter, excel, canEdit = () => true, canDeactivate = () => true } = props;
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  // A header search result links here with ?q=CODE, so the list opens already filtered.
  // Checked after each render; only a new URL value is applied, so typing is never overwritten.
  const appliedUrl = useRef<string | null>(null);
  useEffect(() => {
    const current = window.location.search;
    if (current === appliedUrl.current) return;
    appliedUrl.current = current;
    const q = new URLSearchParams(current).get('q');
    if (q !== null) setSearch(q);
  });
  const [filterQuery, setFilterQuery] = useState(filter.choices[0]!.query);
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<Open<V>>(null);
  const settledSearch = useDebounced(search.trim());
  const close = () => setOpen(null);

  const query = `/${endpoint}?page=${page}&search=${encodeURIComponent(settledSearch)}&${filterQuery}`;
  const list = useQuery({ queryKey: [endpoint, query], queryFn: () => api<Page<V>>(query), placeholderData: keepPreviousData });
  const status = useMutation({
    mutationFn: ({ row, isActive }: { row: V; isActive: boolean }) =>
      api(`/${endpoint}/${row.id}/status`, { method: 'PATCH', body: { isActive } }),
    onSuccess: async () => {
      close();
      await queryClient.invalidateQueries();
    },
  });
  const exporting = useMutation({ mutationFn: () => download(`/${endpoint}/export`, `${endpoint}.xlsx`) });
  const problem = list.error ?? exporting.error ?? (open ? null : status.error);

  const tableColumns: TableColumn<V>[] = [...columns];
  if (list.data?.data.some((row) => row.isActive !== undefined)) {
    tableColumns.push({ header: 'Status', cell: (row) => <StatusBadge active={!!row.isActive} /> });
  }
  tableColumns.push({
    header: 'Actions',
    cell: (row) =>
      canEdit(row) && (
        <div className="-my-1.5 flex flex-wrap gap-x-1">
          <Button variant="ghost" className="min-h-9 px-2 text-brand-ink" onClick={() => setOpen({ kind: 'form', row })}>
            Edit
          </Button>
          {row.isActive !== undefined && canDeactivate(row) && (
            <Button
              variant="ghost"
              className="min-h-9 px-2 text-brand-ink"
              onClick={() => {
                status.reset();
                if (row.isActive) setOpen({ kind: 'deactivate', row });
                else status.mutate({ row, isActive: true });
              }}
            >
              {row.isActive ? 'Deactivate' : 'Activate'}
            </Button>
          )}
          {props.rowActions?.(row)}
        </div>
      ),
  });

  return (
    <>
      <PageHeader
        title={title}
        description={props.description}
        actions={
          <>
            {excel && (
              <>
                <Button variant="outline" disabled={exporting.isPending} onClick={() => exporting.mutate()}>
                  <Download size={16} aria-hidden /> Export
                </Button>
                <Button variant="outline" onClick={() => setOpen({ kind: 'import' })}>
                  <Upload size={16} aria-hidden /> Import
                </Button>
              </>
            )}
            {props.headerActions}
            <Button onClick={() => setOpen({ kind: 'form' })}>
              <Plus size={16} aria-hidden /> Add {noun}
            </Button>
          </>
        }
      />

      <div className="my-4 flex flex-wrap gap-3">
        <input
          type="search"
          aria-label={`Search ${title.toLowerCase()}`}
          placeholder="Search"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          className="h-11 w-full rounded-md border border-slate-300 bg-surface px-3 sm:w-72"
        />
        <div className="w-full sm:w-56">
          <SearchSelect
            ariaLabel={filter.label}
            options={filter.choices.map((c) => ({ value: c.query, label: c.label }))}
            value={filterQuery}
            onChange={(next) => {
              setFilterQuery(next);
              setPage(1);
            }}
          />
        </div>
      </div>

      {problem && (
        <div className="mb-3">
          <Alert>{problem.message}</Alert>
        </div>
      )}
      {(list.isLoading || list.data) && (
        <>
          <Table
            caption={title}
            columns={tableColumns}
            rows={list.data?.data ?? []}
            loading={list.isLoading}
            empty={`No ${title.toLowerCase()} found.`}
          />
          {list.data && <Pager page={page} pageSize={list.data.pageSize} total={list.data.total} onChange={setPage} />}
        </>
      )}

      {open?.kind === 'form' && (
        <Dialog title={`${open.row ? 'Edit' : 'Add'} ${noun}`} onClose={close}>
          <MasterForm<R>
            endpoint={!open.row && props.add ? props.add.endpoint : endpoint}
            record={open.row}
            schema={!open.row && props.add ? props.add.schema : schema}
            fields={!open.row && props.add ? props.add.fields : fields}
            defaults={defaults}
            onCancel={close}
            onSaved={(result) => {
              close();
              if (!open.row) props.onAdded?.(result);
            }}
          />
        </Dialog>
      )}
      {open?.kind === 'import' && excel && (
        <ImportDialog title={`Import ${title.toLowerCase()}`} endpoint={endpoint} keyLabel={excel.keyLabel} onClose={close} />
      )}
      {open?.kind === 'deactivate' && (
        <Dialog title={`Deactivate this ${noun}?`} onClose={close}>
          <div className="space-y-4 text-sm">
            {status.error && <Alert>{status.error.message}</Alert>}
            <p>{props.deactivateNote ?? 'It can no longer be chosen for new records. Existing records keep it, and you can activate it again.'}</p>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={close}>
                Cancel
              </Button>
              <Button disabled={status.isPending} onClick={() => status.mutate({ row: open.row, isActive: false })}>
                Deactivate
              </Button>
            </div>
          </div>
        </Dialog>
      )}
    </>
  );
}
