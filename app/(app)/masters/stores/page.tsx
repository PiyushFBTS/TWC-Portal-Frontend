'use client';

import { MasterPage, STATUS_FILTER } from '@/components/master/master-page';
import { formatDate } from '@/lib/format';
import { storeSchema, type StoreView } from '@/lib/shared';

export default function StoresPage() {
  return (
    <MasterPage<StoreView>
      title="Stores"
      description="Every store, its region and opening hours. Closing a store stops it counting as not reported."
      noun="store"
      endpoint="stores"
      schema={storeSchema}
      filter={STATUS_FILTER}
      excel={{ keyLabel: 'Store Code' }}
      deactivateNote="This only hides the store from lists. If the store has closed, edit it and set the closed date, so it stops counting as not reported."
      columns={[
        { header: 'Code', cell: (r) => r.code },
        { header: 'Description', cell: (r) => r.name },
        { header: 'City', cell: (r) => r.city ?? '–' },
        { header: 'Region', cell: (r) => r.regionName ?? '–' },
        { header: 'Opening', cell: (r) => <span className="whitespace-nowrap">{r.openingTime ?? '–'}</span> },
        { header: 'Closing', cell: (r) => <span className="whitespace-nowrap">{r.closingTime ?? '–'}</span> },
        { header: 'Go-live', cell: (r) => <span className="whitespace-nowrap">{formatDate(r.goLiveDate)}</span> },
        { header: 'Closed', cell: (r) => <span className="whitespace-nowrap">{formatDate(r.closedDate)}</span> },
      ]}
      fields={[
        { name: 'code', label: 'Store code' },
        { name: 'name', label: 'Description' },
        { name: 'city', label: 'City (optional)' },
        { name: 'regionId', label: 'Region (optional)', type: 'select', from: 'regions', hint: 'Managers and viewers only see stores in their regions.' },
        { name: 'openingTime', label: 'Opening hours (optional)', type: 'time' },
        { name: 'closingTime', label: 'Closing hours (optional)', type: 'time' },
        { name: 'goLiveDate', label: 'Go-live date (optional)', type: 'date', hint: 'Activities are expected from this date.' },
        { name: 'closedDate', label: 'Closed date (optional)', type: 'date' },
        { name: 'state', label: 'State (optional)' },
        { name: 'brand', label: 'Brand (optional)' },
      ]}
    />
  );
}
