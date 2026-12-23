'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { PageHeader } from '@/components/ui/page-header';
import { Table } from '@/components/ui/table';
import { api } from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import { type PeriodView, type Settings, settingsSchema } from '@/lib/shared';

const monthName = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const nameOf = (p: PeriodView) => monthName.format(new Date(Date.UTC(p.year, p.month - 1, 1)));

export default function SettingsPage() {
  const settings = useQuery({ queryKey: ['settings'], queryFn: () => api<Settings>('/settings') });
  return (
    <>
      <PageHeader title="Settings" description="How far back entries can be dated, when pending items escalate, the daily reminder time, and closing months." />
      {settings.error && <Alert>{settings.error.message}</Alert>}
      {settings.data && <SettingsForm values={settings.data} />}
      <Months />
    </>
  );
}

function SettingsForm({ values }: { values: Settings }) {
  const queryClient = useQueryClient();
  const form = useForm<z.input<typeof settingsSchema>, unknown, Settings>({
    resolver: zodResolver(settingsSchema),
    defaultValues: values,
  });
  const save = useMutation({
    mutationFn: (body: Settings) => api<Settings>('/settings', { method: 'PUT', body }),
    onSuccess: async (_, sent) => {
      form.reset(sent);
      await queryClient.invalidateQueries();
    },
  });
  const { errors, isDirty } = form.formState;
  return (
    <form
      noValidate
      onSubmit={form.handleSubmit((v) => save.mutate(v))}
      className="mt-4 max-w-xl space-y-5 rounded-lg border border-slate-200 bg-surface p-5"
    >
      <div>
        <Field label="Backdate limit (days)" type="number" min={0} error={errors.BACKDATE_DAYS?.message} {...form.register('BACKDATE_DAYS')} />
        <p className="mt-1 text-sm text-slate-600">
          How many days back consultants and managers can enter activities. 0 means today only. A change applies as soon as you save. Admins have no
          limit.
        </p>
      </div>
      <div>
        <Field
          label="Escalate pending items after (days)"
          type="number"
          min={1}
          error={errors.ESCALATE_AFTER_DAYS?.message}
          {...form.register('ESCALATE_AFTER_DAYS')}
        />
        <p className="mt-1 text-sm text-slate-600">For the reminder emails, which are not built yet.</p>
      </div>
      <div>
        <Field label="Daily reminder time" type="time" error={errors.DIGEST_TIME?.message} {...form.register('DIGEST_TIME')} />
        <p className="mt-1 text-sm text-slate-600">For the reminder emails, which are not built yet.</p>
      </div>
      {save.error && <Alert>{save.error.message}</Alert>}
      <Button type="submit" disabled={!isDirty || save.isPending}>
        {save.isPending ? 'Saving…' : save.isSuccess && !isDirty ? 'Saved' : 'Save settings'}
      </Button>
    </form>
  );
}

function Months() {
  const queryClient = useQueryClient();
  const [asking, setAsking] = useState<PeriodView | null>(null);
  const periods = useQuery({ queryKey: ['periods'], queryFn: () => api<PeriodView[]>('/periods') });
  const toggle = useMutation({
    mutationFn: ({ closed, year, month }: PeriodView) =>
      closed ? api(`/periods/lock/${year}/${month}`, { method: 'DELETE' }) : api('/periods/lock', { method: 'POST', body: { year, month } }),
    onSuccess: async () => {
      setAsking(null);
      await queryClient.invalidateQueries();
    },
  });

  return (
    <section className="mt-8">
      <h2 className="text-lg font-semibold">Close a month</h2>
      <p className="mb-3 mt-1 text-sm text-slate-600">
        Entries in a closed month can’t be changed by anyone. Pending items in it can still be resolved.
      </p>
      {periods.error && <Alert>{periods.error.message}</Alert>}
      {periods.data && (
        <Table
          caption="Months"
          rows={periods.data.map((p) => ({ ...p, id: `${p.year}-${p.month}` }))}
          empty="No months yet."
          columns={[
            { header: 'Month', cell: (p) => nameOf(p) },
            { header: 'Not reported', cell: (p) => p.notReported },
            { header: 'Still pending', cell: (p) => p.openPending },
            {
              header: 'Status',
              cell: (p) => (p.closed ? `Closed by ${p.closed.by}, ${formatDateTime(p.closed.at)}` : p.hasEnded ? 'Open' : 'Current month'),
            },
            {
              header: 'Action',
              cell: (p) =>
                (p.closed || p.hasEnded) && (
                  <Button
                    variant="ghost"
                    className="-my-1.5 min-h-9 px-2 text-brand-ink"
                    onClick={() => {
                      toggle.reset();
                      setAsking(p);
                    }}
                  >
                    {p.closed ? 'Reopen' : 'Close month'}
                  </Button>
                ),
            },
          ]}
        />
      )}
      {asking && (
        <Dialog title={`${asking.closed ? 'Reopen' : 'Close'} ${nameOf(asking)}?`} onClose={() => setAsking(null)}>
          <div className="space-y-4 text-sm">
            {toggle.error && <Alert>{toggle.error.message}</Alert>}
            <p>
              {asking.closed
                ? 'Entries in this month can be changed again.'
                : `${asking.notReported > 0 ? `Not reported in this month: ${asking.notReported}. ` : ''}Entries can no longer be added or changed. You can reopen the month later.`}
            </p>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setAsking(null)}>
                Cancel
              </Button>
              <Button disabled={toggle.isPending} onClick={() => toggle.mutate(asking)}>
                {asking.closed ? 'Reopen month' : 'Close month'}
              </Button>
            </div>
          </div>
        </Dialog>
      )}
    </section>
  );
}
