'use client';

import { MasterPage, STATUS_FILTER } from '@/components/master/master-page';
import { sentence } from '@/lib/format';
import { pendingReasonSchema, type PendingReasonView, REASON_CATEGORIES } from '@/lib/shared';

export default function PendingReasonsPage() {
  return (
    <MasterPage<PendingReasonView>
      title="Pending reasons"
      description="Why an activity may be left pending. Each reason can apply to all activities or only to some."
      noun="reason"
      endpoint="pending-reasons"
      schema={pendingReasonSchema}
      filter={STATUS_FILTER}
      excel={{ keyLabel: 'Code' }}
      columns={[
        { header: 'Code', cell: (r) => r.code },
        { header: 'Description', cell: (r) => r.description },
        { header: 'Category', cell: (r) => sentence(r.category) },
        { header: 'Applies to', cell: (r) => r.activityNames.join(', ') || 'All activities' },
      ]}
      fields={[
        { name: 'code', label: 'Code' },
        { name: 'description', label: 'Description' },
        { name: 'category', label: 'Category', type: 'select', choices: REASON_CATEGORIES.map((c) => ({ value: c, label: sentence(c) })) },
        { name: 'activityIds', label: 'Applies to', type: 'checklist', from: 'activities', hint: 'Tick none to use it for every activity.' },
      ]}
    />
  );
}
