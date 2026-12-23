import Link from 'next/link';
import type { ReactNode } from 'react';
import { ThemeToggle } from '@/components/theme-toggle';

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="auth-backdrop grid min-h-dvh grid-rows-[auto_1fr] bg-slate-50">
      <header className="flex items-center justify-between px-4 py-3 sm:px-6">
        <Link href="/home" aria-label="Store Activity Tracker, go to home" className="flex items-center gap-2 rounded-md">
          <span aria-hidden className="flex h-9 w-9 items-center justify-center rounded-md bg-brand text-xs font-bold tracking-wide text-white shadow-sm">
            SAT
          </span>
          <span className="font-semibold text-brand-ink">Store Activity Tracker</span>
        </Link>
        <ThemeToggle />
      </header>
      <main id="main" tabIndex={-1} className="grid place-items-center p-4 outline-none">
        <div className="w-full max-w-sm">
          <div className="rounded-card border border-slate-200 bg-surface p-6 shadow-card">{children}</div>
          <p className="mt-6 text-center text-xs text-slate-500">Flamboyant Technologies PVT LTD Store Activity Tracker</p>
        </div>
      </main>
    </div>
  );
}
