import type { ReactNode } from 'react';

/**
 * A grey block that pulses while content loads. Its size should match the content it stands in for.
 * Rendered as a span so it is valid inside paragraphs, buttons and other text elements.
 */
export function Skeleton({ className = '' }: { className?: string }) {
  return <span aria-hidden className={`block animate-pulse rounded-md bg-slate-200 motion-reduce:animate-none ${className}`} />;
}

/**
 * Small spinning indicator for a part of a screen (a dialog section, a field).
 * Screen readers hear `label`; sighted users see the spinner, plus `text` if given.
 */
export function Spinner({ label = 'Loading', text, className = '' }: { label?: string; text?: ReactNode; className?: string }) {
  return (
    <span role="status" className={`inline-flex items-center gap-2 text-sm text-slate-600 ${className}`}>
      <svg viewBox="0 0 24 24" className="size-4 animate-spin motion-reduce:animate-none" fill="none" aria-hidden>
        <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
        <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      </svg>
      {text ?? <span className="sr-only">{label}</span>}
    </span>
  );
}

/** Stands in for a whole list, report or panel while its data loads. Shaped like the content so the page does not jump. */
export function LoadingPanel({ rows = 5, label = 'Loading' }: { rows?: number; label?: string }) {
  return (
    <div role="status" aria-live="polite" className="rounded-card border border-slate-200 bg-surface p-4 shadow-card">
      <span className="sr-only">{label}</span>
      <div aria-hidden className="space-y-3">
        <Skeleton className="h-8 w-full max-w-md" />
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex items-center gap-4">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 flex-1" />
            <Skeleton className="h-4 w-32 max-sm:hidden" />
          </div>
        ))}
      </div>
    </div>
  );
}
