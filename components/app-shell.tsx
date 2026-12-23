'use client';

import { ChevronDown, ChevronLeft, ChevronRight, KeyRound, LogOut, Menu, Search, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { ROLE_LABELS, type Me } from '@/lib/shared';
import { ApiError } from '@/lib/api';
import { findNavItem, isAllowed, navFor } from '@/lib/nav';
import { useMe } from '@/lib/use-me';
import { cn } from '@/lib/utils';
import { GlobalSearch } from './global-search';
import { useSignOut } from './sign-out';
import { Alert } from './ui/alert';
import { Button } from './ui/button';

const APP_NAME = 'Store Activity Tracker';
const VERSION = 'v1.0';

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

  useEffect(() => {
    if (signedOut) router.replace('/login');
    else if (mustChangePwd) router.replace('/change-password');
  }, [signedOut, mustChangePwd, router]);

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
    return <p role="status" className="p-8 text-sm text-slate-600">Loading…</p>;
  }

  const item = findNavItem(pathname);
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
        <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
          {allowed ? children : (
            <>
              <h1 className="text-2xl font-semibold">No access</h1>
              <p className="mt-2 text-slate-600">Your role ({ROLE_LABELS[me.data.user.role]}) can’t open this page.</p>
            </>
          )}
        </main>
        <Footer me={me.data} />
      </div>
    </div>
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
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white">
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
        <span className="truncate font-semibold text-brand lg:hidden">{APP_NAME}</span>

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
          <UserMenu me={me} />
        </div>
      </div>
    </header>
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
          className="absolute right-0 z-30 mt-2 w-64 rounded-lg border border-slate-200 bg-white p-1 shadow-lg"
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
        'fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-200 bg-white transition-[transform,width] duration-200',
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
        <span className={cn('flex h-9 w-9 flex-none items-center justify-center rounded-md bg-brand text-xs font-bold text-white', collapsed && 'lg:hidden')}>SAT</span>
        <div className={cn('min-w-0 flex-1', collapsed && 'lg:hidden')}>
          <p className="truncate font-semibold text-brand">{APP_NAME}</p>
          <p className="truncate text-xs text-slate-500">Daily activity reporting</p>
        </div>
        <button
          type="button"
          aria-controls="sidebar"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-expanded={!collapsed}
          onClick={onCollapse}
          className="hidden h-9 w-9 flex-none items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 lg:flex"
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
                        active && 'bg-brand-soft font-medium text-brand hover:bg-brand-soft',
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
    <footer className="border-t border-slate-200 bg-white px-4 py-3 text-xs text-slate-600 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <span>
          {APP_NAME} · {VERSION} · © {new Date().getFullYear()}
        </span>
        <span>
          Signed in as {me.user.name} ({ROLE_LABELS[me.user.role]})
        </span>
      </div>
    </footer>
  );
}
