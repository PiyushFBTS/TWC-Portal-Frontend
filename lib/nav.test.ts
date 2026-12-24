import { describe, expect, it } from 'vitest';
import { findNavItem, isAllowed, navFor } from './nav';

const links = (role: Parameters<typeof navFor>[0]) => navFor(role).flatMap((s) => s.items.map((i) => i.href));

describe('sidebar by role', () => {
  it('shows admins every section', () => {
    expect(navFor('ADMIN').map((s) => s.title)).toEqual(['Daily work', 'Reports', 'Masters', 'Admin', 'Log']);
  });
  it('hides masters and admin from consultants', () => {
    expect(links('CONSULTANT')).toContain('/my-day');
    expect(links('CONSULTANT').some((h) => h.startsWith('/masters') || h.startsWith('/admin'))).toBe(false);
  });
  it('gives managers assignments but no other master', () => {
    expect(links('MANAGER').filter((h) => h.startsWith('/masters'))).toEqual(['/masters/assignments']);
  });
  it('keeps viewers out of data entry, including by direct address', () => {
    expect(links('VIEWER')).not.toContain('/my-day');
    expect(isAllowed(findNavItem('/my-day')!, 'VIEWER')).toBe(false);
  });
});
