'use client';

import { useQuery } from '@tanstack/react-query';
import { type FormEvent, useState } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Select, TextArea } from '@/components/ui/inputs';
import { api } from '@/lib/api';
import { type Page, pendingDetailsSchema, type PendingReasonView } from '@/lib/shared';

interface Props {
  title: string;
  activityId: number;
  initial: { reasonId: number | null; remarks: string | null };
  onConfirm: (details: { pendingReasonId: number; remarks: string }) => void;
  onClose: () => void;
}

/** Asks why something is pending. Both answers are required. */
export function PendingDialog({ title, activityId, initial, onConfirm, onClose }: Props) {
  const reasons = useQuery({
    queryKey: ['pending-reasons', 'active'],
    queryFn: () => api<Page<PendingReasonView>>('/pending-reasons?isActive=true&pageSize=200'),
  });
  const [reasonId, setReasonId] = useState(String(initial.reasonId ?? ''));
  const [remarks, setRemarks] = useState(initial.remarks ?? '');
  const [submitted, setSubmitted] = useState(false);
  const result = pendingDetailsSchema.safeParse({ pendingReasonId: reasonId, remarks });
  const errorFor = (field: string) => (submitted ? result.error?.issues.find((i) => i.path[0] === field)?.message : undefined);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    if (result.success) onConfirm(result.data);
  };
  const choices = (reasons.data?.data ?? [])
    .filter((r) => r.activityIds.length === 0 || r.activityIds.includes(activityId))
    .map((r) => ({ id: r.id, name: r.description }));

  return (
    <Dialog title={title} onClose={onClose}>
      <form noValidate className="space-y-4" onSubmit={submit}>
        {reasons.error && <Alert>{reasons.error.message}</Alert>}
        <Select
          key={choices.length}
          label="Reason"
          placeholder={reasons.isLoading ? 'Loading…' : '– Select –'}
          choices={choices}
          value={reasonId}
          onChange={(e) => setReasonId(e.target.value)}
          error={errorFor('pendingReasonId')}
        />
        <TextArea label="Remarks" value={remarks} onChange={(e) => setRemarks(e.target.value)} error={errorFor('remarks')} />
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">Mark pending</Button>
        </div>
      </form>
    </Dialog>
  );
}
