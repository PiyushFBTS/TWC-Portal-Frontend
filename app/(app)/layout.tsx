import type { ReactNode } from 'react';
import { AppShell } from '@/components/app-shell';
import { DraftsProvider } from '@/components/entries/drafts';

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <DraftsProvider>
      <AppShell>{children}</AppShell>
    </DraftsProvider>
  );
}
