'use client';

import { usePathname } from 'next/navigation';
import { findNavItem } from '@/lib/nav';

/** Stands in for screens from later phases. Each real page folder replaces its entry here. */
export default function UpcomingPage() {
  const item = findNavItem(usePathname());
  return item ? (
    <>
      <h1 className="text-2xl font-semibold">{item.label}</h1>
      <p className="mt-2 text-slate-600">This screen is not built yet. It is planned for phase {item.phase}.</p>
    </>
  ) : (
    <>
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <p className="mt-2 text-slate-600">Pick a page from the menu.</p>
    </>
  );
}
