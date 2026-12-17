import { z } from 'zod';

const utf8ByteLength = (value: string): number => new TextEncoder().encode(value).length;

export const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(1, 'Username or email is required.')
    .max(255, 'Identifier is too long.'),
  password: z.string().min(1, 'Password is required.'),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    username: z
      .string()
      .trim()
      .min(3, 'Username must be between 3 and 50 characters.')
      .max(50, 'Username must be between 3 and 50 characters.')
      .regex(
        /^[a-zA-Z0-9_.-]+$/,
        'Username may contain only letters, digits, underscores, dots, and hyphens.'
      ),
    email: z
      .string()
      .trim()
      .min(1, 'Email address is required.')
      .email('Enter a valid email address.')
      .max(255, 'Email address is too long.'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters.')
      .max(72, 'Password must not exceed 72 characters.')
      .refine((val) => utf8ByteLength(val) <= 72, {
        message: 'Password exceeds the 72-byte security limit.',
      }),
    confirmPassword: z.string().min(1, 'Please confirm your password.'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match.',
  });

export type RegisterFormValues = z.infer<typeof registerSchema>;
