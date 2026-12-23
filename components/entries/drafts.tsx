'use client';

import { createContext, type ReactNode, useContext, useEffect, useMemo, useState } from 'react';
import type { Drafts } from '@/lib/my-day';

interface Store {
  /** Unsaved changes by date. */
  byDate: Record<string, Drafts>;
  update: (date: string, change: (drafts: Drafts) => Drafts) => void;
}

const DraftsContext = createContext<Store | null>(null);

/** Lives above the pages, so unsaved changes survive moving to another page or date and back. */
export function DraftsProvider({ children }: { children: ReactNode }) {
  const [byDate, setByDate] = useState<Record<string, Drafts>>({});
  const store = useMemo<Store>(
    () => ({
      byDate,
      update: (date, change) =>
        setByDate((all) => {
          const { [date]: current = {}, ...rest } = all;
          const next = change(current);
          return Object.keys(next).length > 0 ? { ...rest, [date]: next } : rest;
        }),
    }),
    [byDate],
  );
  const hasDrafts = Object.keys(byDate).length > 0;

  useEffect(() => {
    if (!hasDrafts) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [hasDrafts]);

  return <DraftsContext.Provider value={store}>{children}</DraftsContext.Provider>;
}

export function useDrafts() {
  const store = useContext(DraftsContext);
  if (!store) throw new Error('useDrafts needs DraftsProvider');
  return store;
}
