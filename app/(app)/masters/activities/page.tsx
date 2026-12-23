'use client';

import { MasterPage, STATUS_FILTER } from '@/components/master/master-page';
import { formatDate, sentence } from '@/lib/format';
import { activitySchema, type ActivityView, FREQUENCIES } from '@/lib/shared';

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

function schedule({ frequency, weeklyDay, monthlyDay }: ActivityView) {
  if (frequency === 'WEEKLY') return `Weekly, ${WEEKDAYS[(weeklyDay ?? 1) - 1]}`;
  if (frequency === 'MONTHLY') return monthlyDay === -1 ? 'Monthly, last day' : `Monthly, day ${monthlyDay}`;
  return 'Daily';
}

export default function ActivitiesPage() {
  return (
    <MasterPage<ActivityView>
      title="Activities"
      description="The tasks expected at stores, how often they recur, and when they are due."
      noun="activity"
      endpoint="activities"
      schema={activitySchema}
      filter={STATUS_FILTER}
      excel={{ keyLabel: 'Code' }}
      defaults={{ frequency: 'DAILY', sequence: 1, storeWise: true }}
      deactivateNote="This only hides the activity from lists. To stop expecting it, edit it and set the end date."
      columns={[
        { header: 'Order', cell: (r) => r.sequence },
        { header: 'Code', cell: (r) => r.code },
        { header: 'Name', cell: (r) => r.name },
        { header: 'Schedule', cell: schedule },
        { header: 'Due time', cell: (r) => r.dueTime ?? '–' },
        { header: 'Start', cell: (r) => <span className="whitespace-nowrap">{formatDate(r.startDate)}</span> },
        { header: 'End', cell: (r) => <span className="whitespace-nowrap">{formatDate(r.endDate)}</span> },
        { header: 'Per store', cell: (r) => (r.storeWise ? 'Yes' : 'No') },
      ]}
      fields={[
        { name: 'code', label: 'Code' },
        { name: 'name', label: 'Name', hint: 'Shown as the column heading in reports.' },
        { name: 'description', label: 'Description (optional)' },
        { name: 'frequency', label: 'How often', type: 'select', choices: FREQUENCIES.map((f) => ({ value: f, label: sentence(f) })) },
        {
          name: 'weeklyDay', label: 'Day of the week', type: 'select', choices: WEEKDAYS.map((label, i) => ({ value: i + 1, label })),
          showIf: (v) => v.frequency === 'WEEKLY',
        },
        { name: 'monthlyDay', label: 'Day of the month', type: 'number', hint: '1 to 31, or -1 for the last day.', showIf: (v) => v.frequency === 'MONTHLY' },
        { name: 'dueTime', label: 'Due time (optional)', type: 'time' },
        { name: 'sequence', label: 'Order in reports', type: 'number' },
        { name: 'startDate', label: 'Start date', type: 'date', hint: 'Expected from this date. Earlier days are not affected.' },
        { name: 'endDate', label: 'End date (optional)', type: 'date' },
        {
          name: 'storeWise',
          label: 'Store-wise: due at every store and shown per store on My Day',
          type: 'checkbox',
          hint: 'Not ticked: not shown per store. These will be assigned to consultants.',
        },
      ]}
    />
  );
}
