'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Alert } from '@/components/ui/alert';
import { Spinner } from '@/components/ui/loading';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { api } from '@/lib/api';
import type { ImportResult } from '@/lib/shared';

const MAX_SHOWN = 100;

/** Choose a file, check it without saving, then import it. */
export function ImportDialog({ title, endpoint, keyLabel, onClose }: { title: string; endpoint: string; keyLabel: string; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const run = useMutation({
    mutationFn: ({ file, save }: { file: File; save: boolean }) => {
      const body = new FormData();
      body.append('file', file);
      return api<ImportResult>(`/${endpoint}/import?save=${save}`, { method: 'POST', body });
    },
    onSuccess: (result) => (result.saved ? queryClient.invalidateQueries() : undefined),
  });
  const result = run.data;
  const changes = result ? result.created + result.updated : 0;

  return (
    <Dialog title={title} onClose={onClose}>
      <div className="space-y-4 text-sm">
        {!result?.saved && (
          <>
            <ul className="list-disc space-y-1 pl-5 text-slate-700">
              <li>Use Export first to get a file with the right headings.</li>
              <li>Rows are matched by {keyLabel}: a match is updated, anything else is added.</li>
              <li>A column you remove is left unchanged. A cell you empty is cleared.</li>
            </ul>
            <label className="block font-medium">
              Excel file (.xlsx)
              <input
                type="file"
                accept=".xlsx"
                className="mt-1.5 block w-full rounded-md border border-slate-300 text-sm font-normal file:mr-3 file:h-11 file:border-0 file:bg-slate-100 file:px-4"
                onChange={(e) => {
                  const chosen = e.target.files?.[0] ?? null;
                  setFile(chosen);
                  run.reset();
                  if (chosen) run.mutate({ file: chosen, save: false });
                }}
              />
            </label>
          </>
        )}
        {run.isPending && <Spinner text={run.variables.save ? 'Importing…' : 'Checking the file…'} />}
        {run.error && <Alert>{run.error.message}</Alert>}
        {result && result.errors.length > 0 && (
          <div>
            <Alert>
              {result.errors.length} {result.errors.length === 1 ? 'problem' : 'problems'} found. Nothing was saved. Fix the file and choose it again.
            </Alert>
            <ul className="mt-2 max-h-56 divide-y divide-slate-100 overflow-y-auto rounded-md border border-slate-200">
              {result.errors.slice(0, MAX_SHOWN).map((e, i) => (
                <li key={i} className="px-3 py-2">
                  <span className="font-medium">
                    Row {e.row}
                    {e.column && `, ${e.column}`}:
                  </span>{' '}
                  {e.message}
                </li>
              ))}
              {result.errors.length > MAX_SHOWN && <li className="px-3 py-2">…and {result.errors.length - MAX_SHOWN} more.</li>}
            </ul>
          </div>
        )}
        {result && result.errors.length === 0 && (
          <p role="status" className="rounded-md bg-brand-soft px-3 py-2 text-brand-ink">
            {result.saved ? 'Import finished' : 'The file is fine'}: {result.created} new, {result.updated} updated, {result.unchanged} unchanged.
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button variant={result?.saved ? 'primary' : 'outline'} onClick={onClose}>
            {result?.saved ? 'Done' : 'Cancel'}
          </Button>
          {!result?.saved && (
            <Button
              disabled={!file || run.isPending || !result || result.errors.length > 0 || changes === 0}
              onClick={() => file && run.mutate({ file, save: true })}
            >
              {changes > 0 ? `Import ${changes} ${changes === 1 ? 'row' : 'rows'}` : 'Import'}
            </Button>
          )}
        </div>
      </div>
    </Dialog>
  );
}
