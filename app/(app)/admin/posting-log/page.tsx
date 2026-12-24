'use client';

import { PostingLogScreen } from '@/components/posting-log-screen';

export default function PostingLogPage() {
  return (
    <PostingLogScreen
      title="Posting log"
      documentsText="Every document the store systems sent, sales and physical, with its store, date and result. A rejected document shows why it was not saved."
      callsText="Every call to the sales and physical posting endpoints: when it came, from where, how many documents it carried and what happened."
    />
  );
}
