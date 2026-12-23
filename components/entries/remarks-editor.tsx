'use client';

import { Pencil, Plus } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { TextArea } from '@/components/ui/inputs';
import { cn } from '@/lib/utils';

interface Props {
  activity: string;
  value: string | null;
  /** Nothing to add remarks to yet: the activity is not Done or Pending. */
  disabled: boolean;
  onSave: (remarks: string | null) => void;
}

/** Remarks for one activity, added or changed in place. Nothing changes until Save remarks. */
export function RemarksEditor({ activity, value, disabled, onSave }: Props) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(value ?? '');

  if (!editing) {
    return (
      <div className="flex items-start gap-2">
        <p
          title={value ?? undefined}
          className={cn('min-w-0 flex-1 line-clamp-2 wrap-break-word text-sm', value ? 'text-slate-800' : 'text-slate-500 italic')}
        >
          {value || 'No remarks yet'}
        </p>
        <button
          type="button"
          disabled={disabled}
          title={disabled ? 'Mark it Done or Pending first' : value ? 'Edit remarks' : 'Add remarks'}
          aria-label={`${value ? 'Edit' : 'Add'} remarks for ${activity}`}
          onClick={() => {
            setText(value ?? '');
            setEditing(true);
          }}
          className="inline-flex size-9 shrink-0 items-center justify-center rounded-md border border-slate-300 bg-surface text-brand-ink enabled:hover:bg-slate-100 disabled:cursor-not-allowed disabled:text-slate-400"
        >
          {value ? <Pencil size={16} aria-hidden /> : <Plus size={16} aria-hidden />}
        </button>
      </div>
    );
  }

  return (
    <div className="w-full min-w-56 space-y-2">
      <TextArea
        label={`Remarks for ${activity}`}
        value={text}
        rows={2}
        maxLength={1000}
        onChange={(e) => setText(e.target.value)}
      />
      <div className="flex gap-2">
        <Button
          className="h-9 px-3 text-sm"
          onClick={() => {
            const trimmed = text.trim();
            setEditing(false);
            onSave(trimmed === '' ? null : trimmed);
          }}
        >
          Save remarks
        </Button>
        <Button variant="outline" className="h-9 px-3 text-sm" onClick={() => setEditing(false)}>
          Cancel
        </Button>
      </div>
    </div>
  );
}
