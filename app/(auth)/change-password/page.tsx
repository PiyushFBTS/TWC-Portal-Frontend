'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { changePasswordSchema } from '@/lib/shared';
import { useSignOut } from '@/components/sign-out';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { api, ApiError, appPath } from '@/lib/api';
import { useMe } from '@/lib/use-me';
import { usePageMeta } from '@/lib/use-page-meta';

const formSchema = changePasswordSchema
  .and(z.object({ confirm: z.string() }))
  .refine((v) => v.newPassword === v.confirm, { path: ['confirm'], message: 'Passwords do not match' });

export default function ChangePasswordPage() {
  usePageMeta('Change password', 'Set a new password for your account.');
  const me = useMe();
  const signOut = useSignOut();
  const form = useForm({
    resolver: zodResolver(formSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirm: '' },
  });
  const change = useMutation({
    mutationFn: ({ currentPassword, newPassword }: z.infer<typeof formSchema>) =>
      api('/auth/change-password', { method: 'POST', body: { currentPassword, newPassword } }),
    onSuccess: () => window.location.assign(appPath('/home')),
    onError: (error) => {
      if (error instanceof ApiError && error.status === 401) window.location.assign(appPath('/login'));
    },
  });
  const { errors } = form.formState;

  return (
    <form method="post" noValidate className="space-y-4" onSubmit={form.handleSubmit((values) => change.mutate(values))}>
      <div>
        <h1 className="text-xl font-semibold">Change password</h1>
        {me.data?.user.mustChangePwd && (
          <p className="mt-1 text-sm text-slate-600">Choose your own password before you continue.</p>
        )}
      </div>
      {change.error && <Alert>{change.error.message}</Alert>}
      <Field label="Current password" type="password" autoComplete="current-password" error={errors.currentPassword?.message} {...form.register('currentPassword')} />
      <Field label="New password (4+ characters)" type="password" autoComplete="new-password" error={errors.newPassword?.message} {...form.register('newPassword')} />
      <Field label="Repeat new password" type="password" autoComplete="new-password" error={errors.confirm?.message} {...form.register('confirm')} />
      <Button type="submit" className="w-full" disabled={change.isPending || change.isSuccess}>
        {change.isPending || change.isSuccess ? 'Saving…' : 'Save password'}
      </Button>
      {me.data?.user.mustChangePwd ? (
        <Button variant="ghost" className="w-full" onClick={() => signOut.mutate()}>Sign out</Button>
      ) : (
        <Button variant="ghost" className="w-full" onClick={() => window.location.assign(appPath('/home'))}>Cancel</Button>
      )}
    </form>
  );
}
