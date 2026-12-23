'use client';

import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { MasterPage, STATUS_FILTER } from '@/components/master/master-page';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { api } from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import { ROLE_LABELS, ROLES, userSchema, type UserView } from '@/lib/shared';
import { useMe } from '@/lib/use-me';

const hasRegions = (role: unknown) => role === 'MANAGER' || role === 'VIEWER';

function access(user: UserView) {
  if (user.role === 'CONSULTANT') return user.consultantName ?? 'Not linked';
  if (hasRegions(user.role)) return user.regionNames.join(', ') || 'No regions yet';
  return 'All stores';
}

export default function UsersPage() {
  const me = useMe().data?.user;
  const [password, setPassword] = useState<{ email: string; value: string } | null>(null);
  const [resetting, setResetting] = useState<UserView | null>(null);
  const reset = useMutation({
    mutationFn: (user: UserView) => api<{ temporaryPassword: string }>(`/users/${user.id}/reset-password`, { method: 'POST' }),
    onSuccess: ({ temporaryPassword }, user) => {
      setResetting(null);
      setPassword({ email: user.email, value: temporaryPassword });
    },
  });
  if (!me) return null;

  return (
    <>
      <MasterPage<UserView, { user: UserView; temporaryPassword: string }>
        title="Users"
        description="Who can sign in, what they can access, and temporary passwords for resets."
        noun="user"
        endpoint="users"
        schema={userSchema}
        filter={STATUS_FILTER}
        deactivateNote="They are signed out straight away and can’t sign in until you activate them again."
        canEdit={(user) => user.role !== 'SUPER_ADMIN' || me.role === 'SUPER_ADMIN'}
        canDeactivate={(user) => user.id !== me.id}
        onAdded={({ user, temporaryPassword }) => setPassword({ email: user.email, value: temporaryPassword })}
        rowActions={(user) =>
          user.id !== me.id && (
            <Button
              variant="ghost"
              className="min-h-9 px-2 text-brand-ink"
              onClick={() => {
                reset.reset();
                setResetting(user);
              }}
            >
              Reset password
            </Button>
          )
        }
        columns={[
          { header: 'Name', cell: (r) => r.name },
          { header: 'Email', cell: (r) => r.email },
          { header: 'Role', cell: (r) => ROLE_LABELS[r.role] },
          { header: 'Can see', cell: access },
          { header: 'Last sign-in', cell: (r) => (r.lastLoginAt ? formatDateTime(r.lastLoginAt) : 'Never') },
        ]}
        fields={[
          { name: 'name', label: 'Name' },
          { name: 'email', label: 'Email', type: 'email', hint: 'Used to sign in.' },
          { name: 'mobile', label: 'Mobile (optional)', type: 'tel' },
          {
            name: 'role', label: 'Role', type: 'select',
            choices: ROLES.filter((r) => r !== 'SUPER_ADMIN' || me.role === 'SUPER_ADMIN').map((r) => ({ value: r, label: ROLE_LABELS[r] })),
          },
          {
            name: 'consultantId', label: 'Consultant', type: 'select', from: 'consultants',
            hint: 'They see the stores this consultant is assigned to.', showIf: (v) => v.role === 'CONSULTANT',
          },
          {
            name: 'regionIds', label: 'Regions', type: 'checklist', from: 'regions',
            hint: 'They only see stores in the ticked regions. None ticked means no stores.', showIf: (v) => hasRegions(v.role),
          },
        ]}
      />

      {resetting && (
        <Dialog title="Reset password?" onClose={() => setResetting(null)}>
          <div className="space-y-4 text-sm">
            {reset.error && <Alert>{reset.error.message}</Alert>}
            <p>{resetting.name} is signed out everywhere and gets a new temporary password, which you need to pass on.</p>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setResetting(null)}>
                Cancel
              </Button>
              <Button disabled={reset.isPending} onClick={() => reset.mutate(resetting)}>
                Reset password
              </Button>
            </div>
          </div>
        </Dialog>
      )}
      {password && (
        <Dialog title="Temporary password" onClose={() => setPassword(null)}>
          <div className="space-y-4 text-sm">
            <p>Give this to {password.email}. It is shown only once, and they choose their own password when they first sign in.</p>
            <p className="select-all rounded-md bg-slate-100 px-3 py-3 text-center font-mono text-lg" data-testid="temporary-password">
              {password.value}
            </p>
            <div className="flex justify-end">
              <Button onClick={() => setPassword(null)}>I have noted it</Button>
            </div>
          </div>
        </Dialog>
      )}
    </>
  );
}
