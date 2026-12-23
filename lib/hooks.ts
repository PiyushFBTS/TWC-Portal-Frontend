import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { api } from './api';
import type { Option } from './shared';

export function useDebounced<T>(value: T, ms = 300): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return settled;
}

/** Dropdown choices for a master, e.g. `useOptions('regions')`. */
export const useOptions = (master: string | undefined) =>
  useQuery({ queryKey: ['options', master], queryFn: () => api<Option[]>(`/${master}/options`), enabled: !!master });
