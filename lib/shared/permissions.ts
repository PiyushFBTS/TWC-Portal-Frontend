export const ROLES = ['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'CONSULTANT', 'VIEWER'] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  SUPER_ADMIN: 'Super Admin',
  ADMIN: 'Admin',
  MANAGER: 'Manager',
  CONSULTANT: 'Consultant',
  VIEWER: 'Viewer',
};

export const PERMISSIONS = [
  'users:manage',
  'masters:manage',
  'assignments:manage',
  'entries:report',
  'entries:edit-others',
  'entries:backdate-any',
  'entries:mark-na',
  'periods:manage',
  'settings:manage',
  'reports:view',
  'reports:export',
  'audit:view',
] as const;
export type Permission = (typeof PERMISSIONS)[number];

/** Spec section 3. Which stores a role can touch is decided separately, by data scope. */
const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  SUPER_ADMIN: PERMISSIONS,
  ADMIN: PERMISSIONS,
  MANAGER: ['assignments:manage', 'entries:report', 'entries:edit-others', 'reports:view', 'reports:export'],
  CONSULTANT: ['entries:report', 'reports:view'],
  VIEWER: ['reports:view', 'reports:export'],
};

export function permissionsFor(role: Role): readonly Permission[] {
  return ROLE_PERMISSIONS[role];
}

export function can(role: Role, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}
