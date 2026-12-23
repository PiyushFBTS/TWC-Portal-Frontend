'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { loginSchema, type LoginInput } from '@/lib/shared';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Field, PasswordField } from '@/components/ui/field';
import { api, appPath } from '@/lib/api';
import { usePageMeta } from '@/lib/use-page-meta';

export default function LoginPage() {
  usePageMeta('Sign in', 'Sign in to report store activities and view reports.');
  const form = useForm({ resolver: zodResolver(loginSchema), defaultValues: { email: '', password: '' } });
  const login = useMutation({
    mutationFn: (body: LoginInput) => api('/auth/login', { method: 'POST', body }),
    onSuccess: () => window.location.assign(appPath('/home')),
  });
  const { errors } = form.formState;

  return (
    <form method="post" noValidate className="space-y-4" onSubmit={form.handleSubmit((values) => login.mutate(values))}>
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Sign in</h1>
        <p className="mt-1 text-sm text-slate-600">Use your work email to report store activities and view reports.</p>
      </div>
      {login.error && <Alert>{login.error.message}</Alert>}
      <Field label="Email" type="email" autoComplete="username" error={errors.email?.message} {...form.register('email')} />
      <PasswordField label="Password" autoComplete="current-password" error={errors.password?.message} {...form.register('password')} />
      <Button type="submit" className="w-full" disabled={login.isPending || login.isSuccess}>
        {login.isPending || login.isSuccess ? 'Signing in…' : 'Sign in'}
      </Button>
      <p className="text-center text-sm text-slate-600">Forgot your password? Ask an administrator to reset it.</p>
    </form>
  );
}
