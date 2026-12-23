'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { type FormEvent, useState } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Select, TextArea } from '@/components/ui/inputs';
import { api, ApiError } from '@/lib/api';
import { formatDate } from '@/lib/format';
import type { AssignedConsultant, EntryView } from '@/lib/shared';

interface Props {
  title: string;
  entry: EntryView;
  today: string;
  /** Earliest date this user may enter, if limited. */
  resolveFrom?: string | null;
  /** The signed-in consultant; others choose from `consultants`. */
  reportsAs: { name: string } | null;
  consultants: AssignedConsultant[];
  onResolved?: () => void;
  onClose: () => void;
}

/** Closes a pending item. Saves straight away. */
export function ResolveDialog({ title, entry, today, resolveFrom, reportsAs, consultants, onResolved, onClose }: Props) {
  const queryClient = useQueryClient();
  const [resolvedOn, setResolvedOn] = useState(today);
  const [by, setBy] = useState(String(consultants[0]?.id ?? ''));
  const [remarks, setRemarks] = useState('');
  const resolve = useMutation({
    mutationFn: () =>
      api(`/entries/${entry.id}/resolve`, {
        method: 'POST',
        body: { version: entry.version, resolvedOn, resolvedByConsultantId: reportsAs ? null : by, resolutionRemarks: remarks },
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries();
      onResolved?.();
      onClose();
    },
  });
  const details = resolve.error instanceof ApiError ? resolve.error.details : [];
  const errorFor = (field: string) => details.find((d) => d.path === field)?.message;
  const shownByField = !!errorFor('resolvedOn') || !!errorFor('resolvedByConsultantId');

  return (
    <Dialog title={title} onClose={onClose}>
      <form
        noValidate
        className="space-y-4"
        onSubmit={(event: FormEvent) => {
          event.preventDefault();
          resolve.mutate();
        }}
      >
        <p className="rounded-md bg-slate-100 px-3 py-2 text-sm">
          Pending since {formatDate(entry.businessDate)}: <span className="font-medium">{entry.reason?.name}</span>. {entry.remarks}
        </p>
        <Field
          label="Resolved on"
          type="date"
          value={resolvedOn}
          min={resolveFrom && resolveFrom > entry.businessDate ? resolveFrom : entry.businessDate}
          max={today}
          onChange={(e) => setResolvedOn(e.target.value)}
          error={errorFor('resolvedOn')}
        />
        {!reportsAs && (
          <Select
            label="Resolved by"
            choices={consultants}
            placeholder={consultants.length === 0 ? 'No consultant is assigned to this store' : undefined}
            value={by}
            onChange={(e) => setBy(e.target.value)}
            error={errorFor('resolvedByConsultantId')}
          />
        )}
        <TextArea label="Remarks (optional)" value={remarks} onChange={(e) => setRemarks(e.target.value)} />
        {resolve.error && !shownByField && <Alert>{resolve.error.message}</Alert>}
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={resolve.isPending}>
            {resolve.isPending ? 'Saving…' : 'Mark as done'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
