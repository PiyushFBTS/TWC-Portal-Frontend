import { useMutation } from '@tanstack/react-query';
import { api, appPath } from '@/lib/api';

/** Full page load afterwards, so no cached data survives for the next person on this device. */
export const useSignOut = () =>
  useMutation({
    mutationFn: () => api('/auth/logout', { method: 'POST' }),
    onSuccess: () => window.location.assign(appPath('/login')),
  });
