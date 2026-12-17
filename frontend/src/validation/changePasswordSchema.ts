import { z } from 'zod';

const utf8ByteLength = (val: string) => new TextEncoder().encode(val).length;

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required.'),
    newPassword: z
      .string()
      .min(8, 'New password must be at least 8 characters.')
      .refine((val) => utf8ByteLength(val) <= 72, {
        message: 'New password cannot exceed 72 UTF-8 bytes.',
      }),
    confirmPassword: z.string().min(1, 'Please confirm your new password.'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match.',
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    path: ['newPassword'],
    message: 'New password must be different from your current password.',
  });

export type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>;
