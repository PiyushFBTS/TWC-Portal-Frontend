'use client';

import { MasterPage, STATUS_FILTER } from '@/components/master/master-page';
import { consultantSchema, type ConsultantView } from '@/lib/shared';

export default function ConsultantsPage() {
  return (
    <MasterPage<ConsultantView>
      title="Consultants"
      description="The people who carry out activities at stores. Each one can be given a login on the Users page."
      noun="consultant"
      endpoint="consultants"
      schema={consultantSchema}
      filter={STATUS_FILTER}
      excel={{ keyLabel: 'Code' }}
      deactivateNote="They stop seeing their stores straight away. Their assignments are not ended: do that on the Assignments page, so someone else can take over."
      columns={[
        { header: 'Code', cell: (r) => r.code },
        { header: 'Name', cell: (r) => r.name },
        { header: 'Email', cell: (r) => r.email ?? '–' },
        { header: 'Mobile', cell: (r) => r.mobile ?? '–' },
        { header: 'Login', cell: (r) => r.loginEmail ?? 'No login' },
      ]}
      fields={[
        { name: 'code', label: 'Code' },
        { name: 'name', label: 'Name' },
        { name: 'email', label: 'Email (optional)', type: 'email' },
        { name: 'mobile', label: 'Mobile (optional)', type: 'tel', hint: 'To let this consultant sign in, add a login on the Users page.' },
      ]}
    />
  );
}
