'use client';

import { PostingLogScreen } from '@/components/posting-log-screen';

export default function PhysicalLogPage() {
  return (
    <PostingLogScreen
      kind="PHYSICAL"
      title="Physical log"
      documentsText="Every physical document the store systems sent, with its store, date and result. A rejected document shows why it was not saved."
      callsText="Every call to the physical posting endpoint: when it came, from where, how many documents it carried and what happened."
    />
  );
}
