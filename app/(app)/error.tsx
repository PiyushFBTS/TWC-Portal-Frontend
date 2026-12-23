'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { Button } from '@/components/ui/button';

/** Shown inside the app when a screen fails. The menu stays usable, so the user can move on. */
export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto mt-10 max-w-md rounded-xl border border-slate-200 bg-surface p-8 text-center shadow-sm" role="alert">
      <h1 className="text-xl font-semibold text-slate-900">Something went wrong</h1>
      <p className="mt-2 text-sm text-slate-600">This screen could not be shown. Try again, and if it keeps happening, tell an administrator.</p>
      {error.digest && <p className="mt-2 font-mono text-xs text-slate-500">Reference: {error.digest}</p>}
      <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
        <Button onClick={() => reset()}>Try again</Button>
        <Link href="/home" className="inline-flex min-h-11 items-center justify-center rounded-md border border-slate-300 bg-surface px-4 text-sm font-medium text-slate-700 hover:bg-slate-100">
          Go to home
        </Link>
      </div>
    </div>
  );
}
