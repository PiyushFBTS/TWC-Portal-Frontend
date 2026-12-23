'use client';

import { type FormEvent, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { TextArea } from '@/components/ui/inputs';

const MAX = 500;

interface Props {
  title: string;
  onConfirm: (remarks: string) => void;
  onClose: () => void;
}

/** Asked before a saved entry is changed, so the history says why it changed. */
export function RemarksDialog({ title, onConfirm, onClose }: Props) {
  const [remarks, setRemarks] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const text = remarks.trim();
  const error = !submitted ? undefined : text === '' ? 'Enter the remarks for this change' : text.length > MAX ? `Use at most ${MAX} characters` : undefined;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    if (text !== '' && text.length <= MAX) onConfirm(text);
  };

  return (
    <Dialog title={title} onClose={onClose}>
      <form noValidate className="space-y-4" onSubmit={submit}>
        <p className="text-sm text-slate-700">This was already saved. Say why you are changing it.</p>
        <TextArea label="Remarks for this change" value={remarks} onChange={(e) => setRemarks(e.target.value)} error={error} autoFocus />
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">Add change</Button>
        </div>
      </form>
    </Dialog>
  );
}
