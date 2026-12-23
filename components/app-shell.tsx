'use client';

import { ChevronDown, ChevronLeft, ChevronRight, KeyRound, Lock, LogOut, Menu, Search, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { ROLE_LABELS, type Me, type Role } from '@/lib/shared';
import { ApiError } from '@/lib/api';
import { findNavItem, findNavSection, isAllowed, navFor } from '@/lib/nav';
import { usePageMeta, SITE_NAME } from '@/lib/use-page-meta';
import { useMe } from '@/lib/use-me';
import { cn } from '@/lib/utils';
import { BackToTop } from './back-to-top';
import { GlobalSearch } from './global-search';
import { ThemeToggle } from './theme-toggle';
import { useSignOut } from './sign-out';
import { Alert } from './ui/alert';
import { Button } from './ui/button';

const APP_NAME = SITE_NAME;
const VERSION = 'v1.0';
const COMPANY = 'Flamboyant Technologies PVT LTD';

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('');

export function AppShell({ children }: { children: ReactNode }) {
  const me = useMe();
  const router = useRouter();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const signedOut = me.error instanceof ApiError && me.error.status === 401;
  const mustChangePwd = me.data?.user.mustChangePwd ?? false;

  const item = findNavItem(pathname);
  const section = findNavSection(pathname);
  usePageMeta(item?.label, item?.description ?? 'Daily store activity reporting.');

  useEffect(() => {
    if (signedOut) router.replace('/login');
    else if (mustChangePwd) router.replace('/change-password');
  }, [signedOut, mustChangePwd, router]);

  // Each new screen starts at the top.
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [pathname]);

  // Escape closes the mobile menu.
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMenuOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  if (me.error && !signedOut && !me.data) {
    return (
      <main className="mx-auto max-w-md space-y-4 p-8">
        <Alert>{me.error.message}</Alert>
        <Button onClick={() => me.refetch()}>Try again</Button>
      </main>
    );
  }
  if (!me.data || signedOut || mustChangePwd) {
    return <AppSkeleton />;
  }

  const allowed = !item || isAllowed(item, me.data.user.role);

  return (
    <div className="min-h-dvh bg-slate-50 lg:flex">
      {menuOpen && <div aria-hidden className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden" onClick={() => setMenuOpen(false)} />}
      <Sidebar
        me={me.data}
        pathname={pathname}
        open={menuOpen}
        collapsed={collapsed}
        onNavigate={() => setMenuOpen(false)}
        onCollapse={() => setCollapsed(!collapsed)}
      />
      <div className="flex min-h-dvh min-w-0 flex-1 flex-col">
        <Header
          me={me.data}
          menuOpen={menuOpen}
          onMenu={() => setMenuOpen(!menuOpen)}
          searchOpen={searchOpen}
          onSearch={() => setSearchOpen(!searchOpen)}
          onSearchDone={() => setSearchOpen(false)}
        />
        <main id="main" tabIndex={-1} className="min-w-0 flex-1 p-4 outline-none sm:p-6 lg:p-8">
          {item && section && <Breadcrumbs section={section.title} label={item.label} />}
          <div key={pathname} className="animate-page-in">
            {allowed ? children : <AccessDenied role={me.data.user.role} />}
          </div>
        </main>
        <Footer me={me.data} />
      </div>
      <BackToTop />
    </div>
  );
}

/** Shown while the signed-in user is loaded. Same layout as the real screen, so nothing jumps. */
function AppSkeleton() {
  return (
    <div role="status" aria-live="polite" className="min-h-dvh bg-slate-50 lg:flex">
      <span className="sr-only">Loading…</span>
      <aside className="hidden w-64 flex-none border-r border-slate-200 bg-surface p-4 lg:block" aria-hidden>
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 animate-pulse rounded-md bg-slate-200" />
          <div className="h-4 w-32 animate-pulse rounded bg-slate-200" />
        </div>
        <div className="mt-8 space-y-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-7 animate-pulse rounded bg-slate-100" />
          ))}
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col" aria-hidden>
        <div className="h-16 border-b border-slate-200 bg-surface" />
        <div className="space-y-6 p-4 sm:p-6 lg:p-8">
          <div className="h-7 w-56 animate-pulse rounded bg-slate-200" />
          <div className="h-4 w-96 max-w-full animate-pulse rounded bg-slate-200" />
          <div className="grid gap-4 md:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-28 animate-pulse rounded-lg border border-slate-200 bg-surface" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function AccessDenied({ role }: { role: Role }) {
  return (
    <div className="mx-auto mt-10 max-w-md rounded-xl border border-slate-200 bg-surface p-8 text-center shadow-sm">
      <span aria-hidden className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-900">
        <Lock size={22} />
      </span>
      <h1 className="mt-4 text-xl font-semibold text-slate-900">You don’t have access to this page</h1>
      <p className="mt-2 text-sm text-slate-600">Your role ({ROLE_LABELS[role]}) can’t open this screen. Ask an administrator if you need it.</p>
      <Link
        href="/home"
        className="mt-6 inline-flex min-h-11 items-center justify-center rounded-md bg-brand px-5 text-sm font-medium text-white hover:bg-brand-dark"
      >
        Go to home
      </Link>
    </div>
  );
}

function Breadcrumbs({ section, label }: { section: string; label: string }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-4 text-sm text-slate-500">
      <ol className="flex flex-wrap items-center gap-1.5">
        <li>
          <Link href="/home" className="hover:text-brand-ink hover:underline">
            Home
          </Link>
        </li>
        {section !== 'Daily work' && (
          <li aria-hidden className="flex items-center gap-1.5">
            <ChevronRight size={14} /> {section}
          </li>
        )}
        <li aria-hidden className="flex items-center gap-1.5">
          <ChevronRight size={14} />
        </li>
        <li aria-current="page" className="font-medium text-slate-700">
          {label}
        </li>
      </ol>
    </nav>
  );
}

function Header({
  me,
  menuOpen,
  onMenu,
  searchOpen,
  onSearch,
  onSearchDone,
}: {
  me: Me;
  menuOpen: boolean;
  onMenu: () => void;
  searchOpen: boolean;
  onSearch: () => void;
  onSearchDone: () => void;
}) {
  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-surface/95 backdrop-blur supports-[backdrop-filter]:bg-surface/80">
      {/* On phones the search drops to its own row when opened; from md up it sits in the bar. */}
      <div className="flex min-h-16 flex-wrap items-center gap-3 px-3 py-2 sm:px-6 md:h-16 md:flex-nowrap md:py-0">
        <Button
          variant="ghost"
          className="px-2.5 lg:hidden"
          aria-expanded={menuOpen}
          aria-controls="sidebar"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          onClick={onMenu}
        >
          {menuOpen ? <X size={20} aria-hidden /> : <Menu size={20} aria-hidden />}
        </Button>
        <Link href="/home" aria-label={`${APP_NAME}, go to home`} className="flex min-w-0 items-center gap-2 rounded-md lg:hidden">
          <LogoMark />
          <span className="truncate font-semibold text-brand-ink">{APP_NAME}</span>
        </Link>

        <GlobalSearch role={me.user.role} expanded={searchOpen} onDone={onSearchDone} />

        <div className="ml-auto flex items-center gap-1">
          <Button
            variant="ghost"
            className="px-2.5 md:hidden"
            aria-label={searchOpen ? 'Close search' : 'Search'}
            aria-expanded={searchOpen}
            onClick={onSearch}
          >
            {searchOpen ? <X size={20} aria-hidden /> : <Search size={20} aria-hidden />}
          </Button>
          <ThemeToggle />
          <UserMenu me={me} />
        </div>
      </div>
    </header>
  );
}

/** The app's mark: "SAT" on the brand colour. Also used as the favicon (app/icon.svg). */
function LogoMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn('flex h-9 w-9 flex-none items-center justify-center rounded-md bg-brand text-xs font-bold tracking-wide text-white shadow-sm', className)}
    >
      SAT
    </span>
  );
}

/** Avatar button in the header that opens the account menu. */
function UserMenu({ me }: { me: Me }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const signOut = useSignOut();
  const firstName = me.user.name.split(/\s+/)[0];

  // Click outside or Escape closes the menu.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls="user-menu"
        onClick={() => setOpen(!open)}
        className="flex min-h-11 items-center gap-2 rounded-md px-1.5 hover:bg-slate-100"
      >
        <span aria-hidden className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-brand text-xs font-semibold text-white">
          {initialsOf(me.user.name)}
        </span>
        <span className="hidden text-sm text-slate-700 md:block">
          Hello, <span className="font-semibold">{firstName}</span>
        </span>
        <ChevronDown size={16} aria-hidden className={cn('text-slate-500 transition-transform', open && 'rotate-180')} />
        <span className="sr-only">Account menu for {me.user.name}</span>
      </button>

      {open && (
        <div
          id="user-menu"
          role="menu"
          aria-label="Account"
          className="absolute right-0 z-30 mt-2 w-64 max-w-[calc(100vw-1.5rem)] rounded-lg border border-slate-200 bg-surface p-1 shadow-lg"
        >
          <div className="px-3 py-2">
            <p className="truncate text-sm font-medium">{me.user.name}</p>
            <p className="text-xs text-slate-600">{ROLE_LABELS[me.user.role]}</p>
          </div>
          <div role="separator" className="my-1 h-px bg-slate-200" />
          <Link
            role="menuitem"
            href="/change-password"
            onClick={() => setOpen(false)}
            className="flex min-h-11 items-center gap-3 rounded-md px-3 text-sm text-slate-700 hover:bg-slate-100"
          >
            <KeyRound size={16} aria-hidden /> Change password
          </Link>
          <button
            type="button"
            role="menuitem"
            disabled={signOut.isPending}
            onClick={() => signOut.mutate()}
            className="flex min-h-11 w-full items-center gap-3 rounded-md px-3 text-sm text-slate-700 hover:bg-slate-100 disabled:opacity-50"
          >
            <LogOut size={16} aria-hidden /> Sign out
          </button>
          {signOut.error && (
            <div className="p-2">
              <Alert>{signOut.error.message}</Alert>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function Sidebar({
  me,
  pathname,
  open,
  collapsed,
  onNavigate,
  onCollapse,
}: {
  me: Me;
  pathname: string;
  open: boolean;
  collapsed: boolean;
  onNavigate: () => void;
  onCollapse: () => void;
}) {
  return (
    <aside
      id="sidebar"
      aria-label="Sidebar"
      className={cn(
        'fixed inset-y-0 left-0 z-40 flex w-64 max-w-[85vw] flex-col border-r border-slate-200 bg-surface transition-[transform,width] duration-200',
        open ? 'translate-x-0' : '-translate-x-full',
        'lg:sticky lg:top-0 lg:z-10 lg:h-dvh lg:translate-x-0',
        collapsed ? 'lg:w-16' : 'lg:w-64',
      )}
    >
      <div
        className={cn(
          'flex h-16 items-center gap-3 border-b border-slate-200 px-4',
          collapsed && 'lg:h-auto lg:justify-center lg:px-0 lg:py-3',
        )}
      >
        <Link href="/home" aria-label={`${APP_NAME}, go to home`} onClick={onNavigate} className="flex min-w-0 flex-1 items-center gap-3 rounded-md">
          <LogoMark className={cn(collapsed && 'lg:hidden')} />
          <div className={cn('min-w-0 flex-1', collapsed && 'lg:hidden')}>
            <p className="truncate font-semibold text-brand-ink">{APP_NAME}</p>
            <p className="truncate text-xs text-slate-500">Daily activity reporting</p>
          </div>
        </Link>
        <button
          type="button"
          aria-controls="sidebar"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-expanded={!collapsed}
          onClick={onCollapse}
          className="hidden h-9 w-9 flex-none items-center justify-center rounded-md border border-slate-200 bg-surface text-slate-600 hover:bg-slate-100 lg:flex"
        >
          {collapsed ? <ChevronRight size={20} aria-hidden /> : <ChevronLeft size={20} aria-hidden />}
        </button>
      </div>

      <nav
        aria-label="Main"
        className={cn('flex-1 space-y-5 overflow-y-auto px-3 py-4', collapsed && 'lg:[scrollbar-width:none] lg:[&::-webkit-scrollbar]:hidden')}
      >
        {navFor(me.user.role).map((section) => (
          <div key={section.title}>
            <p className={cn('px-2 pb-1 text-xs font-medium uppercase tracking-wide text-slate-500', collapsed && 'lg:sr-only')}>{section.title}</p>
            <ul className="space-y-1">
              {section.items.map(({ href, label, icon: Icon }) => {
                const active = pathname === href;
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      onClick={onNavigate}
                      title={collapsed ? label : undefined}
                      aria-current={active ? 'page' : undefined}
                      className={cn(
                        'flex min-h-11 items-center gap-3 rounded-md px-2 text-sm text-slate-700 hover:bg-slate-100 lg:min-h-9',
                        collapsed && 'lg:justify-center lg:px-0',
                        active && 'bg-brand-soft font-medium text-brand-ink hover:bg-brand-soft',
                      )}
                    >
                      <Icon size={18} aria-hidden className="flex-none" />
                      <span className={cn(collapsed && 'lg:sr-only')}>{label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
    </aside>
  );
}

function Footer({ me }: { me: Me }) {
  return (
    <footer className="border-t border-slate-200 bg-surface px-4 py-4 text-xs text-slate-600 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <span>
          © {new Date().getFullYear()} {COMPANY}. {APP_NAME} {VERSION}.
        </span>
        <span>
          Signed in as {me.user.name} ({ROLE_LABELS[me.user.role]})
        </span>
      </div>
    </footer>
  );
}
