'use client';

import { MasterPage, STATUS_FILTER } from '@/components/master/master-page';
import { regionSchema, type RegionView } from '@/lib/shared';

export default function RegionsPage() {
  return (
    <MasterPage<RegionView>
      title="Regions"
      description="Groups of stores. Managers and viewers only see the stores in their regions."
      noun="region"
      endpoint="regions"
      schema={regionSchema}
      filter={STATUS_FILTER}
      excel={{ keyLabel: 'Code' }}
      columns={[
        { header: 'Code', cell: (r) => r.code },
        { header: 'Name', cell: (r) => r.name },
        { header: 'Stores', cell: (r) => r.storeCount },
      ]}
      fields={[
        { name: 'code', label: 'Code' },
        { name: 'name', label: 'Name' },
      ]}
    />
  );
}
