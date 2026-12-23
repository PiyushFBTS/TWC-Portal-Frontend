import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import './globals.css';
import { Providers } from './providers';
import { THEME_SCRIPT } from '@/lib/theme-script';

const DESCRIPTION =
  'Daily store activity reporting: mark each store’s activities as Done or Pending, follow open items, and review completion reports.';

export const metadata: Metadata = {
  title: { default: 'Store Activity Tracker', template: '%s · Store Activity Tracker' },
  description: DESCRIPTION,
  applicationName: 'Store Activity Tracker',
  openGraph: {
    title: 'Store Activity Tracker',
    description: DESCRIPTION,
    siteName: 'Store Activity Tracker',
    type: 'website',
    locale: 'en_IN',
  },
  // Internal sign-in tool: keep it out of search engines.
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#0f5c5c' },
    { media: '(prefers-color-scheme: dark)', color: '#0b1120' },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Must run before the first paint so the saved or system theme applies immediately. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <a
          href="#main"
          className="sr-only z-50 rounded-md bg-surface px-4 py-2 text-sm font-medium text-brand-ink shadow focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
        >
          Skip to content
        </a>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
