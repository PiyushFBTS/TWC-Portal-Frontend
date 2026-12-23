'use client';

import { Users } from 'lucide-react';
import { useState } from 'react';
import { BulkAssignDialog } from '@/components/master/bulk-assign-dialog';
import { MasterPage } from '@/components/master/master-page';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { formatDate, today } from '@/lib/format';
import { type AssignmentBatchResult, assignmentBatchSchema, assignmentSchema, type AssignmentView } from '@/lib/shared';

export default function AssignmentsPage() {
  const date = today();
  const [bulkOpen, setBulkOpen] = useState(false);
  const [added, setAdded] = useState<AssignmentBatchResult | null>(null);
  return (
    <>
      <MasterPage<AssignmentView, AssignmentBatchResult>
        title="Assignments"
        description="Which consultant covers which store, and from which date. Ending an assignment lets someone else take over."
        noun="assignment"
        endpoint="assignments"
        schema={assignmentSchema}
        excel={{ keyLabel: 'Store Code, Consultant Code and From Date together' }}
        defaults={{ fromDate: date }}
        headerActions={
          <Button variant="outline" onClick={() => setBulkOpen(true)}>
            <Users size={16} aria-hidden /> Assign to many stores
          </Button>
        }
        filter={{
          label: 'Period',
          choices: [
            { label: 'Current today', query: `asOf=${date}` },
            { label: 'All, including past and future', query: '' },
          ],
        }}
        columns={[
          { header: 'Store', cell: (r) => `${r.storeCode} – ${r.storeName}` },
          { header: 'Consultant', cell: (r) => `${r.consultantCode} – ${r.consultantName}` },
          { header: 'From', cell: (r) => <span className="whitespace-nowrap">{formatDate(r.fromDate)}</span> },
          { header: 'To', cell: (r) => <span className="whitespace-nowrap">{r.toDate ? formatDate(r.toDate) : 'Open-ended'}</span> },
          { header: 'Primary', cell: (r) => (r.isPrimary ? 'Yes' : 'No') },
        ]}
        // Adding: tick several stores and several consultants at once.
        add={{
          endpoint: 'assignments/batch',
          schema: assignmentBatchSchema,
          fields: [
            { name: 'storeIds', label: 'Stores', type: 'multiselect', from: 'stores', hint: 'Pick every store these consultants will look after. Use Select all for every store.' },
            { name: 'consultantIds', label: 'Consultants', type: 'multiselect', from: 'consultants', hint: 'Each picked consultant is added to every picked store. Use Select all for every consultant.' },
            { name: 'fromDate', label: 'From date', type: 'date' },
            { name: 'toDate', label: 'To date (optional)', type: 'date', hint: 'The last day. Leave empty for no end.' },
            {
              name: 'isPrimary', label: 'Primary consultant for these stores', type: 'checkbox',
              hint: 'Only when one consultant is ticked. Stores that already have a primary on these dates are skipped.',
            },
          ],
        }}
        onAdded={setAdded}
        // Editing one assignment keeps the single-record form.
        fields={[
          { name: 'storeId', label: 'Store', type: 'select', from: 'stores' },
          { name: 'consultantId', label: 'Consultant', type: 'select', from: 'consultants' },
          { name: 'fromDate', label: 'From date', type: 'date' },
          { name: 'toDate', label: 'To date (optional)', type: 'date', hint: 'The last day. Leave empty for no end. To end an assignment, set this date.' },
          {
            name: 'isPrimary', label: 'Primary consultant for this store', type: 'checkbox',
            hint: 'Activities nobody reports count against the primary consultant. One per store at a time.',
          },
        ]}
      />
      {bulkOpen && <BulkAssignDialog today={date} onClose={() => setBulkOpen(false)} />}
      {added && <AddedDialog result={added} onClose={() => setAdded(null)} />}
    </>
  );
}

function AddedDialog({ result, onClose }: { result: AssignmentBatchResult; onClose: () => void }) {
  const skipped = result.skipped.length;
  return (
    <Dialog title="Assignments added" onClose={onClose}>
      <div className="space-y-4 text-sm">
        <p role="status">
          Added <span className="font-semibold">{result.created}</span> {result.created === 1 ? 'assignment' : 'assignments'}.
          {skipped > 0 && ` ${skipped} ${skipped === 1 ? 'pair was' : 'pairs were'} not added:`}
        </p>
        {skipped > 0 && (
          <ul className="max-h-64 space-y-1 overflow-auto">
            {result.skipped.map((s) => (
              <li key={`${s.storeId}-${s.consultantId}`} className="rounded bg-amber-50 px-3 py-1.5">
                <span className="font-medium">{s.storeCode} – {s.storeName || 'store'}</span> · {s.consultantCode}: {s.reason}
              </li>
            ))}
          </ul>
        )}
        <div className="flex justify-end">
          <Button onClick={onClose}>Done</Button>
        </div>
      </div>
    </Dialog>
  );
}
