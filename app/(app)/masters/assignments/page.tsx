'use client';

import { Users } from 'lucide-react';
import { useState } from 'react';
import { BulkAssignDialog } from '@/components/master/bulk-assign-dialog';
import { MasterPage } from '@/components/master/master-page';
import { Button } from '@/components/ui/button';
import { formatDate, today } from '@/lib/format';
import { assignmentSchema, type AssignmentView } from '@/lib/shared';

export default function AssignmentsPage() {
  const date = today();
  const [bulkOpen, setBulkOpen] = useState(false);
  return (
    <>
      <MasterPage<AssignmentView>
        title="Assignments"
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
    </>
  );
}
