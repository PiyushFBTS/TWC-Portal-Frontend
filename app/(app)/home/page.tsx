'use client';

import { AlarmClock, ArrowRight, CalendarCheck } from 'lucide-react';
import Link from 'next/link';
import { PageHeader } from '@/components/ui/page-header';
import { navFor, type NavItem } from '@/lib/nav';
import { ROLE_LABELS, type Scope } from '@/lib/shared';
import { useMe } from '@/lib/use-me';
import { cn } from '@/lib/utils';

const TERMS = [
  { term: 'Done', meaning: 'The activity was completed on that date.' },
  { term: 'Pending', meaning: 'Not completed yet. It needs a reason and remarks, and stays open until it is resolved.' },
  { term: 'Not reported', meaning: 'It was due that day, but no entry was made.' },
  { term: 'Completion %', meaning: 'Done ÷ expected activities, counted up to today. Not-applicable days are left out.' },
];

export default function HomePage() {
  const { data: me } = useMe();
  if (!me) return null;

  const canReport = me.permissions.includes('entries:report');
  const firstName = me.user.name.split(/\s+/)[0];
  const reports = navFor(me.user.role).find((section) => section.title === 'Reports')?.items ?? [];

  return (
    <>
      <PageHeader
        title={`Hello, ${firstName}`}
        description={`You are signed in as ${ROLE_LABELS[me.user.role]}. Start with today’s work, or open a report below.`}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="min-w-0 space-y-6 lg:col-span-2">
          {canReport ? <StartHere /> : <ViewOnlyNote />}

          <section aria-labelledby="reports-heading">
            <h2 id="reports-heading" className="text-base font-semibold text-slate-900">
              Reports
            </h2>
            <p className="mt-1 text-sm text-slate-600">Pick a report to see what is done, pending or missing.</p>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {reports.map((item) => (
                <li key={item.href}>
                  <ReportCard item={item} />
                </li>
              ))}
            </ul>
            {reports.length === 0 && <p className="mt-4 text-sm text-slate-600">No reports are available for your role.</p>}
          </section>
        </div>

        <aside className="space-y-6" aria-label="Reading the reports">
          <section className="rounded-xl border border-slate-200 bg-surface p-5">
            <h2 className="text-base font-semibold text-slate-900">Terms used in reports</h2>
            <dl className="mt-3 space-y-3 text-sm">
              {TERMS.map(({ term, meaning }) => (
                <div key={term}>
                  <dt className="font-medium text-slate-900">{term}</dt>
                  <dd className="text-slate-600">{meaning}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="rounded-xl border border-slate-200 bg-surface p-5">
            <h2 className="text-base font-semibold text-slate-900">Stores you can see</h2>
            <ScopeSummary scope={me.scope} />
          </section>
        </aside>
      </div>
    </>
  );
}

function StartHere() {
  return (
    <section aria-labelledby="start-heading" className="rounded-xl border border-brand/25 bg-surface p-5 shadow-sm sm:p-6">
      <p className="text-xs font-semibold uppercase tracking-wide text-brand-ink">Start here</p>
      <h2 id="start-heading" className="mt-1 text-lg font-semibold text-slate-900">
        Report today’s store activities
      </h2>
      <p className="mt-1 max-w-xl text-sm text-slate-600">
        For each store you are assigned to, mark every activity as Done or Pending. A pending item needs a reason and a short remark.
      </p>
      <div className="mt-5 flex flex-wrap gap-3">
        <Link
          href="/my-day"
          className="inline-flex min-h-11 items-center gap-2 rounded-md bg-brand px-5 text-sm font-medium text-white hover:bg-brand-dark"
        >
          <CalendarCheck size={18} aria-hidden /> Open My Day
        </Link>
        <Link
          href="/my-pending"
          className="inline-flex min-h-11 items-center gap-2 rounded-md border border-slate-300 bg-surface px-5 text-sm font-medium text-slate-800 hover:bg-slate-100"
        >
          <AlarmClock size={18} aria-hidden /> Resolve pending items
        </Link>
      </div>
    </section>
  );
}

function ViewOnlyNote() {
  return (
    <section className="rounded-xl border border-slate-200 bg-surface p-5 sm:p-6">
      <h2 className="text-base font-semibold text-slate-900">Your access is for viewing reports</h2>
      <p className="mt-1 text-sm text-slate-600">You can see the reports below. Reporting activities is done by assigned consultants.</p>
    </section>
  );
}

function ReportCard({ item }: { item: NavItem }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      className={cn(
        'group flex h-full min-h-11 gap-3 rounded-xl border border-slate-200 bg-surface p-4 transition-colors',
        'hover:border-brand/40 hover:bg-brand-soft/40',
      )}
    >
      <span aria-hidden className="flex h-10 w-10 flex-none items-center justify-center rounded-lg bg-brand-soft text-brand-ink">
        <Icon size={20} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center justify-between gap-2 font-medium text-slate-900">
          {item.label}
          <ArrowRight size={16} aria-hidden className="flex-none text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-brand-ink" />
        </span>
        {item.description && <span className="mt-0.5 block text-sm text-slate-600">{item.description}</span>}
      </span>
    </Link>
  );
}

function ScopeSummary({ scope }: { scope: Scope }) {
  if (scope.kind === 'all') return <p className="mt-2 text-sm text-slate-700">All stores.</p>;
  const names = scope.kind === 'regions' ? scope.regions.map((r) => r.name) : scope.stores.map((s) => `${s.code} – ${s.name}`);
  if (names.length === 0) {
    return (
      <p className="mt-2 text-sm text-slate-600">
        No {scope.kind} assigned to you yet. Ask an administrator to add them.
      </p>
    );
  }
  return (
    <ul className="mt-2 space-y-1 text-sm text-slate-700">
      {names.map((name) => (
        <li key={name} className="flex items-start gap-2">
          <span aria-hidden className="mt-2 h-1.5 w-1.5 flex-none rounded-full bg-brand" />
          {name}
        </li>
      ))}
    </ul>
  );
}
