import {
  AlarmClock, CalendarCheck, CalendarDays, ClipboardList, FileCheck, FileClock, Gauge, History, House, Link2, ListChecks, type LucideIcon,
  MapPinned, MessageSquareWarning, ReceiptText, Settings, Store, Table2, UserCog, Users,
} from 'lucide-react';
import { can, type Permission, type Role } from './shared';

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  permission?: Permission;
  /** One plain-language sentence: what this page is for. Shown on the home page and in page headers. */
  description?: string;
  /** Build phase that delivers the screen (spec section 13). Absent = ready. */
  phase?: number;
}

export const NAV: { title: string; items: NavItem[] }[] = [
  {
    title: 'Daily work',
    items: [
      { href: '/home', label: 'Home', icon: House, description: 'Your starting point: what to do today and where to look.' },
      {
        href: '/my-day',
        label: 'My Day',
        icon: CalendarCheck,
        permission: 'entries:report',
        description: 'Mark each store’s activities as Done or Pending for a chosen date.',
      },
      {
        href: '/my-pending',
        label: 'My Pending',
        icon: AlarmClock,
        permission: 'entries:report',
        description: 'Pending items in your stores that still need to be resolved, oldest first.',
      },
    ],
  },
  {
    title: 'Reports',
    items: [
      {
        href: '/dashboard',
        label: 'Dashboard',
        icon: Gauge,
        permission: 'reports:view',
        description: 'Completion rates and trends across the stores you can see.',
      },
      {
        href: '/roster',
        label: 'Roster',
        icon: CalendarDays,
        permission: 'reports:view',
        description: 'Who works the first and second half of each day.',
      },
      {
        href: '/reports/monthly',
        label: 'Monthly Matrix',
        icon: Table2,
        permission: 'reports:view',
        description: 'Every store, day by day, for one month. Same layout as the old Excel sheet.',
      },
      {
        href: '/reports/pending',
        label: 'Open Pending',
        icon: ClipboardList,
        permission: 'reports:view',
        description: 'Pending items with how many days each has been open.',
      },
      {
        href: '/reports/postings',
        label: 'Postings by User',
        icon: ReceiptText,
        permission: 'reports:view',
        description: 'Who posted Sales Post and Physical documents, how many stores each covered, and the sales amount.',
      },
      {
        href: '/reports/not-reported',
        label: 'Not Reported',
        icon: MessageSquareWarning,
        permission: 'reports:view',
        description: 'Activities that were due but have no entry. Use it to follow up.',
      },
    ],
  },
  {
    title: 'Masters',
    items: [
      { href: '/masters/stores', label: 'Stores', icon: Store, permission: 'masters:manage' },
      { href: '/masters/regions', label: 'Regions', icon: MapPinned, permission: 'masters:manage' },
      { href: '/masters/consultants', label: 'Consultants', icon: Users, permission: 'masters:manage' },
      { href: '/masters/activities', label: 'Activities', icon: ListChecks, permission: 'masters:manage' },
      { href: '/masters/pending-reasons', label: 'Pending Reasons', icon: MessageSquareWarning, permission: 'masters:manage' },
      { href: '/masters/assignments', label: 'Assignments', icon: Link2, permission: 'assignments:manage' },
    ],
  },
  {
    title: 'Admin',
    items: [
      { href: '/admin/users', label: 'Users', icon: UserCog, permission: 'users:manage' },
      { href: '/admin/settings', label: 'Settings', icon: Settings, permission: 'settings:manage' }
    ],
  },
    {
    title: 'Log',
    items: [
      { href: '/admin/audit-log', label: 'Audit Log', icon: History, permission: 'audit:view' },
      {
        href: '/admin/posting-log',
        label: 'Posting Log',
        icon: FileClock,
        permission: 'audit:view',
        description: 'Every document the store systems sent: saved, updated or rejected, with the store, date and reason.',
      },
      {
        href: '/admin/physical-log',
        label: 'Physical Log',
        icon: FileCheck,
        permission: 'audit:view',
        description: 'Only the physical documents the store systems sent, and the calls to the physical posting endpoint, with the result of each.',
      },
    ],
  },
];

export const isAllowed = (item: NavItem, role: Role) => !item.permission || can(role, item.permission);

export function navFor(role: Role) {
  return NAV.map((section) => ({ ...section, items: section.items.filter((item) => isAllowed(item, role)) })).filter(
    (section) => section.items.length > 0,
  );
}

export const findNavItem = (pathname: string) =>
  NAV.flatMap((section) => section.items).find((item) => item.href === pathname);

/** The section a screen belongs to, for breadcrumbs. */
export const findNavSection = (pathname: string) =>
  NAV.find((section) => section.items.some((item) => item.href === pathname));
