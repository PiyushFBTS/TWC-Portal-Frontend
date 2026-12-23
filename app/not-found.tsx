import Link from 'next/link';

export default function NotFound() {
  return (
    <main id="main" className="grid min-h-dvh place-items-center bg-slate-50 p-6">
      <div className="w-full max-w-md text-center">
        <p className="text-sm font-semibold uppercase tracking-widest text-brand-ink">Error 404</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-900">Page not found</h1>
        <p className="mt-3 text-sm text-slate-600">
          The page you’re looking for doesn’t exist, or it may have moved. Check the address, or go back to your home page.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            href="/home"
            className="inline-flex min-h-11 items-center justify-center rounded-md bg-brand px-5 text-sm font-medium text-white shadow-sm hover:bg-brand-dark"
          >
            Go to home
          </Link>
        </div>
      </div>
    </main>
  );
}
