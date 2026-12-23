import { useQuery } from '@tanstack/react-query';
import type { Me } from './shared';
import { api } from './api';

export const useMe = () => useQuery({ queryKey: ['me'], queryFn: () => api<Me>('/auth/me') });
