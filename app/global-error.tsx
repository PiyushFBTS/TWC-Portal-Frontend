'use client';

import { useEffect } from 'react';

/** Last resort: replaces the whole page when the root layout itself fails. Keep it self-contained. */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: 'system-ui, sans-serif', background: '#f8fafc', color: '#0f172a' }}>
        <main style={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', padding: 24 }}>
          <div style={{ maxWidth: 420, textAlign: 'center' }}>
            <p style={{ color: '#0f5c5c', fontWeight: 600, letterSpacing: 2, fontSize: 12 }}>ERROR 500</p>
            <h1 style={{ fontSize: 28, margin: '12px 0' }}>Something went wrong</h1>
            <p style={{ color: '#475569', fontSize: 14 }}>The Store Activity Tracker could not load. Try again in a moment.</p>
            {error.digest && <p style={{ color: '#64748b', fontSize: 12, fontFamily: 'monospace' }}>Reference: {error.digest}</p>}
            <button
              type="button"
              onClick={() => reset()}
              style={{ marginTop: 24, minHeight: 44, padding: '0 20px', borderRadius: 6, border: 0, background: '#0f5c5c', color: '#fff', fontWeight: 500, cursor: 'pointer' }}
            >
              Try again
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
