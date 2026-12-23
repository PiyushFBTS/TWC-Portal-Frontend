import { z } from 'zod';
import type { Permission, Role } from './permissions';

export const emailSchema = z.string().trim().toLowerCase().pipe(z.email('Enter a valid email address'));

export const passwordSchema = z
  .string()
  .min(4, 'Use at least 4 characters')
  .max(128, 'Use at most 128 characters');

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Enter your password').max(128),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Enter your current password').max(128),
    newPassword: passwordSchema,
  })
  .refine((v) => v.currentPassword !== v.newPassword, {
    path: ['newPassword'],
    message: 'Choose a password different from the current one',
  });
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

/** Which stores a user can see. */
export type Scope =
  | { kind: 'all' }
  | { kind: 'regions'; regions: { id: number; name: string }[] }
  | { kind: 'stores'; stores: { id: number; code: string; name: string }[] };

export interface Me {
  user: { id: number; name: string; email: string; role: Role; mustChangePwd: boolean };
  permissions: Permission[];
  scope: Scope;
}
